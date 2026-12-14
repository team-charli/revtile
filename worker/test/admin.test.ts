import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import type { AppOptions } from '../src/options'
import { createDevice, setPush } from '../src/devices'
import { d1Store } from '../src/store'
import { isoUtc, type EventInput, type SubscriptionInput } from '../src/types'
import { derFromB64 } from './fixtures/apple-certs'
import { TEST_INTERMEDIATE_DER_B64, TEST_LEAF_DER_B64, TEST_LEAF_PKCS8_B64, TEST_ROOT_DER_B64 } from './fixtures/apple-test-chain/chain'

const TOKEN = 'admin-test-token'
const adminEnv: Env = { ...env, ADMIN_TOKEN: TOKEN }
const HOUR = 3_600_000
const DAY = 24 * HOUR
const ago = (ms: number): string => isoUtc(Date.now() - ms)

type Json = Record<string, unknown>

async function call(
  path: string,
  o: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; token?: string | null; env?: Env; opts?: AppOptions } = {},
): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = o.token === undefined ? TOKEN : o.token
  if (token !== null) headers.Authorization = `Bearer ${token}`
  const init: RequestInit = { method: o.method ?? 'GET', headers }
  if (o.body !== undefined) init.body = JSON.stringify(o.body)
  const ctx = createExecutionContext()
  const res = await createApp(o.opts ?? {}).request(`https://revtile.test${path}`, init, o.env ?? adminEnv, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
async function json<T = Json>(res: Response): Promise<T> {
  return (await res.json()) as T
}

function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'pro_monthly', status: 'active',
    periodStart: ago(2 * HOUR), periodEnd: isoUtc(Date.now() + 28 * DAY), graceUntil: null, autoRenew: true,
    priceMicros: 9_990_000, currency: 'USD', environment: 'production', ...over,
  }
}
function ev(over: Partial<EventInput> = {}): EventInput {
  return {
    store: 'stripe', storeRef: 'sub_A', type: 'started', storeType: 'customer.subscription.created',
    occurredAt: ago(2 * HOUR), priceMicros: 9_990_000, currency: 'USD', payloadHash: `seed:${crypto.randomUUID()}`, ...over,
  }
}
async function seed(s: Partial<SubscriptionInput>, e: Partial<EventInput> = {}): Promise<void> {
  const input = sub(s)
  await d1Store(env.DB).applyChange(input, ev({ store: input.store, storeRef: input.storeRef, ...e }))
}
async function count(sql: string, ...binds: unknown[]): Promise<number> {
  return (await env.DB.prepare(sql).bind(...binds).first<{ n: number }>())?.n ?? -1
}

beforeEach(async () => {
  await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM pipe_seen;')
})

const ROUTES: { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string; body?: unknown }[] = [
  { method: 'GET', path: '/admin/status' },
  { method: 'GET', path: '/admin/users/user-1' },
  { method: 'GET', path: '/admin/subscriptions' },
  { method: 'GET', path: '/admin/events' },
  { method: 'GET', path: '/admin/pipes' },
  { method: 'GET', path: '/admin/datasets/live' },
  { method: 'POST', path: '/admin/import/stripe', body: {} },
  { method: 'POST', path: '/admin/import/apple', body: { startDate: 0, endDate: 1 } },
  { method: 'GET', path: '/admin/products' },
  { method: 'PUT', path: '/admin/products/stripe/price_1', body: { name: 'Pro' } },
  { method: 'POST', path: '/admin/products/sync', body: {} },
  { method: 'POST', path: '/admin/ingest', body: {} },
  { method: 'POST', path: '/admin/devices', body: { name: 'p' } },
  { method: 'GET', path: '/admin/devices' },
]

describe('admin auth', () => {
  it('answers 404 on every admin route while ADMIN_TOKEN is unset, whatever the bearer', async () => {
    for (const r of ROUTES) {
      for (const token of [TOKEN, null, '']) {
        const res = await call(r.path, { method: r.method, body: r.body, token, env: { ...env, ADMIN_TOKEN: undefined } })
        expect(res.status, `${r.method} ${r.path}`).toBe(404)
      }
    }
    expect((await call('/admin/status', { env: { ...env, ADMIN_TOKEN: '' } })).status).toBe(404)
  })

  it('answers 401 to a missing, wrong or differently-cased bearer, and never the entitlement token', async () => {
    for (const r of ROUTES) {
      for (const token of [null, 'wrong', `${TOKEN}x`, TOKEN.toUpperCase(), 'test-entitlement-token']) {
        const res = await call(r.path, { method: r.method, body: r.body, token })
        expect(res.status, `${r.method} ${r.path} ${String(token)}`).toBe(401)
        expect(await json(res)).toEqual({ error: 'unauthorized' })
      }
    }
    const basic = await createApp().request('https://revtile.test/admin/status', { headers: { Authorization: `Basic ${btoa(`x:${TOKEN}`)}` } }, adminEnv, createExecutionContext())
    expect(basic.status).toBe(401)
  })
})

