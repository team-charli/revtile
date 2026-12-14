import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import sharedSql from '../src/datasets-sql.json'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDevice, deviceForToken, listDevices, setPush } from '../src/devices'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import type { AppOptions } from '../src/options'
import { d1Store } from '../src/store'
import { isoUtc, type EventInput, type SubscriptionInput } from '../src/types'

const ADMIN = 'admin-test-token'
const adminEnv: Env = { ...env, ADMIN_TOKEN: ADMIN, REVTILE_URL: 'https://rt.example.workers.dev' }
const HOUR = 3_600_000
type Json = Record<string, unknown>

async function call(path: string, o: { method?: string; body?: unknown; token?: string | null; env?: Env; opts?: AppOptions; headers?: Record<string, string> } = {}): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...o.headers }
  if (o.token) headers.Authorization = `Bearer ${o.token}`
  const init: RequestInit = { method: o.method ?? 'GET', headers }
  if (o.body !== undefined) init.body = JSON.stringify(o.body)
  const ctx = createExecutionContext()
  const res = await createApp(o.opts ?? {}).request(`https://revtile.test${path}`, init, o.env ?? adminEnv, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
const json = async (res: Response): Promise<Json> => (await res.json()) as Json

function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'price_pro', status: 'active',
    periodStart: isoUtc(Date.now() - 2 * HOUR), periodEnd: isoUtc(Date.now() + 700 * HOUR), graceUntil: null, autoRenew: true,
    priceMicros: 9_990_000, currency: 'USD', environment: 'production', ...over,
  }
}
function ev(over: Partial<EventInput> = {}): EventInput {
  return {
    store: 'stripe', storeRef: 'sub_A', type: 'started', storeType: 't', occurredAt: isoUtc(Date.now() - HOUR),
    priceMicros: 9_990_000, currency: 'USD', payloadHash: `h-${crypto.randomUUID()}`, ...over,
  }
}

async function device(o: { includeSandbox?: boolean } = {}): Promise<{ id: string; token: string }> {
  return createDevice(env.DB, { name: 'phone', includeSandbox: o.includeSandbox }, Date.now())
}

