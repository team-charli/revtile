import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { d1Store, sha256Hex } from '../src/store'
import type { EventInput, SubscriptionInput } from '../src/types'

function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'pro_monthly', status: 'active',
    periodStart: '2026-12-01T00:00:00Z', periodEnd: '2027-01-01T00:00:00Z', graceUntil: null, autoRenew: true,
    priceMicros: 59_990_000, currency: 'USD', environment: 'production', ...over,
  }
}
function ev(over: Partial<EventInput> = {}): EventInput {
  return {
    store: 'stripe', storeRef: 'sub_A', type: 'started', storeType: 'customer.subscription.created',
    occurredAt: '2026-12-01T00:00:00Z', priceMicros: 59_990_000, currency: 'USD', payloadHash: 'stripe:evt_1', ...over,
  }
}

describe('d1Store.applyChange', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
  })

  it('writes one row and one event, and a resent notification writes nothing', async () => {
    const store = d1Store(env.DB)
    const first = await store.applyChange(sub(), ev())
    expect(first.duplicate).toBe(false)
    const again = await store.applyChange(sub({ status: 'expired' }), ev())
    expect(again.duplicate).toBe(true)
    expect(again.subscription.status).toBe('active')
    const n = await env.DB.prepare('SELECT count(*) AS n FROM events').first<{ n: number }>()
    expect(n?.n).toBe(1)
  })

  it('never moves a subscription back to an older period, but keeps the event', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(sub({ periodEnd: '2027-02-01T00:00:00Z' }), ev({ payloadHash: 'h-new', type: 'renewed' }))
    const late = await store.applyChange(
      sub({ periodEnd: '2027-01-01T00:00:00Z', status: 'past_due' }),
      ev({ payloadHash: 'h-old', type: 'billing_issue' }),
    )
    expect(late.duplicate).toBe(false)
    expect(late.subscription.periodEnd).toBe('2027-02-01T00:00:00Z')
    expect(late.subscription.status).toBe('active')
    const n = await env.DB.prepare('SELECT count(*) AS n FROM events').first<{ n: number }>()
    expect(n?.n).toBe(2)
  })

  it('fills a missing user id but never overwrites one', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(sub({ userId: null }), ev({ payloadHash: 'h1' }))
    const filled = await store.applyChange(sub({ userId: 'user-9' }), ev({ payloadHash: 'h2', type: 'renewed' }))
    expect(filled.subscription.userId).toBe('user-9')
    const kept = await store.applyChange(sub({ userId: 'someone-else' }), ev({ payloadHash: 'h3', type: 'renewed' }))
    expect(kept.subscription.userId).toBe('user-9')
  })

  it('keeps a purchase with no user id', async () => {
    const store = d1Store(env.DB)
    const r = await store.applyChange(sub({ userId: null }), ev())
    expect(r.subscription.userId).toBeNull()
    expect(await store.bySubscriptionRef('stripe', 'sub_A')).not.toBeNull()
  })

  it('finds a user\'s subscriptions and the stale active ones', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(sub({ periodEnd: '2026-12-10T00:00:00Z' }), ev({ payloadHash: 'a' }))
    await store.applyChange(sub({ storeRef: 'sub_B', periodEnd: '2026-12-13T20:00:00Z' }), ev({ storeRef: 'sub_B', payloadHash: 'b' }))
    expect((await store.forUser('user-1')).length).toBe(2)
    const stale = await store.staleActive('2026-12-14T00:00:00Z', { apple: 48, google_play: 48, stripe: 24 })
    expect(stale.map((s) => s.storeRef)).toEqual(['sub_A'])
  })
})

describe('sha256Hex', () => {
  it('hashes text to lowercase hex', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

describe('d1Store.attachUser', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
  })
  it('gives an unattributed row its user once, and never overwrites', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(sub({ userId: null }), ev())
    expect((await store.attachUser('stripe', 'sub_A', 'user-7'))?.userId).toBe('user-7')
    expect((await store.attachUser('stripe', 'sub_A', 'user-8'))?.userId).toBe('user-7')
    const n = await env.DB.prepare('SELECT count(*) AS n FROM events').first<{ n: number }>()
    expect(n?.n).toBe(1)
  })
  it('fills the user on a resent notification that carries one', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(sub({ userId: null }), ev())
    const again = await store.applyChange(sub({ userId: 'user-3' }), ev())
    expect(again.duplicate).toBe(true)
    expect(again.subscription.userId).toBe('user-3')
  })
})

describe('d1Store.markPipeSeen', () => {
  it('keeps one row per store, the latest sighting and its kind', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const store = d1Store(env.DB)
    await store.markPipeSeen('stripe', 'customer.created', '2026-12-14T00:00:00Z')
    await store.markPipeSeen('stripe', 'invoice.paid', '2026-12-14T01:00:00Z')
    await store.markPipeSeen('apple', 'TEST', '2026-12-14T02:00:00Z')
    const { results } = await env.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen ORDER BY store').all()
    expect(results).toEqual([
      { store: 'apple', last_seen_at: '2026-12-14T02:00:00Z', last_kind: 'TEST' },
      { store: 'stripe', last_seen_at: '2026-12-14T01:00:00Z', last_kind: 'invoice.paid' },
    ])
  })
})