describe('GET /admin/status', () => {
  it("answers the dashboard's live row with production-only counts, the version and the mode", async () => {
    await seed({ storeRef: 'sub_new', userId: 'user-1' }, { occurredAt: ago(2 * HOUR) })
    await seed({ store: 'apple', storeRef: 'tx_old', userId: null, periodEnd: isoUtc(Date.now() + 300 * DAY) }, { occurredAt: ago(3 * DAY), storeType: 'SUBSCRIBED' })
    await seed({ storeRef: 'sub_trial', userId: 'user-3', status: 'trialing', priceMicros: null, periodEnd: isoUtc(Date.now() + 3 * DAY) }, { type: 'trial_started', occurredAt: ago(HOUR) })
    await seed({ storeRef: 'sub_sbx', userId: 'user-4', environment: 'sandbox' }, { occurredAt: ago(HOUR) })

    const res = await call('/admin/status')
    expect(res.status).toBe(200)
    const body = await json(res)
    expect(body).toMatchObject({
      version: '1.3.0', mode: 'raptor',
      new_5h: 1, new_5h_stripe: 1, new_5h_apple: 0, new_24h: 1, new_28d: 2,
      paying: 2, paying_stripe: 1, paying_apple: 1, paying_play: 0, unattributed: 1,
      trials_active: 1, trials_end_7d: 1, past_due: 0,
    })
    expect(typeof body.now_utc).toBe('string')

    const tri = await json(await call('/admin/status', { env: { ...adminEnv, REVTILE_MODE: 'triceratops' } }))
    expect(tri).toMatchObject({ version: '1.3.0', mode: 'triceratops', paying: 2 })
  })
})

describe('GET /admin/users/:userId', () => {
  it('answers the entitlement, every subscription in both environments and the history newest first', async () => {
    await seed({ storeRef: 'sub_A', userId: 'user-1' }, { occurredAt: ago(30 * DAY), payloadHash: 'h1' })
    await d1Store(env.DB).applyChange(sub({ storeRef: 'sub_A' }), ev({ storeRef: 'sub_A', type: 'renewed', storeType: 'invoice.paid', occurredAt: ago(2 * DAY), payloadHash: 'h2' }))
    await seed({ store: 'apple', storeRef: 'tx_1', userId: 'user-1', status: 'expired', autoRenew: false, periodEnd: ago(40 * DAY), environment: 'sandbox' }, { occurredAt: ago(70 * DAY), storeType: 'SUBSCRIBED', payloadHash: 'h3' })
    await seed({ storeRef: 'sub_other', userId: 'user-2' })

    const res = await call('/admin/users/user-1')
    expect(res.status).toBe(200)
    const body = await json<{ entitlement: Json; subscriptions: Json[]; events: Json[] }>(res)
    expect(body.entitlement).toMatchObject({ paying: true, store: 'stripe', productId: 'pro_monthly' })
    expect(body.subscriptions.map((s) => s.storeRef).sort()).toEqual(['sub_A', 'tx_1'])
    expect(body.subscriptions.find((s) => s.storeRef === 'tx_1')).toMatchObject({ store: 'apple', status: 'expired', environment: 'sandbox', userId: 'user-1', autoRenew: false })
    expect(body.events.map((e) => e.type)).toEqual(['renewed', 'started', 'started'])
    expect(body.events[0]).toMatchObject({
      store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'pro_monthly', environment: 'production',
      type: 'renewed', storeType: 'invoice.paid', priceMicros: 9_990_000, currency: 'USD',
    })
    expect(Object.keys(body.events[0] ?? {}).sort()).toEqual(
      ['currency', 'environment', 'id', 'occurredAt', 'priceMicros', 'productId', 'receivedAt', 'store', 'storeRef', 'storeType', 'subscriptionId', 'type', 'userId'],
    )
  })

  it('answers a user RevTile has never heard of as not paying, with empty lists', async () => {
    expect(await json(await call('/admin/users/nobody'))).toEqual({
      entitlement: { paying: false, access: false, store: null, productId: null, until: null, environment: null }, subscriptions: [], events: [],
    })
  })
})

