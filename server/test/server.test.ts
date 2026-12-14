import { afterEach, beforeAll, describe, expect, it, mock } from 'bun:test'
import { Database } from 'bun:sqlite'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Hono } from 'hono'
import Stripe from 'stripe'
import type { RunningServer, Schedule, startServer as StartServer } from '../src/main'

// server/src/dashboard.ts is written alongside this file by another task. Until
// it lands, a stand-in keeps main.ts importable; once it exists the real one is
// used and only its mount is checked here.
const REAL_DASHBOARD = existsSync(new URL('../src/dashboard.ts', import.meta.url))
if (!REAL_DASHBOARD) {
  mock.module('../src/dashboard', () => ({
    dashboardRoutes: () => new Hono().get('/dashboard/', (c) => c.text('unauthorized', 401)),
  }))
}

let startServer: typeof StartServer
beforeAll(async () => {
  ;({ startServer } = await import('../src/main'))
})

const SECRET = 'whsec_test_secret'
const TOKEN = 'entitlement-test-token'

/** Records what the server schedules, so a test fires it instead of waiting. */
function fakeSchedule() {
  const once: { ms: number; fn: () => void }[] = []
  const every: { ms: number; fn: () => void }[] = []
  let cancelled = 0
  const schedule: Schedule = {
    after(ms, fn) {
      once.push({ ms, fn })
      return () => void cancelled++
    },
    every(ms, fn) {
      every.push({ ms, fn })
      return () => void cancelled++
    },
  }
  return { schedule, once, every, cancelled: () => cancelled }
}

/** Any outbound call is a test failure: these cases need no network. */
const noNetwork: typeof fetch = Object.assign(
  async (input: RequestInfo | URL): Promise<Response> => {
    throw new Error(`unexpected outbound fetch: ${input instanceof Request ? input.url : String(input)}`)
  },
  { preconnect: fetch.preconnect },
)

let running: RunningServer | null = null
let dir: string | null = null
afterEach(async () => {
  await running?.stop()
  running = null
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = null
})

async function boot(env: Record<string, string> = {}, schedule = fakeSchedule().schedule): Promise<RunningServer> {
  dir = mkdtempSync(join(tmpdir(), 'revtile-server-'))
  running = await startServer({
    env: { ENTITLEMENT_TOKEN: TOKEN, DASHBOARD_PASSWORD: 'pw', REVTILE_DB: join(dir, 'nested', 'revtile.sqlite'), ...env },
    port: 0,
    appOptions: { fetcher: noNetwork },
    reconcileDeps: { fetcher: noNetwork },
    schedule,
    log: () => {},
  })
  return running
}

