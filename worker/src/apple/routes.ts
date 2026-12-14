import { Hono, type Context } from 'hono'
import { callerOf, mayBind } from '../accounts'
import { later, noteMilestone } from '../milestones'
import { hasAccess, isPaying, renewalLagHours } from '../entitlement'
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

/** What became of one signed notification. */
export type AppleNotificationOutcome =
  /** Not verified as Apple's, or not for this app: nothing written. */
  | { kind: 'unauthorized' }
  /** Verified but not in the shape Apple documents: nothing written. */
  | { kind: 'malformed'; message: string }
  /** Verified, and about nothing RevTile records (a TEST, a SUMMARY, a one-off purchase). */
  | { kind: 'nothing' }
  /** Recorded; `duplicate` when its payload hash was already in the ledger. */
  | { kind: 'recorded'; duplicate: boolean }

export interface ProcessAppleOptions extends Pick<AppOptions, 'appleTrustAnchorDer' | 'fetcher'> {
  now: () => number
  /** Note the Apple pipe as seen (default true). A replay of Apple's
   *  notification history passes false: it proves nothing about delivery. */
  markPipeSeen?: boolean
  /** Push the change to paired phones (default true). A history replay passes false: a backfill is not a sale. */
  notify?: boolean
}

/** One App Store Server Notification V2 `signedPayload`, verified and recorded:
 *  what POST /apple/notifications does with its body, and what the admin
 *  import replays Apple's notification history through. The ledger key is the
 *  SHA-256 of the signed payload, so a notification replayed is a duplicate. */
export async function processAppleNotification(
  env: Env,
  ctx: Pick<ExecutionContext, 'waitUntil'>,
  signedPayload: string,
  opts: ProcessAppleOptions,
): Promise<AppleNotificationOutcome> {
  const bundleId = env.APPLE_BUNDLE_ID
  const anchor = opts.appleTrustAnchorDer
  const unauthorizedOutcome: AppleNotificationOutcome = { kind: 'unauthorized' }
  const outer = await verified(signedPayload, anchor, 'notification')
  if (!outer) return unauthorizedOutcome
  let notification
  try {
    notification = parseNotification(outer)
  } catch (err) {
    if (err instanceof AppleShapeError) return { kind: 'malformed', message: err.message }
    throw err
  }
  const kind = notification.subtype ? `${notification.notificationType}/${notification.subtype}` : notification.notificationType
  const pipeSeen = async () => {
    if (opts.markPipeSeen !== false) await d1Store(env.DB).markPipeSeen('apple', kind, isoUtc(opts.now()))
  }
  const data = notification.data
  if (!data) {
    // Signed by Apple but about no one subscription (a SUMMARY, an external
    // purchase token): proof the pipe works, nothing to record.
    await pipeSeen()
    console.log(`revtile: Apple ${kind} carries no data; nothing to record`)
    return { kind: 'nothing' }
  }
  if (data.bundleId !== bundleId) {
    console.warn(`revtile: Apple notification for bundle ${String(data.bundleId)} refused`)
    return unauthorizedOutcome
  }
  await pipeSeen()

  const signedTx = data.signedTransactionInfo
  if (!signedTx) {
    console.log(`revtile: Apple ${notification.notificationType} carries no transaction; nothing to record`)
    return { kind: 'nothing' }
  }
  const txPayload = await verified(signedTx, anchor, 'transaction')
  if (!txPayload) return unauthorizedOutcome
  const signedRenewal = data.signedRenewalInfo
  const renewalPayload = signedRenewal ? await verified(signedRenewal, anchor, 'renewal info') : null
  if (signedRenewal && !renewalPayload) return unauthorizedOutcome

  let tx: AppleTransactionInfo
  let renewal
  try {
    tx = parseTransaction(txPayload)
    renewal = renewalPayload ? parseRenewal(renewalPayload) : null
  } catch (err) {
    if (err instanceof AppleShapeError) return { kind: 'malformed', message: err.message }
    throw err
  }
  if (tx.bundleId !== bundleId) return unauthorizedOutcome
  if (renewal && renewal.originalTransactionId !== tx.originalTransactionId) return unauthorizedOutcome

  if (tx.type !== AUTO_RENEWABLE) {
    console.log(`revtile: Apple ${notification.notificationType} for a ${tx.type}; RevTile tracks subscriptions only`)
    return { kind: 'nothing' }
  }

  const change = appleChange(notification, tx, renewal, await sha256Hex(signedPayload), await priorOf(env.DB, tx.originalTransactionId))
  if (!change) {
    console.log(`revtile: Apple ${kind} changes nothing RevTile records`)
    return { kind: 'nothing' }
  }
  const result = await recordChange(env, ctx, change.sub, change.event, opts.fetcher, { notify: opts.notify !== false })
  return { kind: 'recorded', duplicate: result.duplicate }
}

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
    const body = await bodyField(c, 'signedPayload')
    const signedPayload = body?.signedPayload
    if (typeof signedPayload !== 'string') return unauthorized(c)
    const outcome = await processAppleNotification(c.env, c.executionCtx, signedPayload, { ...opts, now })
    switch (outcome.kind) {
      case 'unauthorized':
        return unauthorized(c)
      case 'malformed':
        return c.json({ error: outcome.message }, 400)
      case 'nothing':
        return c.json({ received: true })
      case 'recorded':
        return c.json({ received: true, duplicate: outcome.duplicate })
    }
  })

  /** After a StoreKit 2 purchase or restore: `{ signedTransaction, userId? }`. From the developer's
   *  server (Bearer ENTITLEMENT_TOKEN) the purchase is bound to `userId`, or answers 409 when its
   *  account token belongs to someone else. From the device (no Authorization) it is verified and
   *  recorded, but only the store's own account token binds a user: a claimed id is ignored. */
  app.post('/verify', async (c) => {
    const bundleId = c.env.APPLE_BUNDLE_ID
    const caller = callerOf(c)
    if (caller === 'refused') return unauthorized(c)
    const body = await bodyField(c, 'signedTransaction')
    const signedTransaction = body?.signedTransaction
    if (typeof signedTransaction !== 'string') return unauthorized(c)
    const named = typeof body?.userId === 'string' && body.userId !== '' ? body.userId : null
    if (caller === 'server' && !named) return c.json({ error: 'userId is required from your server' }, 400)
    const bodyUser = caller === 'server' ? named : null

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
    if (bodyUser && !(await mayBind(c.env.DB, tx.appAccountToken, bodyUser))) return c.json({ error: 'belongs_to_another_account' }, 409)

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
    if (s.userId) await later(c, noteMilestone(c.env.DB, `purchase_verified:${s.environment}`, nowMs))
    return c.json({
      paying: isPaying(s, nowMs, renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      access: hasAccess(s, nowMs, renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      status: s.status,
      productId: s.productId,
      until: s.graceUntil && s.periodEnd && s.graceUntil > s.periodEnd ? s.graceUntil : s.periodEnd,
      environment: s.environment,
      duplicate,
    })
  })

  return app
}
