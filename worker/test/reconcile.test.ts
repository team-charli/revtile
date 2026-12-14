import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_RENEWAL_LAG_HOURS } from '../src/entitlement'
import type { Env } from '../src/env'
import { ALLOWANCE_HOURS, reconcile } from '../src/reconcile'
import { createDevice, setPush } from '../src/devices'
import { d1Store } from '../src/store'
import type { SubscriptionInput } from '../src/types'

const NOW = Date.parse('2026-12-14T12:00:00Z')
const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
const stripeEnv: Env = { ...env, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', REVTILE_URL: 'https://revtile.test' }

function row(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_1', userId: 'user-1', productId: 'price_monthly', status: 'active',
    periodStart: iso(NOW - 31 * 86_400_000), periodEnd: iso(NOW - 30 * 3_600_000), graceUntil: null, autoRenew: true,
    priceMicros: 59_990_000, currency: 'USD', environment: 'production', ...over,
  }
}

function stripeLive(periodEnd: number, status = 'active') {
  return {
    id: 'sub_1', object: 'subscription', status, livemode: true, currency: 'usd', cancel_at_period_end: false, cancel_at: null,
    metadata: { user_id: 'user-1' }, trial_end: null,
    items: { object: 'list', data: [{ id: 'si_1', object: 'subscription_item', quantity: 1, current_period_start: (periodEnd - 30 * 86_400_000) / 1000, current_period_end: periodEnd / 1000, price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 5999 } }] },
  }
}

function api(routes: Record<string, unknown>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const body = routes[url.pathname]
    return body === undefined ? Response.json({ error: { message: `no stub for ${url.pathname}` } }, { status: 404 }) : Response.json(body)
  }) as typeof fetch
}

const endpoints = { object: 'list', data: [{ id: 'we_1', object: 'webhook_endpoint', url: 'https://revtile.test/stripe/webhook', status: 'enabled' }], has_more: false }

