import { SELF, env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { entitlementFor, isPaying } from '../src/entitlement'
import { d1Store } from '../src/store'
import type { Subscription } from '../src/types'

const NOW = Date.parse('2026-12-14T00:00:00Z')
const FUTURE = '2026-12-20T00:00:00Z'
const PAST = '2026-12-10T00:00:00Z'

function s(over: Partial<Subscription> = {}): Subscription {
  return {
    id: 'x', store: 'stripe', storeRef: 'sub_1', userId: 'u', productId: 'p', status: 'active',
    periodStart: null, periodEnd: FUTURE, graceUntil: null, autoRenew: true, priceMicros: null, currency: null,
    environment: 'production', createdAt: PAST, updatedAt: PAST, ...over,
  }
}

describe('isPaying', () => {
  it('counts an active production subscription with its period ahead', () => {
    expect(isPaying(s(), NOW)).toBe(true)
  })
  it('keeps a cancel-at-period-end subscription paying until the period ends', () => {
    expect(isPaying(s({ autoRenew: false }), NOW)).toBe(true)
    expect(isPaying(s({ autoRenew: false, periodEnd: PAST }), NOW)).toBe(false)
  })
  it('never counts a sandbox subscription', () => {
    expect(isPaying(s({ environment: 'sandbox' }), NOW)).toBe(false)
  })
  it('counts a grace period until it runs out', () => {
    expect(isPaying(s({ status: 'grace', periodEnd: PAST, graceUntil: FUTURE }), NOW)).toBe(true)
    expect(isPaying(s({ status: 'grace', periodEnd: PAST, graceUntil: PAST }), NOW)).toBe(false)
  })
  it('counts trials, and nothing that has ended', () => {
    expect(isPaying(s({ status: 'trialing' }), NOW)).toBe(true)
    for (const status of ['canceled', 'expired', 'refunded', 'past_due'] as const) {
      expect(isPaying(s({ status }), NOW)).toBe(false)
    }
  })
})

describe('entitlementFor', () => {
  it('reports the paying row with the latest end', () => {
    const e = entitlementFor([s({ store: 'apple', periodEnd: FUTURE }), s({ store: 'stripe', periodEnd: '2027-01-01T00:00:00Z' }), s({ status: 'expired', periodEnd: '2030-01-01T00:00:00Z' })], NOW)
    expect(e).toEqual({ paying: true, store: 'stripe', productId: 'p', until: '2027-01-01T00:00:00Z' })
  })
  it('reports not paying when nothing pays', () => {
    expect(entitlementFor([], NOW)).toEqual({ paying: false, store: null, productId: null, until: null })
  })
})

describe('GET /entitlement/:user_id', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
    await d1Store(env.DB).applyChange(
      { store: 'stripe', storeRef: 'sub_E', userId: 'user-e', productId: 'pro', status: 'active', periodStart: null, periodEnd: '2099-01-01T00:00:00Z', graceUntil: null, autoRenew: true, priceMicros: 1, currency: 'USD', environment: 'production' },
      { store: 'stripe', storeRef: 'sub_E', type: 'started', storeType: 't', occurredAt: '2026-12-01T00:00:00Z', priceMicros: 1, currency: 'USD', payloadHash: 'e1' },
    )
  })
  it('refuses a request without the token', async () => {
    const res = await SELF.fetch('https://revtile.test/entitlement/user-e')
    expect(res.status).toBe(401)
    const wrong = await SELF.fetch('https://revtile.test/entitlement/user-e', { headers: { Authorization: 'Bearer nope' } })
    expect(wrong.status).toBe(401)
  })
  it('answers for the user with the right token', async () => {
    const res = await SELF.fetch('https://revtile.test/entitlement/user-e', { headers: { Authorization: 'Bearer test-entitlement-token' } })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ paying: true, store: 'stripe', productId: 'pro', until: '2099-01-01T00:00:00Z' })
  })
})
