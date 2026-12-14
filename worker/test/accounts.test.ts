import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/index'
import { d1Store } from '../src/store'
import { isoUtc, type SubscriptionInput, type EventInput } from '../src/types'

const TOKEN = 'test-entitlement-token'
const HOUR = 3_600_000
const app = createApp()

async function call(path: string, o: { method?: string; body?: unknown; auth?: string | null } = {}): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (o.auth !== null) headers.Authorization = `Bearer ${o.auth ?? TOKEN}`
  const ctx = createExecutionContext()
  const res = await app.request(`https://revtile.test${path}`, { method: o.method ?? 'GET', headers, ...(o.body !== undefined ? { body: JSON.stringify(o.body) } : {}) }, env, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
const json = async (r: Response) => (await r.json()) as Record<string, unknown>

function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'apple', storeRef: 'otx-1', userId: null, productId: 'pro', status: 'active',
    periodStart: isoUtc(Date.now() - HOUR), periodEnd: isoUtc(Date.now() + 700 * HOUR), graceUntil: null, autoRenew: true,
    priceMicros: 9_990_000, currency: 'USD', environment: 'production', ...over,
  }
}
const ev = (over: Partial<EventInput> = {}): EventInput => ({
  store: 'apple', storeRef: 'otx-1', type: 'started', storeType: 't', occurredAt: isoUtc(Date.now() - HOUR),
  priceMicros: 9_990_000, currency: 'USD', payloadHash: `h-${crypto.randomUUID()}`, ...over,
})

describe('POST /accounts/token: one account token per user, for every store', () => {
  it('needs the entitlement token', async () => {
    expect((await call('/accounts/token', { method: 'POST', body: { userId: 'u-1' }, auth: null })).status).toBe(401)
    expect((await call('/accounts/token', { method: 'POST', body: { userId: 'u-1' }, auth: 'wrong' })).status).toBe(401)
  })

  it('answers the same lowercase UUID for the same user every time, a different one per user, and the same for Apple and Play', async () => {
    const a = await json(await call('/accounts/token', { method: 'POST', body: { userId: 'firebase:Xy9' } }))
    const again = await json(await call('/accounts/token', { method: 'POST', body: { userId: 'firebase:Xy9' } }))
    const b = await json(await call('/accounts/token', { method: 'POST', body: { userId: 'firebase:Zz1' } }))
    expect(a.appAccountToken).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(again.appAccountToken).toBe(a.appAccountToken)
    expect(b.appAccountToken).not.toBe(a.appAccountToken)
    expect(a.obfuscatedAccountId).toBe(a.appAccountToken)
    expect(a.userId).toBe('firebase:Xy9')
  })

  it('refuses a missing or empty user id', async () => {
    expect((await call('/accounts/token', { method: 'POST', body: {} })).status).toBe(400)
    expect((await call('/accounts/token', { method: 'POST', body: { userId: '' } })).status).toBe(400)
  })
})

describe('GET /entitlement/<user id> finds the user\'s purchases under their account token', () => {
  it('a purchase filed under the token answers for the developer\'s own user id', async () => {
    const t = (await json(await call('/accounts/token', { method: 'POST', body: { userId: 'clerk_user_7' } }))).appAccountToken as string
    await d1Store(env.DB).applyChange(sub({ userId: t }), ev())
    const ent = await json(await call('/entitlement/clerk_user_7'))
    expect(ent).toMatchObject({ paying: true, access: true, store: 'apple', productId: 'pro' })
  })
})

describe('access: test purchases unlock the app; revenue still ignores them', () => {
  it('a live sandbox subscription gives access but is not paying', async () => {
    await d1Store(env.DB).applyChange(sub({ storeRef: 'otx-sb', userId: 'tester-1', environment: 'sandbox' }), ev({ storeRef: 'otx-sb' }))
    const ent = await json(await call('/entitlement/tester-1'))
    expect(ent).toMatchObject({ paying: false, access: true, environment: 'sandbox', store: 'apple', productId: 'pro' })
  })
  it('nothing live: no access, nothing paying', async () => {
    const ent = await json(await call('/entitlement/nobody-at-all'))
    expect(ent).toEqual({ paying: false, access: false, store: null, productId: null, until: null, environment: null })
  })
})
