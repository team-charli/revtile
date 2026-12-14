import { Hono, type Context } from 'hono'
import { isPaying, renewalLagHours } from '../entitlement'
import type { Env } from '../env'
import type { AppOptions } from '../options'
import { recordChange } from '../record'
import { d1Store, sha256Hex } from '../store'
import { isoUtc, type EventType } from '../types'
import { verifyAppleJWS } from './jws'
import {
  AUTO_RENEWABLE,
  AppleShapeError,
  appleChange,
  appleTransactionChange,
  parseNotification,
  parseRenewal,
  parseTransaction,
  type ApplePrior,
  type AppleTransactionInfo,
} from './map'

type AppleContext = Context<{ Bindings: Env }>

const PERIOD_EVENTS = ['started', 'trial_started', 'converted', 'renewed', 'recovered'] as const

/** The row's latest period-starting event, from the ledger. */
async function priorOf(db: D1Database, originalTransactionId: string): Promise<ApplePrior> {
  const row = await db
    .prepare(
      `SELECT e.type AS type FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.store = 'apple' AND s.store_ref = ? AND e.type IN (${PERIOD_EVENTS.map(() => '?').join(', ')})
       ORDER BY e.occurred_at DESC LIMIT 1`,
    )
    .bind(originalTransactionId, ...PERIOD_EVENTS)
    .first<{ type: EventType }>()
  return { lastPeriodEvent: row?.type ?? null }
}

async function bodyField(c: AppleContext, field: string): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await c.req.json()
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return null
    const record = Object.fromEntries(Object.entries(body))
    return typeof record[field] === 'string' ? record : null
  } catch {
    return null
  }
}

/** Verifies an Apple JWS; null on any failure (logged, never thrown). */
async function verified(jws: string, anchor: Uint8Array | undefined, what: string): Promise<Record<string, unknown> | null> {
  try {
    return await verifyAppleJWS(jws, anchor)
  } catch (err) {
    console.warn(`revtile: Apple ${what} failed verification: ${err instanceof Error ? err.message : String(err)}`)
    return null
  }
}

const unauthorized = (c: AppleContext) => c.json({ error: 'unauthorized' }, 401)

