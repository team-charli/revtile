import type { StoreId, Subscription } from './types'

const LIVE = new Set(['active', 'trialing', 'grace'])
const HOUR_MS = 3_600_000

/** How long past its period end an auto-renewing row stays paying while the
 *  store's renewal notice is on its way, when RENEWAL_LAG_HOURS is not set. */
export const DEFAULT_RENEWAL_LAG_HOURS = 24

/** RENEWAL_LAG_HOURS as a number of hours: the default when unset or not a
 *  number of hours at or above zero; `0` turns the lag off. */
export function renewalLagHours(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return DEFAULT_RENEWAL_LAG_HOURS
  const hours = Number(raw)
  return Number.isFinite(hours) && hours >= 0 ? hours : DEFAULT_RENEWAL_LAG_HOURS
}

/** The paying rule: production, a live status, and the period (or the grace
 *  period) still ahead. A cancel that takes effect at period end stays paying
 *  until then, and no longer.
 *
 *  Renewal lag, on purpose and in the open: a row set to renew (`autoRenew`)
 *  stays paying for `renewalLag` hours past `max(periodEnd, graceUntil)`,
 *  because stores deliver the renewal some time after the period ends and a
 *  renewing subscriber must not lose access in that gap. The reconcile, every
 *  six hours, re-reads every such row well inside the lag (see ALLOWANCE_HOURS),
 *  so a renewal that never came ends it then. A row that will not renew gets no
 *  lag. Set the lag with RENEWAL_LAG_HOURS. */
export function isPaying(sub: Subscription, nowMs: number, renewalLag: number = DEFAULT_RENEWAL_LAG_HOURS): boolean {
  if (sub.environment !== 'production' || !LIVE.has(sub.status)) return false
  const lagMs = sub.autoRenew ? renewalLag * HOUR_MS : 0
  return endOf(sub) + lagMs > nowMs
}

function endOf(sub: Subscription): number {
  const ends = [sub.periodEnd, sub.graceUntil].filter((v): v is string => v !== null).map((v) => Date.parse(v))
  return ends.length ? Math.max(...ends) : Number.NEGATIVE_INFINITY
}

export interface Entitlement {
  paying: boolean
  store: StoreId | null
  productId: string | null
  until: string | null
}

export function entitlementFor(subs: Subscription[], nowMs: number, renewalLag: number = DEFAULT_RENEWAL_LAG_HOURS): Entitlement {
  let best: Subscription | null = null
  for (const s of subs) {
    if (!isPaying(s, nowMs, renewalLag)) continue
    if (!best || endOf(s) > endOf(best)) best = s
  }
  if (!best) return { paying: false, store: null, productId: null, until: null }
  const until = [best.periodEnd, best.graceUntil].filter((v): v is string => v !== null).sort().pop() ?? null
  return { paying: true, store: best.store, productId: best.productId, until }
}

/** Constant-time comparison for the entitlement bearer token. */
export function tokensMatch(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given)
  const b = new TextEncoder().encode(expected)
  let diff = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0 && expected.length > 0
}