describe('device routes', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM devices;')
  })

  it('answer 401 for no token, an unknown token, and a revoked token', async () => {
    const d = await device()
    await call(`/admin/devices/${d.id}`, { method: 'DELETE', token: ADMIN })
    for (const token of [null, 'nope', d.token]) {
      for (const path of ['/device/status', '/device/events', '/device/users/user-1']) {
        const res = await call(path, { token })
        expect(res.status, `${path} ${String(token)}`).toBe(401)
      }
    }
  })

  it('/device/status is production by default, with booked, version and mode', async () => {
    const d = await device()
    await d1Store(env.DB).applyChange(sub(), ev())
    const body = await json(await call('/device/status', { token: d.token }))
    expect(body.paying).toBe(1)
    expect(body.booked).toEqual({ h24: [{ currency: 'USD', micros: 9_990_000, sales: 1 }], d30: [{ currency: 'USD', micros: 9_990_000, sales: 1 }] })
    expect(body).toMatchObject({ version: '1.3.0', mode: 'raptor', environment: 'production' })
  })

  it('/device/status?environment=sandbox is 403 unless include_sandbox, and then counts sandbox rows only', async () => {
    await d1Store(env.DB).applyChange(sub({ environment: 'sandbox', storeRef: 'sub_S' }), ev({ storeRef: 'sub_S' }))
    const plain = await device()
    expect((await call('/device/status?environment=sandbox', { token: plain.token })).status).toBe(403)
    expect((await call('/device/status?environment=moon', { token: plain.token })).status).toBe(400)
    const sandboxed = await device({ includeSandbox: true })
    const prod = await json(await call('/device/status', { token: sandboxed.token }))
    const sand = await json(await call('/device/status?environment=sandbox', { token: sandboxed.token }))
    expect(prod.paying).toBe(0)
    expect(sand.paying).toBe(1)
    expect(sand.environment).toBe('sandbox')
  })

  it('the live SQL contains exactly one environment = production', () => {
    const live = (sharedSql as { datasets: Record<string, string> }).datasets.live ?? ''
    expect(live.split("environment = 'production'").length - 1).toBe(1)
  })

  it('/device/events pages newest first with before', async () => {
    const d = await device()
    const store = d1Store(env.DB)
    for (let i = 0; i < 3; i++) await store.applyChange(sub({ storeRef: `sub_${i}` }), ev({ storeRef: `sub_${i}`, payloadHash: `p${i}` }))
    const first = await json(await call('/device/events?limit=2', { token: d.token }))
    const items = first.items as { storeRef: string; receivedAt: string }[]
    expect(items).toHaveLength(2)
    expect(items[0]!.receivedAt >= items[1]!.receivedAt).toBe(true)
    expect(typeof first.nextBefore).toBe('string')
    const second = await json(await call(`/device/events?limit=2&before=${encodeURIComponent(String(first.nextBefore))}`, { token: d.token }))
    expect((second.items as unknown[]).length).toBe(1)
    expect(second.nextBefore).toBeNull()
  })

  it('/device/events carries each product\'s display name when it has one', async () => {
    const d = await device()
    await d1Store(env.DB).applyChange(sub({ storeRef: 'sub_N' }), ev({ storeRef: 'sub_N', payloadHash: 'pn1' }))
    await env.DB.prepare("INSERT INTO products (store, product_id, display_name, source, updated_at) VALUES ('stripe', 'price_pro', 'Pro', 'store', 'x')").run()
    const body = await json(await call('/device/events', { token: d.token }))
    expect((body.items as { productName: string | null }[])[0]?.productName).toBe('Pro')
  })

  it('a refused address gets 429 before its token is even looked up, and a good token is counted per device too', async () => {
    const d = await device()
    const keys: string[] = []
    const counting: Env = { ...adminEnv, DEVICE_LIMITER: { limit: async ({ key }) => { keys.push(key); return { success: true } } } }
    const ok = await call('/device/status', { token: d.token, env: counting, headers: { 'CF-Connecting-IP': '203.0.113.7' } })
    expect(ok.status).toBe(200)
    expect(keys).toEqual(['addr:203.0.113.7', `dev:${d.id}`])
    keys.length = 0
    await call('/device/status', { token: 'not-a-token', env: counting, headers: { 'CF-Connecting-IP': '203.0.113.7' } })
    expect(keys).toEqual(['addr:203.0.113.7'])

    const refused: Env = { ...adminEnv, DEVICE_LIMITER: { limit: async () => ({ success: false }) } }
    const res = await call('/device/status', { token: d.token, env: refused })
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('60')
    expect((await listDevices(env.DB)).find((x) => x.id === d.id)?.lastSeenAt).toBeTruthy()
  })

  it('without the binding a built-in limit still holds: 60 a minute from one address, then 429', async () => {
    // One app, as a Worker isolate keeps one.
    const app = createApp()
    const statuses: number[] = []
    for (let i = 0; i < 61; i++) {
      const res = await app.request('https://revtile.test/device/status', { headers: { Authorization: 'Bearer nope', 'CF-Connecting-IP': '198.51.100.61' } }, adminEnv, createExecutionContext())
      statuses.push(res.status)
    }
    expect(statuses.slice(0, 60).every((s) => s === 401)).toBe(true)
    expect(statuses[60]).toBe(429)
  })

  it('with the binding present, the in-memory limit still applies: a binding that never refuses cannot let a flood through', async () => {
    const lax: Env = { ...adminEnv, DEVICE_LIMITER: { limit: async () => ({ success: true }) } }
    const app = createApp()
    const statuses: number[] = []
    for (let i = 0; i < 61; i++) {
      const res = await app.request('https://revtile.test/device/status', { headers: { Authorization: 'Bearer nope', 'CF-Connecting-IP': '198.51.100.62' } }, lax, createExecutionContext())
      statuses.push(res.status)
    }
    expect(statuses[59]).toBe(401)
    expect(statuses[60]).toBe(429)
  })

  it('on Cloudflare only CF-Connecting-IP counts; self-hosted, only the header CLIENT_ADDRESS_HEADER names, its first address', async () => {
    const keys: string[] = []
    const counting = (extra: Partial<Env> = {}): Env => ({ ...adminEnv, ...extra, DEVICE_LIMITER: { limit: async ({ key }) => { keys.push(key); return { success: true } } } })
    const sent = { 'X-Forwarded-For': '203.0.113.9, 10.0.0.2', 'CF-Connecting-IP': '198.51.100.7' }
    // Cloudflare: its own header, never one the client sends.
    await call('/device/status', { token: 'nope', env: counting(), headers: sent })
    // Self-hosted behind a proxy that sets X-Forwarded-For: the first address in it.
    await call('/device/status', { token: 'nope', env: counting({ REVTILE_MODE: 'triceratops', CLIENT_ADDRESS_HEADER: 'X-Forwarded-For' }), headers: sent })
    // Self-hosted with no header named: no client header is trusted.
    await call('/device/status', { token: 'nope', env: counting({ REVTILE_MODE: 'triceratops' }), headers: sent })
    expect(keys).toEqual(['addr:198.51.100.7', 'addr:203.0.113.9', 'addr:unknown'])
  })

  it('there is no demo pairing route any more', async () => {
    expect((await call('/demo/pair', { method: 'POST' })).status).toBe(404)
  })

  it('/device/users/:id answers like the admin route', async () => {
    const d = await device()
    await d1Store(env.DB).applyChange(sub(), ev())
    const body = await json(await call('/device/users/user-1', { token: d.token }))
    expect(body).toHaveProperty('entitlement')
    expect((body.subscriptions as unknown[]).length).toBe(1)
    expect((body.events as unknown[]).length).toBe(1)
  })

  it('PUT /device/push validates notifyTypes against EventType and stores them', async () => {
    const d = await device()
    const bad = await call('/device/push', { method: 'PUT', token: d.token, body: { pushToken: 'ExponentPushToken[x]', notifyTypes: ['started', 'moon'], includeSandbox: false } })
    expect(bad.status).toBe(400)
    for (const pushToken of ['not-a-token', 'ExponentPushToken[]', `ExponentPushToken[${'x'.repeat(300)}]`]) {
      const r = await call('/device/push', { method: 'PUT', token: d.token, body: { pushToken, notifyTypes: ['started'], includeSandbox: false } })
      expect(r.status, pushToken.slice(0, 30)).toBe(400)
    }
    expect((await call('/device/push', { method: 'PUT', token: d.token, body: { pushToken: 'ExpoPushToken[abc]', notifyTypes: ['started'], includeSandbox: false } })).status).toBe(204)
    const ok = await call('/device/push', { method: 'PUT', token: d.token, body: { pushToken: 'ExponentPushToken[x]', notifyTypes: ['started', 'expired'], includeSandbox: true } })
    expect(ok.status).toBe(204)
    const [row] = await listDevices(env.DB)
    expect(row).toMatchObject({ pushToken: 'ExponentPushToken[x]', notifyTypes: ['started', 'expired'], includeSandbox: true })
  })

  it('POST /device/test and POST /admin/devices/:id/test send one notification', async () => {
    const d = await device()
    await setPush(env.DB, d.id, { pushToken: 'ExponentPushToken[t]', notifyTypes: ['started'], includeSandbox: false })
    const sent: unknown[] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)))
      return Response.json({ data: [{ status: 'ok', id: 'x' }] })
    }
    expect(await json(await call('/device/test', { method: 'POST', token: d.token, opts: { fetcher } }))).toEqual({ ok: true, error: null })
    expect(await json(await call(`/admin/devices/${d.id}/test`, { method: 'POST', token: ADMIN, opts: { fetcher } }))).toEqual({ ok: true, error: null })
    expect(sent).toHaveLength(2)
    expect((await call('/admin/devices/missing/test', { method: 'POST', token: ADMIN })).status).toBe(404)
  })

  it('DELETE /device removes only the calling device', async () => {
    const a = await device()
    const b = await device()
    expect((await call('/device', { method: 'DELETE', token: a.token })).status).toBe(204)
    expect((await listDevices(env.DB)).map((d) => d.id)).toEqual([b.id])
  })
})

