import type Stripe from 'stripe'
import { getSubscriptionStatuses } from './apple/server-api'
import { appleTransactionChange } from './apple/map'
import { DEMO_CAP, DEMO_IDLE_DAYS } from './demo'
import { sweepDemo } from './devices'
import type { Env } from './env'
import { PLAY_NOTIFICATION, playChange } from './google/map'
import { getPubSubSubscription, getSubscriptionV2 } from './google/play-api'
import { recordChange } from './record'
import type { RevtileStore } from './store'
import { retrieveSubscription, webhookEndpointStatus } from './stripe/client'
import { stripeChargeKey, stripeConversionKey, subscriptionInput } from './stripe/map'
import { isoUtc, type EventInput, type EventType, type StoreId, type Subscription, type SubscriptionInput } from './types'

/** How long past its period end a live row may sit with no renewal before the
 *  reconcile asks its store: allowances for the store's usual renewal lag. Each,
 *  plus the six hours between cron runs, stays inside the entitlement's renewal
 *  lag (DEFAULT_RENEWAL_LAG_HOURS), so a dropped renewal is caught before the
 *  lag runs out. */
export const ALLOWANCE_HOURS: Record<StoreId, number> = { apple: 12, google_play: 12, stripe: 6 }

export type PipeVerdict = 'ok' | 'missing' | 'disabled' | 'error'

export interface ReconcileDeps {
  fetcher?: typeof fetch
  now?: () => number
  appleTrustAnchorDer?: Uint8Array
  ctx?: Pick<ExecutionContext, 'waitUntil'>
}

export interface ReconcileResult {
  checked: number
  changed: number
  failed: number
  pipes: Record<StoreId, PipeVerdict>
}

const PERIOD_EVENTS: readonly EventType[] = ['started', 'trial_started', 'converted', 'renewed', 'recovered']

function appleOn(env: Env): boolean {
  return Boolean(env.APPLE_BUNDLE_ID && env.APPLE_ISSUER_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY)
}
function googleOn(env: Env): boolean {
  return Boolean(env.GOOGLE_PLAY_PACKAGE_NAME && env.GOOGLE_SERVICE_ACCOUNT_JSON)
}
function stripeOn(env: Env): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET)
}

/** Whether a re-read says anything the row does not already hold. */
function moved(row: Subscription, next: SubscriptionInput): boolean {
  return next.periodEnd !== row.periodEnd || next.status !== row.status || next.autoRenew !== row.autoRenew || next.graceUntil !== row.graceUntil
}

/** The event a re-read stands for, when the store reports a change the
 *  notifications missed: a later period is a renewal, an ended one an expiry. */
function eventFor(row: Subscription, next: SubscriptionInput): EventType | null {
  if (next.status === 'refunded') return 'refunded'
  if (next.status === 'expired' || next.status === 'canceled') return 'expired'
  if (next.status === 'grace' || next.status === 'past_due') return 'billing_issue'
  if (next.periodEnd && row.periodEnd && next.periodEnd > row.periodEnd) return row.status === 'trialing' ? 'converted' : 'renewed'
  if (next.autoRenew !== row.autoRenew) return next.autoRenew ? 'uncanceled' : 'canceled'
  return null
}

