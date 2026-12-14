import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { entitlementFor, isPaying } from '../src/entitlement'
import { createApp } from '../src/index'
import { d1Store } from '../src/store'
import type { Subscription } from '../src/types'

const NOW = Date.parse('2026-12-14T00:00:00Z')
const FUTURE = '2026-12-20T00:00:00Z'
const PAST = '2026-12-10T00:00:00Z'
const HOUR = 3_600_000
const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')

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

describe('isPaying: renewal lag', () => {
  it('keeps an auto-renewing row paying for the lag past its period end, and not after', () => {
    expect(isPaying(s({ periodEnd: iso(NOW - 2 * HOUR) }), NOW)).toBe(true)
    expect(isPaying(s({ periodEnd: iso(NOW - 25 * HOUR) }), NOW)).toBe(false)
  })
  it('gives a row that will not renew no lag', () => {
    expect(isPaying(s({ autoRenew: false, periodEnd: iso(NOW - HOUR) }), NOW)).toBe(false)
  })
  it('counts the lag from the end of grace when grace runs later', () => {
    expect(isPaying(s({ status: 'grace', periodEnd: iso(NOW - 48 * HOUR), graceUntil: iso(NOW - 2 * HOUR) }), NOW)).toBe(true)
    expect(isPaying(s({ status: 'grace', periodEnd: iso(NOW - 48 * HOUR), graceUntil: iso(NOW - 25 * HOUR) }), NOW)).toBe(false)
  })
  it('takes no lag when it is zero, and never revives a status that is not live', () => {
    expect(isPaying(s({ periodEnd: iso(NOW - 2 * HOUR) }), NOW, 0)).toBe(false)
    expect(isPaying(s({ status: 'past_due', periodEnd: iso(NOW - 2 * HOUR) }), NOW)).toBe(false)
  })
})

describe('entitlementFor', () => {
  it('reports the paying row with the latest end', () => {
    const e = entitlementFor([s({ store: 'apple', periodEnd: FUTURE }), s({ store: 'stripe', periodEnd: '2027-01-01T00:00:00Z' }), s({ status: 'expired', periodEnd: '2030-01-01T00:00:00Z' })], NOW)
    expect(e).toEqual({ paying: true, access: true, store: 'stripe', productId: 'p', until: '2027-01-01T00:00:00Z', environment: 'production' })
  })
  it('reports not paying when nothing pays', () => {
    expect(entitlementFor([], NOW)).toEqual({ paying: false, access: false, store: null, productId: null, until: null, environment: null })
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
    const res = await exports.default.fetch('https://revtile.test/entitlement/user-e')
    expect(res.status).toBe(401)
    const wrong = await exports.default.fetch('https://revtile.test/entitlement/user-e', { headers: { Authorization: 'Bearer nope' } })
    expect(wrong.status).toBe(401)
  })
  it('answers for the user with the right token', async () => {
    const res = await exports.default.fetch('https://revtile.test/entitlement/user-e', { headers: { Authorization: 'Bearer test-entitlement-token' } })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ paying: true, access: true, store: 'stripe', productId: 'pro', until: '2099-01-01T00:00:00Z', environment: 'production' })
  })
})

describe('GET /entitlement/:user_id: RENEWAL_LAG_HOURS', () => {
  async function paying(lag: string | undefined): Promise<boolean> {
    const ctx = createExecutionContext()
    const res = await createApp({ now: () => NOW }).request(
      'https://revtile.test/entitlement/user-lag',
      { headers: { Authorization: 'Bearer test-entitlement-token' } },
      { ...env, RENEWAL_LAG_HOURS: lag },
      ctx,
    )
    await waitOnExecutionContext(ctx)
    const body: { paying: boolean } = await res.json()
    return body.paying
  }

  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
    await d1Store(env.DB).applyChange(
      { store: 'stripe', storeRef: 'sub_L', userId: 'user-lag', productId: 'pro', status: 'active', periodStart: null, periodEnd: iso(NOW - 2 * HOUR), graceUntil: null, autoRenew: true, priceMicros: 1, currency: 'USD', environment: 'production' },
      { store: 'stripe', storeRef: 'sub_L', type: 'started', storeType: 't', occurredAt: '2026-11-14T00:00:00Z', priceMicros: 1, currency: 'USD', payloadHash: 'lag1' },
    )
  })

  it('applies the 24 hour default when unset', async () => {
    expect(await paying(undefined)).toBe(true)
  })
  it('takes no lag when set to 0', async () => {
    expect(await paying('0')).toBe(false)
  })
  it('reads a custom lag in hours', async () => {
    expect(await paying('1')).toBe(false)
    expect(await paying('3')).toBe(true)
  })
})
