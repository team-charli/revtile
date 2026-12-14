import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDevice, setPush } from '../src/devices'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import { parseIngest } from '../src/ingest'
import { productName } from '../src/products'

const ADMIN = 'admin-test-token'
const adminEnv: Env = { ...env, ADMIN_TOKEN: ADMIN }
type Json = Record<string, unknown>

const valid = (over: Json = {}): Json => ({
  store: 'stripe', storeRef: 'sub_own_1', userId: 'user-42', productId: 'pro_monthly', productName: 'Pro',
  type: 'started', occurredAt: '2026-12-14T10:00:00Z', priceMicros: 9_990_000, currency: 'USD',
  environment: 'production', periodEnd: '2027-01-14T10:00:00Z', eventId: 'evt-own-1', ...over,
})

function expo() {
  const pushed: unknown[] = []
  const fetcher: typeof fetch = async (input, init) => {
    if (String(input instanceof Request ? input.url : input).includes('/push/send')) {
      pushed.push(JSON.parse(String(init?.body)))
      return Response.json({ data: [{ status: 'ok', id: 't' }] })
    }
    return new Response('not stubbed', { status: 404 })
  }
  return { fetcher, pushed }
}

async function ingest(body: unknown, fetcher?: typeof fetch): Promise<Response> {
  const ctx = createExecutionContext()
  const res = await createApp({ fetcher }).request('https://revtile.test/admin/ingest', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ADMIN}` }, body: JSON.stringify(body),
  }, adminEnv, ctx)
  await waitOnExecutionContext(ctx)
  return res
}

describe('parseIngest', () => {
  it('maps a valid body to a subscription and an event', async () => {
    const r = await parseIngest(valid())
    if ('error' in r) throw new Error(r.error)
    expect(r.sub).toMatchObject({ store: 'stripe', storeRef: 'sub_own_1', userId: 'user-42', productId: 'pro_monthly', status: 'active', periodEnd: '2027-01-14T10:00:00Z', autoRenew: true, environment: 'production' })
    expect(r.event).toMatchObject({ type: 'started', storeType: 'ingest', occurredAt: '2026-12-14T10:00:00Z', priceMicros: 9_990_000, currency: 'USD' })
    expect(r.productName).toBe('Pro')
  })

  it('names the first missing or invalid field', async () => {
    const cases: [Json, string][] = [
      [valid({ store: 'amazon' }), 'store'],
      [valid({ storeRef: '' }), 'storeRef'],
      [valid({ productId: 5 }), 'productId'],
      [valid({ type: 'bought' }), 'type'],
      [valid({ occurredAt: 'yesterday' }), 'occurredAt'],
      [valid({ environment: 'staging' }), 'environment'],
      [valid({ eventId: '' }), 'eventId'],
      [valid({ priceMicros: 1.5 }), 'priceMicros'],
      [valid({ currency: 'dollars' }), 'currency'],
      [valid({ status: 'happy' }), 'status'],
    ]
    for (const [body, field] of cases) {
      const r = await parseIngest(body)
      expect('error' in r ? r.error : 'ok', field).toContain(field)
    }
    expect('error' in (await parseIngest('not an object'))).toBe(true)
  })

  it('gives each type its status: trial → trialing, expired → expired, canceled → active with auto-renew off', async () => {
    const s = async (type: string) => { const r = await parseIngest(valid({ type })); if ('error' in r) throw new Error(r.error); return r.sub }
    expect((await s('trial_started')).status).toBe('trialing')
    expect((await s('expired')).status).toBe('expired')
    expect(await s('canceled')).toMatchObject({ status: 'active', autoRenew: false })
    expect((await s('refunded')).status).toBe('refunded')
    expect((await s('billing_issue')).status).toBe('past_due')
  })
})

describe('POST /admin/ingest', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM devices; DELETE FROM products;')
  })

  it('a missing or invalid field is a 400 naming it', async () => {
    const res = await ingest(valid({ type: 'bought' }))
    expect(res.status).toBe(400)
    expect(((await res.json()) as Json).error).toContain('type')
  })

  it('a fresh event records, pushes, and fills productName', async () => {
    const { id } = await createDevice(env.DB, { name: 'p' }, Date.now())
    await setPush(env.DB, id, { pushToken: 'ExponentPushToken[i]', notifyTypes: ['started'], includeSandbox: false })
    const api = expo()
    const res = await ingest(valid(), api.fetcher)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ recorded: true })
    expect(await productName(env.DB, 'stripe', 'pro_monthly')).toBe('Pro')
    expect(api.pushed).toEqual([[expect.objectContaining({ body: 'Someone just started Pro (Stripe) for $9.99.' })]])
    const { results } = await env.DB.prepare("SELECT store_type FROM events").all<{ store_type: string }>()
    expect(results).toEqual([{ store_type: 'ingest' }])
  })

  it('the same eventId again is a duplicate with no second push', async () => {
    const { id } = await createDevice(env.DB, { name: 'p' }, Date.now())
    await setPush(env.DB, id, { pushToken: 'ExponentPushToken[i]', notifyTypes: ['started'], includeSandbox: false })
    const api = expo()
    await ingest(valid(), api.fetcher)
    const again = await ingest(valid(), api.fetcher)
    expect(await again.json()).toEqual({ recorded: false, duplicate: true })
    expect(api.pushed).toHaveLength(1)
  })

  it('a productName never replaces a name the owner set', async () => {
    await env.DB.prepare("INSERT INTO products (store, product_id, display_name, source, updated_at) VALUES ('stripe', 'pro_monthly', 'Starter', 'owner', 'x')").run()
    await ingest(valid())
    expect(await productName(env.DB, 'stripe', 'pro_monthly')).toBe('Starter')
  })

  it('a canceled (auto-renew off) on a trial keeps it a trial; a brand-new row still defaults', async () => {
    await ingest(valid({ type: 'trial_started', eventId: 'e-trial', storeRef: 'sub_tr' }))
    await ingest(valid({ type: 'canceled', eventId: 'e-cancel', storeRef: 'sub_tr' }))
    const row = await env.DB.prepare("SELECT status, auto_renew FROM subscriptions WHERE store_ref = 'sub_tr'").first<{ status: string; auto_renew: number }>()
    expect(row).toEqual({ status: 'trialing', auto_renew: 0 })
  })
})