describe('the Bun server', () => {
  it('answers /health with 200 and creates the database file, directory included', async () => {
    const s = await boot()
    const res = await fetch(`${s.url}/health`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, name: 'revtile' })
    expect(existsSync(s.dbPath)).toBe(true)
  })

  it('refuses /entitlement without the bearer token, and answers with it', async () => {
    const s = await boot()
    expect((await fetch(`${s.url}/entitlement/user-1`)).status).toBe(401)
    expect((await fetch(`${s.url}/entitlement/user-1`, { headers: { Authorization: 'Bearer wrong' } })).status).toBe(401)
    const res = await fetch(`${s.url}/entitlement/user-1`, { headers: { Authorization: `Bearer ${TOKEN}` } })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ paying: false, access: false, store: null, productId: null, until: null, environment: null })
  })

  it('refuses /entitlement when no ENTITLEMENT_TOKEN is set, whatever is sent', async () => {
    const s = await boot({ ENTITLEMENT_TOKEN: '' })
    expect((await fetch(`${s.url}/entitlement/user-1`, { headers: { Authorization: 'Bearer ' } })).status).toBe(401)
  })

  it('a signed Stripe event POSTed to the server lands as a row and an event in the SQLite file, and the entitlement sees it', async () => {
    const s = await boot({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: SECRET })
    const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86_400
    const subscription = {
      id: 'sub_bun_1', object: 'subscription', status: 'active', livemode: true, customer: 'cus_1', currency: 'usd',
      cancel_at_period_end: false, cancel_at: null, metadata: { user_id: 'user-bun' }, trial_end: null,
      items: { object: 'list', data: [{ id: 'si_1', object: 'subscription_item', quantity: 1, current_period_start: periodEnd - 30 * 86_400, current_period_end: periodEnd, price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 5999, recurring: { interval: 'month' } } }] },
    }
    const payload = JSON.stringify({
      id: 'evt_bun_1', object: 'event', api_version: '2025-03-31.basil', created: periodEnd - 30 * 86_400, livemode: true,
      type: 'customer.subscription.created', pending_webhooks: 1, request: { id: null, idempotency_key: null }, data: { object: subscription },
    })
    const signature = await new Stripe('sk_test_x').webhooks.generateTestHeaderStringAsync({ payload, secret: SECRET })

    const unsigned = await fetch(`${s.url}/stripe/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'stripe-signature': 'bad' }, body: payload })
    expect(unsigned.status).toBe(401)

    const res = await fetch(`${s.url}/stripe/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'stripe-signature': signature }, body: payload })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true, outcome: 'recorded' })
    await s.settled()

    const file = new Database(s.dbPath, { readonly: true })
    try {
      const row = file.query<{ user_id: string; status: string; price_micros: number; auto_renew: number }, []>("SELECT user_id, status, price_micros, auto_renew FROM subscriptions WHERE store_ref = 'sub_bun_1'").get()
      expect(row).toEqual({ user_id: 'user-bun', status: 'active', price_micros: 59_990_000, auto_renew: 1 })
      const events = file.query<{ type: string; store_type: string }, []>('SELECT type, store_type FROM events').all()
      expect(events).toEqual([{ type: 'started', store_type: 'customer.subscription.created' }])
      expect(file.query<{ store: string }, []>('SELECT store FROM pipe_seen').all()).toEqual([{ store: 'stripe' }])
    } finally {
      file.close()
    }

    const ent = await fetch(`${s.url}/entitlement/user-bun`, { headers: { Authorization: `Bearer ${TOKEN}` } })
    expect(await ent.json()).toMatchObject({ paying: true, store: 'stripe', productId: 'price_monthly' })
  })

  it('a Stripe webhook on the Bun server pushes to a paired device', async () => {
    const pushed: unknown[] = []
    const fetcher: typeof fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = input instanceof Request ? input.url : String(input)
        if (url === 'https://exp.host/--/api/v2/push/send') {
          pushed.push(JSON.parse(String(init?.body)))
          return Response.json({ data: [{ status: 'ok', id: 't' }] })
        }
        if (url.startsWith('https://api.stripe.com/v1/prices/price_monthly')) {
          return Response.json({ id: 'price_monthly', object: 'price', product: { id: 'prod_1', object: 'product', name: 'Starter' } })
        }
        if (url.startsWith('https://api.stripe.com/v1/checkout/sessions')) return Response.json({ object: 'list', data: [], has_more: false, url: '/v1/checkout/sessions' })
        throw new Error(`unexpected outbound fetch: ${url}`)
      },
      { preconnect: fetch.preconnect },
    )
    dir = mkdtempSync(join(tmpdir(), 'revtile-server-'))
    const s = await startServer({
      env: { ENTITLEMENT_TOKEN: TOKEN, DASHBOARD_PASSWORD: 'pw', REVTILE_DB: join(dir, 'revtile.sqlite'), ADMIN_TOKEN: 'admin-bun', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: SECRET },
      port: 0,
      appOptions: { fetcher },
      reconcileDeps: { fetcher: noNetwork },
      schedule: fakeSchedule().schedule,
      log: () => {},
    })
    running = s

    const paired = await fetch(`${s.url}/admin/devices`, { method: 'POST', headers: { Authorization: 'Bearer admin-bun', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'bun phone' }) })
    expect(paired.status).toBe(201)
    const { token } = (await paired.json()) as { token: string }
    const reg = await fetch(`${s.url}/device/push`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ pushToken: 'ExponentPushToken[bun]', notifyTypes: ['started'], includeSandbox: false }) })
    expect(reg.status).toBe(204)

    const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86_400
    const subscription = {
      id: 'sub_bun_push', object: 'subscription', status: 'active', livemode: true, customer: 'cus_1', currency: 'usd',
      cancel_at_period_end: false, cancel_at: null, metadata: { user_id: 'user-bun' }, trial_end: null,
      items: { object: 'list', data: [{ id: 'si_1', object: 'subscription_item', quantity: 1, current_period_start: periodEnd - 30 * 86_400, current_period_end: periodEnd, price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 5999, recurring: { interval: 'month' } } }] },
    }
    const payload = JSON.stringify({
      id: 'evt_bun_push', object: 'event', api_version: '2025-03-31.basil', created: periodEnd - 30 * 86_400, livemode: true,
      type: 'customer.subscription.created', pending_webhooks: 1, request: { id: null, idempotency_key: null }, data: { object: subscription },
    })
    const signature = await new Stripe('sk_test_x').webhooks.generateTestHeaderStringAsync({ payload, secret: SECRET })
    const res = await fetch(`${s.url}/stripe/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'stripe-signature': signature }, body: payload })
    expect(res.status).toBe(200)
    await s.settled()
    expect(pushed).toEqual([[{ to: 'ExponentPushToken[bun]', title: 'New subscriber 🦖', body: 'Someone just started Starter (Stripe) for $59.99.', sound: 'default' }]])
  })

  it('rate limits /device/* by the real client address: a spoofed address header changes nothing', async () => {
    const s = await boot()
    const statuses: number[] = []
    for (let i = 0; i < 61; i++) {
      const res = await fetch(`${s.url}/device/status`, { headers: { Authorization: 'Bearer nope', 'x-revtile-client-address': `10.0.0.${i}` } })
      statuses.push(res.status)
    }
    expect(statuses.slice(0, 60).every((x) => x === 401)).toBe(true)
    expect(statuses[60]).toBe(429)
  })

  it('mounts the dashboard routes at /dashboard/', async () => {
    const s = await boot()
    expect((await fetch(`${s.url}/dashboard/`)).status).toBe(401)
  })
})

describe('the reconcile timer', () => {
  it('schedules one reconcile 60 s after start and one every 6 hours, and each fires the reconcile', async () => {
    const fake = fakeSchedule()
    const s = await boot({}, fake.schedule)
    expect(fake.once.map((t) => t.ms)).toEqual([60_000])
    expect(fake.every.map((t) => t.ms)).toEqual([6 * 3_600_000])
    expect(s.reconcileRuns()).toBe(0)

    fake.once[0]?.fn()
    await s.settled()
    expect(s.reconcileRuns()).toBe(1)
    expect(s.lastReconcile()).toEqual({ checked: 0, changed: 0, failed: 0, pipes: { apple: 'disabled', google_play: 'disabled', stripe: 'disabled' } })

    fake.every[0]?.fn()
    await s.settled()
    expect(s.reconcileRuns()).toBe(2)
  })

  it('re-reads a stale Stripe row through the SQLite file when the timer fires', async () => {
    const fake = fakeSchedule()
    const now = Date.now()
    const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
    dir = mkdtempSync(join(tmpdir(), 'revtile-server-'))
    const nextEnd = now + 29 * 86_400_000
    const stripeApi: typeof fetch = Object.assign(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = new URL(input instanceof Request ? input.url : String(input))
        if (url.pathname === '/v1/subscriptions/sub_old') {
          return Response.json({
            id: 'sub_old', object: 'subscription', status: 'active', livemode: true, currency: 'usd', cancel_at_period_end: false, cancel_at: null,
            metadata: { user_id: 'user-1' }, trial_end: null,
            items: { object: 'list', data: [{ id: 'si_1', object: 'subscription_item', quantity: 1, current_period_start: (nextEnd - 30 * 86_400_000) / 1000, current_period_end: nextEnd / 1000, price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 5999 } }] },
          })
        }
        if (url.pathname === '/v1/webhook_endpoints') return Response.json({ object: 'list', data: [], has_more: false })
        return Response.json({ error: { message: `no stub for ${url.pathname}` } }, { status: 404 })
      },
      { preconnect: fetch.preconnect },
    )
    running = await startServer({
      env: { ENTITLEMENT_TOKEN: TOKEN, REVTILE_DB: join(dir, 'revtile.sqlite'), STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: SECRET, REVTILE_URL: 'https://revtile.example' },
      port: 0,
      appOptions: { fetcher: noNetwork },
      reconcileDeps: { fetcher: stripeApi, now: () => now },
      schedule: fake.schedule,
      log: () => {},
    })
    const { d1Store } = await import('../../worker/src/store')
    const { asD1Database } = await import('../src/env')
    const { d1FromSqlite } = await import('../src/d1-sqlite')
    await d1Store(asD1Database(d1FromSqlite(running.db))).applyChange(
      { store: 'stripe', storeRef: 'sub_old', userId: 'user-1', productId: 'price_monthly', status: 'active', periodStart: iso(now - 31 * 86_400_000), periodEnd: iso(now - 30 * 3_600_000), graceUntil: null, autoRenew: true, priceMicros: 59_990_000, currency: 'USD', environment: 'production' },
      { store: 'stripe', storeRef: 'sub_old', type: 'started', storeType: 't', occurredAt: iso(now - 31 * 86_400_000), priceMicros: 59_990_000, currency: 'USD', payloadHash: 'p0' },
    )
    fake.once[0]?.fn()
    await running.settled()
    expect(running.lastReconcile()).toMatchObject({ checked: 1, changed: 1, failed: 0, pipes: { stripe: 'missing' } })
    const types = running.db.query<{ type: string }, []>('SELECT type FROM events ORDER BY occurred_at').all().map((r) => r.type)
    expect(types).toEqual(['started', 'renewed'])
  })

  it('stop() cancels both timers and closes the server', async () => {
    const fake = fakeSchedule()
    const s = await boot({}, fake.schedule)
    const url = s.url
    await s.stop()
    running = null
    expect(fake.cancelled()).toBe(2)
    await expect(fetch(`${url}/health`)).rejects.toThrow()
  })
})