describe('admin device routes', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM devices;')
  })

  it('POST /admin/devices returns a pairUrl whose t is a token deviceForToken accepts', async () => {
    const res = await call('/admin/devices', { method: 'POST', token: ADMIN, body: { name: "Zach's iPhone" } })
    expect(res.status).toBe(201)
    const body = await json(res)
    const url = new URL(String(body.pairUrl))
    expect(url.protocol).toBe('revtile:')
    expect(url.host + url.pathname).toBe('pair')
    expect(url.searchParams.get('u')).toBe('https://rt.example.workers.dev')
    expect(url.searchParams.get('n')).toBe('rt.example.workers.dev')
    const t = url.searchParams.get('t') ?? ''
    expect(t).toBe(body.token)
    expect((await deviceForToken(env.DB, t, Date.now()))?.name).toBe("Zach's iPhone")
  })

  it('falls back to the request origin when REVTILE_URL is unset, and needs a name', async () => {
    const res = await call('/admin/devices', { method: 'POST', token: ADMIN, body: { name: 'p' }, env: { ...env, ADMIN_TOKEN: ADMIN } })
    expect(new URL(String((await json(res)).pairUrl)).searchParams.get('u')).toBe('https://revtile.test')
    expect((await call('/admin/devices', { method: 'POST', token: ADMIN, body: {} })).status).toBe(400)
  })

  it('GET /admin/devices lists devices without any token', async () => {
    const { token } = await createDevice(env.DB, { name: 'p' }, Date.now())
    const res = await call('/admin/devices', { token: ADMIN })
    const text = await res.text()
    expect(text).not.toContain(token)
    const items = (JSON.parse(text) as { items: Json[] }).items
    expect(items[0]).toMatchObject({ name: 'p', hasPush: false, notifyTypes: ['started', 'trial_started', 'converted', 'renewed', 'refunded'], includeSandbox: false, demo: false })
    expect(items[0]).not.toHaveProperty('pushToken')
  })

  it('DELETE /admin/devices/:id answers 204, then 404', async () => {
    const { id } = await createDevice(env.DB, { name: 'p' }, Date.now())
    expect((await call(`/admin/devices/${id}`, { method: 'DELETE', token: ADMIN })).status).toBe(204)
    expect((await call(`/admin/devices/${id}`, { method: 'DELETE', token: ADMIN })).status).toBe(404)
  })
})