describe('GET /admin/subscriptions', () => {
  async function seedFive(): Promise<void> {
    const rows: [string, Partial<SubscriptionInput>][] = [
      ['s1', {}], ['s2', { store: 'apple' }], ['s3', { status: 'expired' }], ['s4', { environment: 'sandbox' }], ['s5', {}],
    ]
    for (const [i, [ref, over]] of rows.entries()) {
      await seed({ storeRef: ref, ...over })
      await env.DB.prepare('UPDATE subscriptions SET updated_at = ? WHERE store_ref = ?').bind(isoUtc(Date.parse('2026-12-01T00:00:00Z') + i * HOUR), ref).run()
    }
  }

  it('pages newest updated_at first with an opaque cursor until nextCursor is null', async () => {
    await seedFive()
    const seen: string[] = []
    let cursor: string | null = null
    let pages = 0
    do {
      const q: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
      const res = await call(`/admin/subscriptions?limit=2${q}`)
      expect(res.status).toBe(200)
      const body = await json<{ items: Json[]; nextCursor: string | null }>(res)
      expect(body.items.length).toBeLessThanOrEqual(2)
      seen.push(...body.items.map((s) => String(s.storeRef)))
      cursor = body.nextCursor
      pages++
    } while (cursor && pages < 10)
    expect(pages).toBe(3)
    expect(seen).toEqual(['s5', 's4', 's3', 's2', 's1'])
  })

  it('filters by store, status and environment, and answers both environments by default', async () => {
    await seedFive()
    const refs = async (q: string) => (await json<{ items: Json[] }>(await call(`/admin/subscriptions?${q}`))).items.map((s) => s.storeRef)
    expect(await refs('')).toEqual(['s5', 's4', 's3', 's2', 's1'])
    expect(await refs('store=apple')).toEqual(['s2'])
    expect(await refs('status=expired')).toEqual(['s3'])
    expect(await refs('environment=sandbox')).toEqual(['s4'])
    expect(await refs('store=stripe&status=active&environment=production')).toEqual(['s5', 's1'])
    const page = await json<{ items: Json[]; nextCursor: string | null }>(await call('/admin/subscriptions?limit=500'))
    expect(page.nextCursor).toBeNull()
    expect(page.items[0]).toMatchObject({ store: 'stripe', storeRef: 's5', userId: 'user-1', status: 'active', environment: 'production', autoRenew: true })
  })

  it('refuses a limit over 500, an unknown filter value and a cursor it did not write', async () => {
    for (const q of ['limit=501', 'limit=0', 'limit=abc', 'store=paypal', 'status=paying', 'environment=staging', 'cursor=bm90LWEtY3Vyc29y']) {
      const res = await call(`/admin/subscriptions?${q}`)
      expect(res.status, q).toBe(400)
      expect(await json(res), q).toHaveProperty('error')
    }
  })
})

describe('GET /admin/events', () => {
  async function seedReceived(): Promise<void> {
    await seed({ storeRef: 'sub_A' }, { payloadHash: 'e1', occurredAt: '2026-12-01T00:00:00Z' })
    await d1Store(env.DB).applyChange(sub({ storeRef: 'sub_A' }), ev({ storeRef: 'sub_A', type: 'renewed', payloadHash: 'e2', occurredAt: '2026-12-02T00:00:00Z' }))
    await seed({ storeRef: 'sub_B', environment: 'sandbox', userId: 'user-9' }, { payloadHash: 'e3', occurredAt: '2026-12-03T00:00:00Z' })
    const at: Record<string, string> = { e1: '2026-12-10T00:00:00Z', e2: '2026-12-10T00:00:05Z', e3: '2026-12-10T00:00:09Z' }
    for (const [hash, received] of Object.entries(at)) await env.DB.prepare('UPDATE events SET received_at = ? WHERE payload_hash = ?').bind(received, hash).run()
  }

  it('answers events received after since, oldest first, with the last received_at to poll from', async () => {
    await seedReceived()
    const body = await json<{ items: Json[]; lastReceivedAt: string | null }>(await call('/admin/events?since=2026-12-10T00:00:00Z'))
    expect(body.items.map((e) => e.type)).toEqual(['renewed', 'started'])
    expect(body.items.map((e) => e.environment)).toEqual(['production', 'sandbox'])
    expect(body.items[1]).toMatchObject({ storeRef: 'sub_B', userId: 'user-9', receivedAt: '2026-12-10T00:00:09Z' })
    expect(body.lastReceivedAt).toBe('2026-12-10T00:00:09Z')

    const next = await json<{ items: Json[]; lastReceivedAt: string | null }>(await call(`/admin/events?since=${body.lastReceivedAt}`))
    expect(next).toEqual({ items: [], lastReceivedAt: '2026-12-10T00:00:09Z' })

    const ms = await json<{ items: Json[] }>(await call('/admin/events?since=2026-12-10T00:00:05.000Z'))
    expect(ms.items.map((e) => e.receivedAt)).toEqual(['2026-12-10T00:00:09Z'])
  })

  it('without since answers the newest events, still oldest first, and honours limit', async () => {
    await seedReceived()
    const all = await json<{ items: Json[]; lastReceivedAt: string | null }>(await call('/admin/events'))
    expect(all.items.map((e) => e.receivedAt)).toEqual(['2026-12-10T00:00:00Z', '2026-12-10T00:00:05Z', '2026-12-10T00:00:09Z'])
    const two = await json<{ items: Json[]; lastReceivedAt: string | null }>(await call('/admin/events?limit=2'))
    expect(two.items.map((e) => e.receivedAt)).toEqual(['2026-12-10T00:00:05Z', '2026-12-10T00:00:09Z'])
    const first = await json<{ items: Json[]; lastReceivedAt: string | null }>(await call('/admin/events?since=2026-01-01T00:00:00Z&limit=1'))
    expect(first).toMatchObject({ lastReceivedAt: '2026-12-10T00:00:00Z' })
    expect(await json(await call('/admin/events'))).toBeTruthy()
  })

  it('refuses a since that is not a time and a limit over 500', async () => {
    expect((await call('/admin/events?since=yesterday')).status).toBe(400)
    expect((await call('/admin/events?limit=501')).status).toBe(400)
    expect(await json(await call('/admin/events?since=2030-01-01T00:00:00Z'))).toEqual({ items: [], lastReceivedAt: '2030-01-01T00:00:00Z' })
  })
})