export function appleRoutes(opts: AppOptions): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()
  const anchor = opts.appleTrustAnchorDer
  const now = opts.now ?? Date.now

  // Apple is enabled when its bundle id is set.
  app.use('*', async (c, next) => {
    if (!c.env.APPLE_BUNDLE_ID) return c.json({ error: 'apple is not configured' }, 404)
    await next()
  })

  /** App Store Server Notifications V2: `{ signedPayload }`. */
  app.post('/notifications', async (c) => {
    const bundleId = c.env.APPLE_BUNDLE_ID
    const body = await bodyField(c, 'signedPayload')
    const signedPayload = body?.signedPayload
    if (typeof signedPayload !== 'string') return unauthorized(c)

    const outer = await verified(signedPayload, anchor, 'notification')
    if (!outer) return unauthorized(c)
    let notification
    try {
      notification = parseNotification(outer)
    } catch (err) {
      if (err instanceof AppleShapeError) return c.json({ error: err.message }, 400)
      throw err
    }
    const kind = notification.subtype ? `${notification.notificationType}/${notification.subtype}` : notification.notificationType
    const pipeSeen = () => d1Store(c.env.DB).markPipeSeen('apple', kind, isoUtc(now()))
    const data = notification.data
    if (!data) {
      // Signed by Apple but about no one subscription (a SUMMARY, an external
      // purchase token): proof the pipe works, nothing to record.
      await pipeSeen()
      console.log(`revtile: Apple ${kind} carries no data; nothing to record`)
      return c.json({ received: true })
    }
    if (data.bundleId !== bundleId) {
      console.warn(`revtile: Apple notification for bundle ${String(data.bundleId)} refused`)
      return unauthorized(c)
    }
    await pipeSeen()

    const signedTx = data.signedTransactionInfo
    if (!signedTx) {
      console.log(`revtile: Apple ${notification.notificationType} carries no transaction; nothing to record`)
      return c.json({ received: true })
    }
    const txPayload = await verified(signedTx, anchor, 'transaction')
    if (!txPayload) return unauthorized(c)
    const signedRenewal = data.signedRenewalInfo
    const renewalPayload = signedRenewal ? await verified(signedRenewal, anchor, 'renewal info') : null
    if (signedRenewal && !renewalPayload) return unauthorized(c)

    let tx: AppleTransactionInfo
    let renewal
    try {
      tx = parseTransaction(txPayload)
      renewal = renewalPayload ? parseRenewal(renewalPayload) : null
    } catch (err) {
      if (err instanceof AppleShapeError) return c.json({ error: err.message }, 400)
      throw err
    }
    if (tx.bundleId !== bundleId) return unauthorized(c)
    if (renewal && renewal.originalTransactionId !== tx.originalTransactionId) return unauthorized(c)

    if (tx.type !== AUTO_RENEWABLE) {
      console.log(`revtile: Apple ${notification.notificationType} for a ${tx.type}; RevTile tracks subscriptions only`)
      return c.json({ received: true })
    }

    const change = appleChange(notification, tx, renewal, await sha256Hex(signedPayload), await priorOf(c.env.DB, tx.originalTransactionId))
    if (!change) {
      console.log(`revtile: Apple ${kind} changes nothing RevTile records`)
      return c.json({ received: true })
    }
    const result = await recordChange(c.env, c.executionCtx, change.sub, change.event, opts.fetcher)
    return c.json({ received: true, duplicate: result.duplicate })
  })

  /** The app, after a StoreKit 2 purchase: `{ signedTransaction, userId? }`. */
  app.post('/verify', async (c) => {
    const bundleId = c.env.APPLE_BUNDLE_ID
    const body = await bodyField(c, 'signedTransaction')
    const signedTransaction = body?.signedTransaction
    if (typeof signedTransaction !== 'string') return unauthorized(c)
    const bodyUser = typeof body?.userId === 'string' && body.userId !== '' ? body.userId : null

    const payload = await verified(signedTransaction, anchor, 'signed transaction')
    if (!payload) return unauthorized(c)
    let tx: AppleTransactionInfo
    try {
      tx = parseTransaction(payload)
    } catch (err) {
      if (err instanceof AppleShapeError) return c.json({ error: err.message }, 400)
      throw err
    }
    if (tx.bundleId !== bundleId) return unauthorized(c)
    if (tx.type !== AUTO_RENEWABLE) return c.json({ error: `RevTile tracks subscriptions only, not ${tx.type}` }, 400)

    const nowMs = now()
    const change = appleTransactionChange(tx, null, {
      userId: bodyUser,
      nowMs,
      storeType: 'VERIFY',
      prior: await priorOf(c.env.DB, tx.originalTransactionId),
    })
    // An app replaying an old transaction that has lapsed says nothing the
    // notifications have not already written; recording it would add a second
    // expiry to the ledger. It is kept only when it is the first RevTile hears
    // of the subscription.
    const existing = await d1Store(c.env.DB).bySubscriptionRef('apple', tx.originalTransactionId)
    const lapsed = change.event.type === 'expired' || change.event.type === 'billing_issue'
    const { subscription: s, duplicate } = existing && lapsed
      ? { subscription: existing, duplicate: true }
      : await recordChange(c.env, c.executionCtx, change.sub, change.event, opts.fetcher)
    return c.json({
      paying: isPaying(s, nowMs, renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      status: s.status,
      productId: s.productId,
      until: s.graceUntil && s.periodEnd && s.graceUntil > s.periodEnd ? s.graceUntil : s.periodEnd,
      environment: s.environment,
      duplicate,
    })
  })

  return app
}