async function reread(env: Env, store: RevtileStore, row: Subscription, deps: Required<Pick<ReconcileDeps, 'fetcher' | 'now'>> & ReconcileDeps): Promise<{ sub: SubscriptionInput; event: EventInput } | null> {
  const nowIso = isoUtc(deps.now())
  if (row.store === 'apple') {
    if (!appleOn(env)) return null
    const status = await getSubscriptionStatuses(env, row.storeRef, row.environment === 'sandbox', deps.fetcher, deps.appleTrustAnchorDer)
    if (!status) return null
    const lastPeriodEvent = await store.lastEventType(row.id, PERIOD_EVENTS)
    const change = appleTransactionChange(status.transaction, status.renewal, { userId: row.userId, nowMs: deps.now(), storeType: 'reconcile', prior: { lastPeriodEvent } })
    return moved(row, change.sub) ? change : null
  }
  if (row.store === 'google_play') {
    if (!googleOn(env)) return null
    const play = await getSubscriptionV2(env, row.storeRef, deps.fetcher)
    const probe = playChange(0, play, row.storeRef, 'probe', { occurredAt: nowIso, previousStatus: row.status, userId: row.userId, storeType: 'reconcile' })
    if (!moved(row, probe.sub)) return null
    const type = eventFor(row, probe.sub)
    if (!type) return null
    const kind = type === 'renewed' || type === 'converted' ? PLAY_NOTIFICATION.RENEWED : 0
    const change = playChange(kind, play, row.storeRef, `reconcile:google_play:${row.storeRef}:${probe.sub.periodEnd ?? 'none'}:${probe.sub.status}`, { occurredAt: nowIso, previousStatus: row.status, userId: row.userId, storeType: 'reconcile' })
    return { sub: change.sub, event: { ...change.event, type } }
  }
  if (!stripeOn(env)) return null
  const live: Stripe.Subscription = await retrieveSubscription(env, row.storeRef, deps.fetcher)
  const sub = subscriptionInput(live, row.environment === 'production', row.userId)
  const type = eventFor(row, sub)
  if (!moved(row, sub) || !type) return null
  const charged = type === 'renewed' || type === 'converted'
  return {
    sub,
    event: {
      store: 'stripe', storeRef: row.storeRef, type, storeType: 'reconcile', occurredAt: nowIso,
      priceMicros: charged ? sub.priceMicros : null, currency: charged ? sub.currency : null,
      // A charge carries the webhook's own key, so the late invoice.paid for this period is a duplicate.
      payloadHash: type === 'renewed' ? stripeChargeKey(row.storeRef, sub.periodEnd)
        : type === 'converted' ? (stripeConversionKey(live) ?? `reconcile:stripe:${row.storeRef}:${sub.periodEnd ?? 'none'}:${sub.status}`)
        : `reconcile:stripe:${row.storeRef}:${sub.periodEnd ?? 'none'}:${sub.status}`,
    },
  }
}

/** The cron job (every six hours): re-read every live row whose period ended without a renewal,
 *  and check that each store's notification pipe still exists. */
export async function reconcile(env: Env, store: RevtileStore, deps: ReconcileDeps = {}): Promise<ReconcileResult> {
  const full = { ...deps, fetcher: deps.fetcher ?? fetch, now: deps.now ?? Date.now }
  // Without a caller's context, background work (the PostHog mirror, pushes) is awaited here before returning.
  const pending: Promise<unknown>[] = []
  const ctx = deps.ctx ?? { waitUntil: (p: Promise<unknown>) => { pending.push(p) } }
  const stale = await store.staleActive(isoUtc(full.now()), ALLOWANCE_HOURS)
  let changed = 0
  let failed = 0
  for (const row of stale) {
    try {
      const change = await reread(env, store, row, full)
      if (!change) continue
      const r = await recordChange(env, ctx, change.sub, change.event, full.fetcher)
      if (!r.duplicate) changed++
    } catch (err) {
      failed++
      console.warn(`revtile: reconcile could not re-read ${row.store}:${row.storeRef}`, err)
    }
  }
  try {
    await sweepDemo(env.DB, full.now(), { idleDays: DEMO_IDLE_DAYS, cap: DEMO_CAP })
  } catch (err) {
    console.warn('revtile: demo sweep failed', err)
  }
  const pipeStates = await pipes(env, full.fetcher)
  await Promise.allSettled(pending)
  return { checked: stale.length, changed, failed, pipes: pipeStates }
}

async function pipes(env: Env, fetcher: typeof fetch): Promise<Record<StoreId, PipeVerdict>> {
  const apple: PipeVerdict = appleOn(env) ? 'ok' : 'disabled'
  let google_play: PipeVerdict = 'disabled'
  if (googleOn(env)) {
    const check = await getPubSubSubscription(env, fetcher)
    google_play = check.status === 'ok' ? (check.hasPushConfig && check.expirationTtl === null ? 'ok' : 'error') : check.status
  }
  let stripe: PipeVerdict = 'disabled'
  if (stripeOn(env)) stripe = env.REVTILE_URL ? await webhookEndpointStatus(env, env.REVTILE_URL, fetcher) : 'error'
  return { apple, google_play, stripe }
}