describe('GET /admin/pipes', () => {
  it("answers each store's pipe_seen row, whether it is enabled, and its production events in 7 days", async () => {
    await d1Store(env.DB).markPipeSeen('stripe', 'invoice.paid', '2026-12-10T00:00:00Z')
    await seed({ storeRef: 'sub_A' }, { payloadHash: 'p1' })
    await seed({ storeRef: 'sub_B' }, { payloadHash: 'p2' })
    await seed({ storeRef: 'sub_C', environment: 'sandbox' }, { payloadHash: 'p3' })
    await seed({ storeRef: 'sub_D' }, { payloadHash: 'p4' })
    await env.DB.prepare('UPDATE events SET received_at = ? WHERE payload_hash = ?').bind(ago(8 * DAY), 'p4').run()

    const e: Env = { ...adminEnv, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', APPLE_BUNDLE_ID: 'com.example.revtile' }
    const body = await json<{ items: Json[] }>(await call('/admin/pipes', { env: e }))
    expect(body.items).toEqual([
      { store: 'apple', enabled: true, lastSeenAt: null, lastKind: null, events7d: 0 },
      { store: 'google_play', enabled: false, lastSeenAt: null, lastKind: null, events7d: 0 },
      { store: 'stripe', enabled: true, lastSeenAt: '2026-12-10T00:00:00Z', lastKind: 'invoice.paid', events7d: 2 },
    ])
    const off = await json<{ items: Json[] }>(await call('/admin/pipes'))
    expect(off.items.map((p) => p.enabled)).toEqual([false, false, false])
  })
})

describe('GET /admin/datasets/:id', () => {
  it('answers the D1 datasets from the shared SQL as columns and rows', async () => {
    await seed({ storeRef: 'sub_A' })
    const live = await json<{ status: string; columns: string[]; rows: Json[] }>(await call('/admin/datasets/live'))
    expect(live.status).toBe('ok')
    expect(live.columns).toContain('paying')
    expect(live.rows).toHaveLength(1)
    expect(live.rows[0]).toMatchObject({ paying: 1, paying_stripe: 1 })
    const subs = await json<{ status: string; columns: string[]; rows: Json[] }>(await call('/admin/datasets/subscriptions'))
    expect(subs).toMatchObject({ status: 'ok', rows: [{ store: 'stripe', status: 'active', environment: 'production' }] })
    expect(subs.columns).toEqual(['id', 'user_id', 'store', 'product_id', 'status', 'period_start', 'period_end', 'grace_until', 'auto_renew', 'price_micros', 'currency', 'environment', 'created_at', 'updated_at'])
    const events = await json<{ status: string; rows: Json[] }>(await call('/admin/datasets/events'))
    expect(events).toMatchObject({ status: 'ok', rows: [{ type: 'started', store: 'stripe' }] })
  })

  it('answers missing for the PostHog datasets and for ids it does not have', async () => {
    const ph = await call('/admin/datasets/stripe_proceeds')
    expect(ph.status).toBe(200)
    expect(await json(ph)).toMatchObject({ status: 'missing' })
    const nope = await call('/admin/datasets/nope')
    expect(nope.status).toBe(404)
    expect(await json(nope)).toMatchObject({ status: 'missing' })
  })

  it('refuses a dataset whose SQL is not one read, and writes nothing', async () => {
    await seed({ storeRef: 'sub_A' })
    const opts: AppOptions = { datasetSql: { evil: 'DELETE FROM events', twice: 'SELECT 1; DELETE FROM events', sneaky: 'WITH x AS (SELECT 1) DELETE FROM events' } }
    for (const id of ['evil', 'twice', 'sneaky']) {
      const res = await call(`/admin/datasets/${id}`, { opts })
      expect(res.status, id).toBe(500)
      expect(await json(res), id).toMatchObject({ status: 'error' })
    }
    expect(await count('SELECT count(*) AS n FROM events')).toBe(1)
  })
})

// --- POST /admin/import/stripe -------------------------------------------------

const STRIPE_START = Date.parse('2026-06-01T00:00:00Z') / 1000
const PERIOD_START = Date.parse('2026-12-01T00:00:00Z') / 1000
const PERIOD_END = Date.parse('2027-01-01T00:00:00Z') / 1000

function stripeSub(id: string, over: Json = {}): Json {
  return {
    id, object: 'subscription', status: 'active', livemode: true, customer: 'cus_1', currency: 'usd',
    cancel_at_period_end: false, cancel_at: null, metadata: {}, trial_end: null, trial_start: null, start_date: STRIPE_START,
    items: {
      object: 'list',
      data: [{ id: `si_${id}`, object: 'subscription_item', quantity: 1, current_period_start: PERIOD_START, current_period_end: PERIOD_END, price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 999, recurring: { interval: 'month' } } }],
    },
    ...over,
  }
}

