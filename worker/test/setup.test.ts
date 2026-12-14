/** GET /admin/setup: what is working, from what RevTile has seen, never from what it was told. */
import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/index'
import { forgetMilestoneWrites } from '../src/milestones'
import { createDevice } from '../src/devices'
import { d1Store } from '../src/store'
import { isoUtc, type EventInput, type SubscriptionInput } from '../src/types'

const ADMIN = 'setup-admin-token'
const ENT = env.ENTITLEMENT_TOKEN
const app = createApp()
const e = { ...env, ADMIN_TOKEN: ADMIN }

async function call(path: string, o: { method?: string; auth?: string; body?: unknown } = {}): Promise<Response> {
  const ctx = createExecutionContext()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (o.auth) headers.Authorization = `Bearer ${o.auth}`
  const res = await app.request(`https://revtile.test${path}`, { method: o.method ?? 'GET', headers, ...(o.body !== undefined ? { body: JSON.stringify(o.body) } : {}) }, e, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
const setup = async () => (await (await call('/admin/setup', { auth: ADMIN })).json()) as Record<string, any>

beforeEach(async () => {
  forgetMilestoneWrites()
  for (const t of ['milestones', 'events', 'subscriptions', 'account_tokens', 'devices', 'pipe_seen']) await env.DB.prepare(`DELETE FROM ${t}`).run()
})

describe('GET /admin/setup', () => {
  it('needs the admin token', async () => {
    expect((await call('/admin/setup')).status).toBe(401)
  })

  it('on a fresh RevTile: reachable, and nothing else proven yet', async () => {
    const s = await setup()
    expect(s.server).toMatchObject({ version: expect.any(String), mode: 'raptor' })
    expect(s.app).toEqual({ tokensIssued: 0, firstTokenAt: null, lastEntitlementCheckAt: null })
    expect(s.purchase).toEqual({ verifiedForUser: { sandbox: null, production: null }, accessGranted: { sandbox: null, production: null } })
    expect(s.phone).toEqual({ paired: 0, lastPushAt: null, lastPushError: null, lastDeliveredAt: null })
    expect(s.stores.map((x: { store: string }) => x.store)).toEqual(['apple', 'google_play', 'stripe'])
  })

  it('records the backend asking for tokens and checking access, and access granted per environment', async () => {
    await call('/accounts/token', { method: 'POST', auth: ENT, body: { userId: 'u1' } })
    await call('/entitlement/u1', { auth: ENT })
    let s = await setup()
    expect(s.app.tokensIssued).toBe(1)
    expect(s.app.lastEntitlementCheckAt).toEqual(expect.any(String))
    expect(s.purchase.accessGranted).toEqual({ sandbox: null, production: null })

    // A live sandbox subscription for u1, then the backend asks: access granted, in sandbox.
    const sub: SubscriptionInput = {
      store: 'apple', storeRef: 'otx-1', userId: 'u1', productId: 'pro', status: 'active',
      periodStart: isoUtc(Date.now() - 3_600_000), periodEnd: isoUtc(Date.now() + 86_400_000), graceUntil: null, autoRenew: true,
      priceMicros: null, currency: null, environment: 'sandbox',
    }
    const ev: EventInput = { store: 'apple', storeRef: 'otx-1', type: 'started', storeType: 't', occurredAt: isoUtc(Date.now()), priceMicros: null, currency: null, payloadHash: 'h1' }
    await d1Store(env.DB).applyChange(sub, ev)
    forgetMilestoneWrites()
    await call('/entitlement/u1', { auth: ENT })
    s = await setup()
    expect(s.purchase.accessGranted.sandbox).toEqual(expect.any(String))
    expect(s.purchase.accessGranted.production).toBeNull()
  })

  it('names the instance `revtile up` started, in /admin/setup and /admin/status', async () => {
    const stamped = { ...e, REVTILE_INSTANCE: 'inst-42' }
    const get = async (path: string) => (await (await app.request(`https://revtile.test${path}`, { headers: { Authorization: `Bearer ${ADMIN}` } }, stamped, createExecutionContext())).json()) as Record<string, any>
    expect((await get('/admin/setup')).server.instance).toBe('inst-42')
    expect((await get('/admin/status')).instance).toBe('inst-42')
  })

  it('a refused entitlement call proves nothing', async () => {
    await call('/entitlement/u1', { auth: 'wrong' })
    expect((await setup()).app.lastEntitlementCheckAt).toBeNull()
  })

  it('a phone that confirms a notification arrived, named by the device id the push carried', async () => {
    const { id, token } = await createDevice(env.DB, { name: 'Pixel' }, Date.now())
    // A phone paired with several RevTiles reports to each; only the RevTile that sent it records it.
    const other = await call('/device/delivered', { method: 'POST', auth: token, body: { device: 'someone-else' } })
    expect(await other.json()).toEqual({ ok: true, recorded: false })
    expect((await setup()).phone.lastDeliveredAt).toBeNull()
    const mine = await call('/device/delivered', { method: 'POST', auth: token, body: { device: id } })
    expect(await mine.json()).toEqual({ ok: true, recorded: true })
    const s = await setup()
    expect(s.phone.paired).toBe(1)
    expect(s.phone.lastDeliveredAt).toEqual(expect.any(String))
    expect((await call('/device/delivered', { method: 'POST', auth: 'nope', body: { device: id } })).status).toBe(401)
  })
})