describe('reconcile', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
  })

  it('re-reads a Stripe row a day past its period and records the renewal the webhook missed', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(row(), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 31 * 86_400_000), priceMicros: 59_990_000, currency: 'USD', payloadHash: 'p0' })
    const nextEnd = NOW + 29 * 86_400_000
    const result = await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/subscriptions/sub_1': stripeLive(nextEnd), '/v1/webhook_endpoints': endpoints }) })
    expect(result).toMatchObject({ checked: 1, changed: 1, failed: 0 })
    expect(result.pipes).toEqual({ apple: 'disabled', google_play: 'disabled', stripe: 'ok' })
    const s = await store.bySubscriptionRef('stripe', 'sub_1')
    expect(s?.periodEnd).toBe(iso(nextEnd))
    const { results } = await env.DB.prepare('SELECT type, store_type FROM events ORDER BY occurred_at').all<{ type: string; store_type: string }>()
    expect(results).toEqual([{ type: 'started', store_type: 't' }, { type: 'renewed', store_type: 'reconcile' }])
    const again = await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/subscriptions/sub_1': stripeLive(nextEnd), '/v1/webhook_endpoints': endpoints }) })
    expect(again.checked).toBe(0)
  })

  it('records an expiry when the store says the subscription ended', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(row(), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 31 * 86_400_000), priceMicros: 1, currency: 'USD', payloadHash: 'p0' })
    await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/subscriptions/sub_1': stripeLive(NOW - 30 * 3_600_000, 'canceled'), '/v1/webhook_endpoints': endpoints }) })
    expect((await store.bySubscriptionRef('stripe', 'sub_1'))?.status).toBe('expired')
  })

  it('leaves a row inside its allowance alone', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(row({ periodEnd: iso(NOW - 3 * 3_600_000) }), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 86_400_000), priceMicros: 1, currency: 'USD', payloadHash: 'p0' })
    const result = await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/webhook_endpoints': endpoints }) })
    expect(result.checked).toBe(0)
  })

  it('re-reads a Stripe row seven hours past its period, inside the renewal lag', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(row({ periodEnd: iso(NOW - 7 * 3_600_000) }), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 86_400_000), priceMicros: 1, currency: 'USD', payloadHash: 'p0' })
    const result = await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/subscriptions/sub_1': stripeLive(NOW - 7 * 3_600_000, 'canceled'), '/v1/webhook_endpoints': endpoints }) })
    expect(result).toMatchObject({ checked: 1, changed: 1 })
  })

  it('allows each store less than the renewal lag, so a run every six hours catches a dropped renewal before access ends', () => {
    expect(ALLOWANCE_HOURS).toEqual({ apple: 12, google_play: 12, stripe: 6 })
    for (const hours of Object.values(ALLOWANCE_HOURS)) expect(hours + 6).toBeLessThanOrEqual(DEFAULT_RENEWAL_LAG_HOURS)
  })

  it('counts a store it cannot read as failed and carries on', async () => {
    const store = d1Store(env.DB)
    await store.applyChange(row(), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 31 * 86_400_000), priceMicros: 1, currency: 'USD', payloadHash: 'p0' })
    const result = await reconcile(stripeEnv, store, { now: () => NOW, fetcher: api({ '/v1/webhook_endpoints': { object: 'list', data: [], has_more: false } }) })
    expect(result).toMatchObject({ checked: 1, changed: 0, failed: 1 })
    expect(result.pipes.stripe).toBe('missing')
  })

  it('reports a missing Pub/Sub subscription', async () => {
    const keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])
    const pkcs8 = new Uint8Array((await crypto.subtle.exportKey('pkcs8', (keys as CryptoKeyPair).privateKey)) as ArrayBuffer)
    const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...pkcs8))}\n-----END PRIVATE KEY-----\n`
    const sa = JSON.stringify({ client_email: 'sa@p.iam.gserviceaccount.com', private_key: pem, project_id: 'p', token_uri: 'https://oauth2.googleapis.com/token' })
    const googleEnv: Env = { ...env, GOOGLE_PLAY_PACKAGE_NAME: 'com.example', GOOGLE_SERVICE_ACCOUNT_JSON: sa, GOOGLE_PUBSUB_SUBSCRIPTION: 'projects/p/subscriptions/revtile-rtdn-push' }
    const fetcher = (async (input: RequestInfo | URL) => {
      const url = String(input instanceof Request ? input.url : input)
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok', expires_in: 3600 })
      return Response.json({ error: { code: 404 } }, { status: 404 })
    }) as typeof fetch
    const result = await reconcile(googleEnv, d1Store(env.DB), { now: () => NOW, fetcher })
    expect(result.pipes.google_play).toBe('missing')
  })
})

describe('reconcile pushes', () => {
  it('a renewal the reconcile records is a real sale and reaches paired phones', async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM devices;')
    const { id } = await createDevice(env.DB, { name: 'phone' }, NOW)
    await setPush(env.DB, id, { pushToken: 'ExponentPushToken[r]', notifyTypes: ['renewed'], includeSandbox: false })
    const store = d1Store(env.DB)
    await store.applyChange(row(), { store: 'stripe', storeRef: 'sub_1', type: 'started', storeType: 't', occurredAt: iso(NOW - 31 * 86_400_000), priceMicros: 59_990_000, currency: 'USD', payloadHash: 'p0' })
    const pushed: unknown[] = []
    const stripe = api({ '/v1/subscriptions/sub_1': stripeLive(NOW + 29 * 86_400_000), '/v1/webhook_endpoints': endpoints })
    const fetcher: typeof fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url.includes('/push/send')) {
        pushed.push(JSON.parse(String(init?.body)))
        return Response.json({ data: [{ status: 'ok', id: 't' }] })
      }
      return stripe(input, init)
    }
    const waits: Promise<unknown>[] = []
    await reconcile(stripeEnv, store, { now: () => NOW, fetcher, ctx: { waitUntil: (p) => { waits.push(p) } } })
    await Promise.all(waits)
    expect(pushed).toEqual([[expect.objectContaining({ to: 'ExponentPushToken[r]', title: 'Renewal 🦖' })]])
  })
})