/** Stripe's subscription list in two pages, plus Checkout Session lookups. */
function stripeList(pages: Json[][], sessions: Record<string, string | null> = {}) {
  const calls: string[] = []
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    calls.push(url.pathname + url.search)
    if (url.pathname === '/v1/subscriptions') {
      const after = url.searchParams.get('starting_after')
      const at = after ? pages.findIndex((p) => p.some((s) => s.id === after) && p.at(-1)?.id === after) + 1 : 0
      const data = pages[at] ?? []
      return Response.json({ object: 'list', url: '/v1/subscriptions', has_more: at < pages.length - 1, data })
    }
    if (url.pathname === '/v1/checkout/sessions') {
      const subId = url.searchParams.get('subscription') ?? ''
      const ref = sessions[subId]
      const data = ref === undefined ? [] : [{ id: `cs_${subId}`, object: 'checkout.session', client_reference_id: ref, subscription: subId }]
      return Response.json({ object: 'list', url: '/v1/checkout/sessions', has_more: false, data })
    }
    return Response.json({ error: { type: 'invalid_request_error', message: `unstubbed ${url.pathname}` } }, { status: 404 })
  }
  return { fetcher, calls }
}

describe('POST /admin/import/stripe', () => {
  const stripeEnv: Env = { ...adminEnv, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' }
  const PAGES: Json[][] = [
    [stripeSub('sub_1', { metadata: { user_id: 'user-1' } }), stripeSub('sub_2')],
    [stripeSub('sub_3', { status: 'trialing', livemode: false, trial_start: STRIPE_START, trial_end: PERIOD_END, metadata: { user_id: 'user-3' } })],
  ]

  async function importAll(api: ReturnType<typeof stripeList>): Promise<Json[]> {
    const answers: Json[] = []
    let cursor: string | null = null
    do {
      const res = await call('/admin/import/stripe', { method: 'POST', body: cursor ? { cursor } : {}, env: stripeEnv, opts: { fetcher: api.fetcher } })
      expect(res.status).toBe(200)
      const body: Json = await json(res)
      answers.push(body)
      cursor = typeof body.nextCursor === 'string' ? body.nextCursor : null
    } while (cursor && answers.length < 10)
    return answers
  }

  it('imports every subscription once, a page at a time, as a start at its start date with its current state', async () => {
    const api = stripeList(PAGES, { sub_2: 'user-2' })
    expect(await importAll(api)).toEqual([
      { imported: 2, skipped: 0, nextCursor: 'sub_2' },
      { imported: 1, skipped: 0, nextCursor: null },
    ])
    const lists = api.calls.filter((c) => c.startsWith('/v1/subscriptions'))
    expect(lists[0]).toContain('status=all')
    expect(lists[0]).toContain('limit=100')
    expect(lists[0]).not.toContain('starting_after')
    expect(lists[1]).toContain('starting_after=sub_2')
    expect(api.calls.filter((c) => c.startsWith('/v1/checkout/sessions')).map((c) => new URL(`https://x${c}`).searchParams.get('subscription'))).toEqual(['sub_2'])

    const { results } = await env.DB.prepare(
      `SELECT s.store_ref AS ref, s.user_id AS user_id, s.status AS status, s.environment AS environment, s.price_micros AS sub_price, s.period_end AS period_end,
              e.type AS type, e.store_type AS store_type, e.occurred_at AS occurred_at, e.price_micros AS price_micros, e.currency AS currency, e.payload_hash AS hash
       FROM events e JOIN subscriptions s ON s.id = e.subscription_id ORDER BY s.store_ref`,
    ).all()
    expect(results).toEqual([
      { ref: 'sub_1', user_id: 'user-1', status: 'active', environment: 'production', sub_price: 9_990_000, period_end: '2027-01-01T00:00:00Z', type: 'started', store_type: 'import', occurred_at: '2026-06-01T00:00:00Z', price_micros: 9_990_000, currency: 'USD', hash: 'import:stripe:sub_1' },
      { ref: 'sub_2', user_id: 'user-2', status: 'active', environment: 'production', sub_price: 9_990_000, period_end: '2027-01-01T00:00:00Z', type: 'started', store_type: 'import', occurred_at: '2026-06-01T00:00:00Z', price_micros: 9_990_000, currency: 'USD', hash: 'import:stripe:sub_2' },
      { ref: 'sub_3', user_id: 'user-3', status: 'trialing', environment: 'sandbox', sub_price: 9_990_000, period_end: '2027-01-01T00:00:00Z', type: 'trial_started', store_type: 'import', occurred_at: '2026-06-01T00:00:00Z', price_micros: 9_990_000, currency: 'USD', hash: 'import:stripe:sub_3' },
    ])
  })

  it('is idempotent: a second run skips every subscription and writes nothing', async () => {
    await importAll(stripeList(PAGES, { sub_2: 'user-2' }))
    const again = stripeList(PAGES, { sub_2: 'user-2' })
    expect(await importAll(again)).toEqual([
      { imported: 0, skipped: 2, nextCursor: 'sub_2' },
      { imported: 0, skipped: 1, nextCursor: null },
    ])
    expect(again.calls.filter((c) => c.startsWith('/v1/checkout/sessions'))).toEqual([])
    expect(await count('SELECT count(*) AS n FROM events')).toBe(3)
    expect(await count('SELECT count(*) AS n FROM subscriptions')).toBe(3)
  })

  it('skips a subscription whose start the webhooks already recorded, so no one is counted twice', async () => {
    await seed({ storeRef: 'sub_1', userId: 'user-1' }, { payloadHash: 'stripe:evt_created' })
    const answers = await importAll(stripeList([[stripeSub('sub_1', { metadata: { user_id: 'user-1' } })]]))
    expect(answers).toEqual([{ imported: 0, skipped: 1, nextCursor: null }])
    expect(await count("SELECT count(*) AS n FROM events WHERE type = 'started'")).toBe(1)
  })

  it('answers 400 while Stripe is not configured and 502 when Stripe fails', async () => {
    const off = await call('/admin/import/stripe', { method: 'POST', body: {} })
    expect(off.status).toBe(400)
    expect(await json(off)).toHaveProperty('error')
    const broken: typeof fetch = async () => Response.json({ error: { type: 'api_error', message: 'boom' } }, { status: 500 })
    const res = await call('/admin/import/stripe', { method: 'POST', body: {}, env: stripeEnv, opts: { fetcher: broken } })
    expect(res.status).toBe(502)
  })
})

// --- POST /admin/import/apple --------------------------------------------------

const BUNDLE = 'com.example.revtile'
const NOW = Date.parse('2026-12-14T00:00:00Z')
const ROOT = derFromB64(TEST_ROOT_DER_B64)

function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const part = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)))

