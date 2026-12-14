import type { StoreId, Subscription } from './types'

const LIVE = new Set(['active', 'trialing', 'grace'])

/** The paying rule: production, a live status, and the period (or the grace
 *  period) still ahead. A cancel that takes effect at period end stays paying
 *  until then. No hidden backstop: the daily reconcile catches a missed
 *  notification. */
export function isPaying(sub: Subscription, nowMs: number): boolean {
  if (sub.environment !== 'production' || !LIVE.has(sub.status)) return false
  return endOf(sub) > nowMs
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

export function entitlementFor(subs: Subscription[], nowMs: number): Entitlement {
  let best: Subscription | null = null
  for (const s of subs) {
    if (!isPaying(s, nowMs)) continue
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