async function sign(payload: unknown): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', derFromB64(TEST_LEAF_PKCS8_B64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const input = `${part({ alg: 'ES256', x5c: [TEST_LEAF_DER_B64, TEST_INTERMEDIATE_DER_B64, TEST_ROOT_DER_B64] })}.${part(payload)}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}

async function subscribed(originalTransactionId: string, environment = 'Production'): Promise<string> {
  const tx = {
    transactionId: originalTransactionId, originalTransactionId, bundleId: BUNDLE, productId: 'pro_annual', type: 'Auto-Renewable Subscription',
    environment, purchaseDate: NOW - DAY, originalPurchaseDate: NOW - DAY, expiresDate: NOW + 364 * DAY, signedDate: NOW,
    price: 59990, currency: 'USD', inAppOwnershipType: 'PURCHASED',
  }
  const renewal = { originalTransactionId, productId: 'pro_annual', autoRenewProductId: 'pro_annual', autoRenewStatus: 1, environment, renewalPrice: 59990, currency: 'USD', signedDate: NOW }
  return sign({
    notificationType: 'SUBSCRIBED', subtype: 'INITIAL_BUY', notificationUUID: crypto.randomUUID(), version: '2.0', signedDate: NOW,
    data: { appAppleId: 1, bundleId: BUNDLE, bundleVersion: '1', environment, signedTransactionInfo: await sign(tx), signedRenewalInfo: await sign(renewal), status: 1 },
  })
}

async function appleApiEnv(): Promise<Env> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  if (!('privateKey' in pair)) throw new Error('expected a key pair')
  const exported = await crypto.subtle.exportKey('pkcs8', pair.privateKey)
  if (!(exported instanceof ArrayBuffer)) throw new Error('expected PKCS8 bytes')
  let bin = ''
  for (const b of new Uint8Array(exported)) bin += String.fromCharCode(b)
  const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(bin).replace(/(.{64})/g, '$1\n')}\n-----END PRIVATE KEY-----\n`
  return { ...adminEnv, APPLE_BUNDLE_ID: BUNDLE, APPLE_KEY_ID: 'KEY123', APPLE_ISSUER_ID: '57246542-96fe-1a63-e053-0824d011072a', APPLE_PRIVATE_KEY: pem }
}

/** The notification history in pages keyed by the pagination token that asks for them ('' = the first). */
function appleHistory(pages: Record<string, { payloads: string[]; next: string | null }>) {
  const calls: { url: string; method: string; body: Json; auth: string | null }[] = []
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const body: unknown = init?.body ? JSON.parse(String(init.body)) : {}
    calls.push({ url: url.href, method: init?.method ?? 'GET', body: typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {}, auth: new Headers(init?.headers).get('Authorization') })
    if (url.pathname !== '/inApps/v1/notifications/history') return new Response('not stubbed', { status: 404 })
    const page = pages[url.searchParams.get('paginationToken') ?? '']
    if (!page) return new Response('no such page', { status: 400 })
    return Response.json({
      notificationHistory: page.payloads.map((signedPayload) => ({ signedPayload, sendAttempts: [{ attemptDate: NOW, sendAttemptResult: 'SUCCESS' }] })),
      hasMore: page.next !== null,
      ...(page.next ? { paginationToken: page.next } : {}),
    })
  }
  return { fetcher, calls }
}

describe('POST /admin/import/apple', () => {
  const opts = (fetcher: typeof fetch): AppOptions => ({ appleTrustAnchorDer: ROOT, now: () => NOW, fetcher })
  const START = '2026-11-14T00:00:00Z'
  const END = '2026-12-14T00:00:00Z'

  it('replays each page of notification history through the notifications path, and a second run skips it all', async () => {
    const e = await appleApiEnv()
    const a = await subscribed('2000000001')
    const b = await subscribed('2000000002')
    const summary = await sign({ notificationType: 'TEST', notificationUUID: crypto.randomUUID(), version: '2.0', signedDate: NOW })
    const pages = { '': { payloads: [a, summary], next: 'tok-2' }, 'tok-2': { payloads: [b], next: null } }

    const run = async () => {
      const api = appleHistory(pages)
      const first = await call('/admin/import/apple', { method: 'POST', body: { startDate: START, endDate: END }, env: e, opts: opts(api.fetcher) })
      expect(first.status).toBe(200)
      const one: Json = await json(first)
      const second = await call('/admin/import/apple', { method: 'POST', body: { startDate: START, endDate: END, paginationToken: one.paginationToken }, env: e, opts: opts(api.fetcher) })
      return { api, answers: [one, await json(second)] }
    }

    const { api, answers } = await run()
    expect(answers).toEqual([
      { replayed: 1, skipped: 1, paginationToken: 'tok-2' },
      { replayed: 1, skipped: 0, paginationToken: null },
    ])
    expect(api.calls[0]).toMatchObject({
      url: 'https://api.storekit.itunes.apple.com/inApps/v1/notifications/history', method: 'POST',
      body: { startDate: Date.parse(START), endDate: Date.parse(END) }, auth: expect.stringMatching(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/),
    })
    expect(api.calls[1]?.url).toBe('https://api.storekit.itunes.apple.com/inApps/v1/notifications/history?paginationToken=tok-2')
    expect(await count("SELECT count(*) AS n FROM subscriptions WHERE store = 'apple' AND status = 'active' AND environment = 'production'")).toBe(2)
    expect(await count("SELECT count(*) AS n FROM events WHERE type = 'started'")).toBe(2)
    expect(await count('SELECT count(*) AS n FROM pipe_seen')).toBe(0)

    const again = await run()
    expect(again.answers).toEqual([
      { replayed: 0, skipped: 2, paginationToken: 'tok-2' },
      { replayed: 0, skipped: 1, paginationToken: null },
    ])
    expect(await count('SELECT count(*) AS n FROM events')).toBe(2)

    // The same signed payload delivered live is the same ledger entry.
    const ctx = createExecutionContext()
    const live = await createApp(opts(api.fetcher)).request('https://revtile.test/apple/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signedPayload: a }) }, e, ctx)
    await waitOnExecutionContext(ctx)
    expect(await json(live)).toEqual({ received: true, duplicate: true })
  })

  it('reads the sandbox history when asked, and takes epoch milliseconds too', async () => {
    const e = await appleApiEnv()
    const api = appleHistory({ '': { payloads: [await subscribed('2000000009', 'Sandbox')], next: null } })
    const res = await call('/admin/import/apple', { method: 'POST', body: { startDate: Date.parse(START), endDate: Date.parse(END), sandbox: true }, env: e, opts: opts(api.fetcher) })
    expect(await json(res)).toEqual({ replayed: 1, skipped: 0, paginationToken: null })
    expect(api.calls[0]?.url).toBe('https://api.storekit-sandbox.itunes.apple.com/inApps/v1/notifications/history')
    expect(await count("SELECT count(*) AS n FROM subscriptions WHERE environment = 'sandbox'")).toBe(1)
  })

  it('refuses a missing or reversed window, a store not configured, and answers 502 when Apple fails', async () => {
    const e = await appleApiEnv()
    const api = appleHistory({})
    for (const body of [{}, { startDate: 'soon', endDate: END }, { startDate: END, endDate: START }]) {
      const res = await call('/admin/import/apple', { method: 'POST', body, env: e, opts: opts(api.fetcher) })
      expect(res.status, JSON.stringify(body)).toBe(400)
    }
    expect(api.calls).toEqual([])
    const off = await call('/admin/import/apple', { method: 'POST', body: { startDate: START, endDate: END }, opts: opts(api.fetcher) })
    expect(off.status).toBe(400)
    const failing = await call('/admin/import/apple', { method: 'POST', body: { startDate: START, endDate: END, paginationToken: 'gone' }, env: e, opts: opts(api.fetcher) })
    expect(failing.status).toBe(502)
  })
})

// --- imports never push ----------------------------------------------------------

describe('imports never push to phones', () => {
  async function pairedPhone(): Promise<void> {
    await env.DB.exec('DELETE FROM devices;')
    const { id } = await createDevice(env.DB, { name: 'phone' }, Date.now())
    await setPush(env.DB, id, { pushToken: 'ExponentPushToken[x]', notifyTypes: ['started', 'trial_started', 'renewed', 'converted', 'refunded'], includeSandbox: true })
  }

  it('a Stripe import records rows and sends nothing to Expo', async () => {
    await pairedPhone()
    const stripeEnv: Env = { ...adminEnv, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' }
    const api = stripeList([[stripeSub('sub_push_1', { metadata: { user_id: 'user-9' } })]])
    const res = await call('/admin/import/stripe', { method: 'POST', body: {}, env: stripeEnv, opts: { fetcher: api.fetcher } })
    expect(res.status).toBe(200)
    expect(((await json(res)) as Json).imported).toBe(1)
    expect(api.calls.some((c) => c.includes('/push/send'))).toBe(false)
  })

  it('an Apple import replays history and sends nothing to Expo', async () => {
    await pairedPhone()
    const e = await appleApiEnv()
    const a = await subscribed('2000000077')
    const api = appleHistory({ '': { payloads: [a], next: null } })
    const res = await call('/admin/import/apple', { method: 'POST', body: { startDate: '2026-11-14T00:00:00Z', endDate: '2026-12-14T00:00:00Z' }, env: e, opts: { appleTrustAnchorDer: ROOT, now: () => NOW, fetcher: api.fetcher } })
    expect(res.status).toBe(200)
    expect(((await json(res)) as Json).replayed).toBe(1)
    expect(api.calls.some((c) => c.url.includes('/push/send'))).toBe(false)
  })
})

describe('admin products', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM products;')
  })
  it('PUT sets an owner name that GET lists, and a bad store or empty name is a 400', async () => {
    await d1Store(env.DB).applyChange(sub({ productId: 'price_1' }), ev({ payloadHash: 'prod-1' }))
    expect((await call('/admin/products/stripe/price_1', { method: 'PUT', body: { name: 'Pro' } })).status).toBe(204)
    const body: Json = await json(await call('/admin/products'))
    expect(body.items).toContainEqual({ store: 'stripe', productId: 'price_1', name: 'Pro', source: 'owner' })
    expect((await call('/admin/products/amazon/x', { method: 'PUT', body: { name: 'Pro' } })).status).toBe(400)
    expect((await call('/admin/products/stripe/price_1', { method: 'PUT', body: { name: '  ' } })).status).toBe(400)
  })
})
