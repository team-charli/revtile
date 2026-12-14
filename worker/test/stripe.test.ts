import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import Stripe from 'stripe'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import { createDevice, listDevices, setPush } from '../src/devices'
import { webhookEndpointStatus } from '../src/stripe/client'
import { minorToMicros } from '../src/stripe/map'

const SECRET = 'whsec_test'
const stripeEnv: Env = { ...env, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: SECRET }
const signer = new Stripe('sk_test_x')

const T0 = Date.parse('2026-12-01T00:00:00Z') / 1000
const T1 = Date.parse('2027-01-01T00:00:00Z') / 1000
const T2 = Date.parse('2027-02-01T00:00:00Z') / 1000
const CREATED = Date.parse('2026-12-01T00:00:05Z') / 1000

type Json = Record<string, unknown>

/** A subscription as Stripe sends it. The billing period sits on the item
 *  (API version 2025-03-31 and later) unless `periodOnTop` asks for the older
 *  shape, where it sits on the subscription. */
function subscription(over: Json = {}, item: Json = {}, periodOnTop = false): Json {
  const period = { current_period_start: T0, current_period_end: T1 }
  return {
    id: 'sub_1', object: 'subscription', status: 'active', livemode: true, customer: 'cus_1', currency: 'usd',
    cancel_at_period_end: false, cancel_at: null, metadata: { user_id: 'user-1' }, trial_end: null,
    ...(periodOnTop ? period : {}),
    items: {
      object: 'list',
      data: [{
        id: 'si_1', object: 'subscription_item', quantity: 1, ...(periodOnTop ? {} : period),
        price: { id: 'price_monthly', object: 'price', currency: 'usd', unit_amount: 5999, recurring: { interval: 'month' } },
        ...item,
      }],
    },
    ...over,
  }
}

function price(unitAmount: number, currency: string): Json {
  return { price: { id: 'price_x', object: 'price', currency, unit_amount: unitAmount, recurring: { interval: 'month' } } }
}

let seq = 0
function event(type: string, object: Json, extra: { previous?: Json; livemode?: boolean; id?: string } = {}): Json {
  seq += 1
  return {
    id: extra.id ?? `evt_${seq}`, object: 'event', api_version: '2025-03-31.basil', created: CREATED,
    livemode: extra.livemode ?? true, type, pending_webhooks: 1, request: { id: null, idempotency_key: null },
    data: { object, ...(extra.previous ? { previous_attributes: extra.previous } : {}) },
  }
}

/** Answers Stripe API reads by path; anything unstubbed is a 404, and every
 *  call is kept so tests can say what was read. */
function stripeApi(routes: Record<string, Json | number> = {}): { fetcher: typeof fetch; calls: string[] } {
  const calls: string[] = []
  const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    calls.push(url.pathname + url.search)
    const body = routes[url.pathname]
    if (typeof body === 'number') return Response.json({ error: { type: 'api_error', message: `stubbed ${body}` } }, { status: body })
    if (!body) return Response.json({ error: { type: 'invalid_request_error', code: 'resource_missing', message: `No such object: ${url.pathname}` } }, { status: 404 })
    return Response.json(body)
  }
  return { fetcher, calls }
}

const noSessions: Json = { object: 'list', data: [], has_more: false, url: '/v1/checkout/sessions' }

async function send(body: Json | string, api = stripeApi({ '/v1/checkout/sessions': noSessions }), opts: { signature?: string | null; env?: Env } = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body)
  const signature = opts.signature === undefined ? await signer.webhooks.generateTestHeaderStringAsync({ payload, secret: SECRET }) : opts.signature
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (signature !== null) headers['stripe-signature'] = signature
  const ctx = createExecutionContext()
  const res = await createApp({ fetcher: api.fetcher }).request('https://revtile.test/stripe/webhook', { method: 'POST', headers, body: payload }, opts.env ?? stripeEnv, ctx)
  await waitOnExecutionContext(ctx)
  return res
}

async function rows() {
  return (await env.DB.prepare('SELECT * FROM subscriptions ORDER BY created_at').all<Json>()).results
}
async function events() {
  return (await env.DB.prepare('SELECT type, store_type, price_micros, currency, occurred_at, payload_hash FROM events ORDER BY received_at, rowid').all<Json>()).results
}

async function paying(userId: string, nowIso: string): Promise<boolean> {
  const ctx = createExecutionContext()
  const res = await createApp({ now: () => Date.parse(nowIso) }).request(
    `https://revtile.test/entitlement/${userId}`,
    { headers: { Authorization: 'Bearer test-entitlement-token' } },
    stripeEnv,
    ctx,
  )
  await waitOnExecutionContext(ctx)
  const body: { paying: boolean } = await res.json()
  return body.paying
}

beforeEach(async () => {
  await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
})

describe('POST /stripe/webhook: verification', () => {
  it('answers 404 while Stripe is not configured', async () => {
    const body = event('customer.subscription.created', subscription())
    expect((await send(body, undefined, { env: { ...stripeEnv, STRIPE_SECRET_KEY: undefined } })).status).toBe(404)
    expect((await send(body, undefined, { env: { ...stripeEnv, STRIPE_WEBHOOK_SECRET: undefined } })).status).toBe(404)
    expect(await rows()).toHaveLength(0)
  })

  it('refuses a forged or unsigned request with 401 and writes nothing', async () => {
    const body = event('customer.subscription.created', subscription())
    const forged = await signer.webhooks.generateTestHeaderStringAsync({ payload: JSON.stringify(body), secret: 'whsec_someone_else' })
    expect((await send(body, undefined, { signature: forged })).status).toBe(401)
    expect((await send(body, undefined, { signature: null })).status).toBe(401)
    expect((await send(body, undefined, { signature: 't=1,v1=deadbeef' })).status).toBe(401)
    expect(await rows()).toHaveLength(0)
    expect(await events()).toHaveLength(0)
  })

  it('answers 200 for an event type RevTile does not record, and writes nothing', async () => {
    const res = await send(event('customer.created', { id: 'cus_1', object: 'customer' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    expect(await rows()).toHaveLength(0)
  })
})

describe('POST /stripe/webhook: pipe heartbeat', () => {
  async function seen() {
    return (await env.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen').all<Json>()).results
  }

  it('marks the Stripe pipe seen on an event type RevTile ignores, and writes no event', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const res = await send(event('customer.created', { id: 'cus_1', object: 'customer' }))
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    const [row] = await seen()
    expect(row).toMatchObject({ store: 'stripe', last_kind: 'customer.created' })
    expect(Number.isNaN(Date.parse(String(row?.last_seen_at)))).toBe(false)
    expect(await events()).toHaveLength(0)
    expect(await rows()).toHaveLength(0)
  })

  it('does not mark the pipe seen for a forged event', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    expect((await send(event('customer.created', { id: 'cus_1', object: 'customer' }), undefined, { signature: 't=1,v1=deadbeef' })).status).toBe(401)
    expect(await seen()).toHaveLength(0)
  })
})

describe('POST /stripe/webhook: subscriptions', () => {
  it('records customer.subscription.created as a started row priced from the item', async () => {
    const res = await send(event('customer.subscription.created', subscription(), { id: 'evt_created' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true, outcome: 'recorded' })
    const [row] = await rows()
    expect(row).toMatchObject({
      store: 'stripe', store_ref: 'sub_1', user_id: 'user-1', product_id: 'price_monthly', status: 'active',
      period_start: '2026-12-01T00:00:00Z', period_end: '2027-01-01T00:00:00Z', auto_renew: 1,
      price_micros: 59_990_000, currency: 'USD', environment: 'production',
    })
    expect(await events()).toEqual([
      { type: 'started', store_type: 'customer.subscription.created', price_micros: 59_990_000, currency: 'USD', occurred_at: '2026-12-01T00:00:05Z', payload_hash: 'stripe:start:sub_1' },
    ])
  })

  it('writes nothing twice when Stripe resends the same event', async () => {
    const created = event('customer.subscription.created', subscription())
    await send(created)
    const again = await send(created)
    expect(again.status).toBe(200)

    const cancel = event('customer.subscription.updated', subscription({ cancel_at_period_end: true }), { previous: { cancel_at_period_end: false } })
    expect(await (await send(cancel)).json()).toEqual({ received: true, outcome: 'recorded' })
    const resent = await send(cancel)
    expect(resent.status).toBe(200)
    expect(await resent.json()).toEqual({ received: true, outcome: 'duplicate' })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'canceled'])
  })

  it('reads the billing period from the subscription in API versions before 2025-03-31', async () => {
    await send(event('customer.subscription.created', subscription({}, {}, true)))
    const [row] = await rows()
    expect(row).toMatchObject({ period_start: '2026-12-01T00:00:00Z', period_end: '2027-01-01T00:00:00Z' })
  })

  it('stores a test-mode event as sandbox and never counts it as paying', async () => {
    await send(event('customer.subscription.created', subscription({ livemode: false }), { livemode: false }))
    const [row] = await rows()
    expect(row).toMatchObject({ environment: 'sandbox', status: 'active' })
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })

  it('keeps a cancel_at_period_end subscription paying until current_period_end', async () => {
    await send(event('customer.subscription.created', subscription()))
    await send(event('customer.subscription.updated', subscription({ cancel_at_period_end: true }), { previous: { cancel_at_period_end: false } }))
    const [row] = await rows()
    expect(row).toMatchObject({ status: 'active', auto_renew: 0, period_end: '2027-01-01T00:00:00Z' })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'canceled'])
    expect(await paying('user-1', '2026-12-31T23:00:00Z')).toBe(true)
    expect(await paying('user-1', '2027-01-01T00:00:01Z')).toBe(false)

    await send(event('customer.subscription.updated', subscription(), { previous: { cancel_at_period_end: true } }))
    expect((await rows())[0]).toMatchObject({ auto_renew: 1 })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'canceled', 'uncanceled'])
  })

  it('keeps a subscription with no user id as unattributed', async () => {
    const api = stripeApi({ '/v1/checkout/sessions': noSessions })
    await send(event('customer.subscription.created', subscription({ metadata: {} })), api)
    const [row] = await rows()
    expect(row).toMatchObject({ store_ref: 'sub_1', user_id: null, status: 'active' })
    // The Checkout Session lookup for the user, then the one-time lookup of the new price's product name.
    expect(api.calls).toEqual(['/v1/checkout/sessions?subscription=sub_1&limit=1', '/v1/prices/price_monthly?expand[0]=product'])
    expect(await events()).toHaveLength(1)
  })

  it('records a trial, then its conversion', async () => {
    await send(event('customer.subscription.created', subscription({ status: 'trialing', trial_end: T1 })))
    expect((await rows())[0]).toMatchObject({ status: 'trialing' })
    await send(event('customer.subscription.updated', subscription({ status: 'active' }, { current_period_start: T1, current_period_end: T2 }), { previous: { status: 'trialing' } }))
    expect((await rows())[0]).toMatchObject({ status: 'active', period_end: '2027-02-01T00:00:00Z' })
    expect((await events()).map((e) => e.type)).toEqual(['trial_started', 'converted'])
  })

  it('records an update that is no lifecycle change as nothing', async () => {
    await send(event('customer.subscription.created', subscription()))
    const res = await send(event('customer.subscription.updated', subscription({ metadata: { user_id: 'user-1', plan: 'x' } }), { previous: { metadata: { user_id: 'user-1' } } }))
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    expect(await events()).toHaveLength(1)
  })

  it('records customer.subscription.deleted as expired', async () => {
    await send(event('customer.subscription.created', subscription()))
    await send(event('customer.subscription.deleted', subscription({ status: 'canceled' })))
    expect((await rows())[0]).toMatchObject({ status: 'expired', auto_renew: 0 })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'expired'])
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })

  it('keeps a deleted subscription expired when a late update snapshot of the same period arrives', async () => {
    await send(event('customer.subscription.created', subscription()))
    await send(event('customer.subscription.deleted', subscription({ status: 'canceled' })))
    const late = await send(event('customer.subscription.updated', subscription({ cancel_at_period_end: true }), { previous: { cancel_at_period_end: false } }))
    expect(await late.json()).toEqual({ received: true, outcome: 'recorded' })
    expect((await rows())[0]).toMatchObject({ status: 'expired', auto_renew: 0, period_end: '2027-01-01T00:00:00Z' })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'expired', 'canceled'])
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })
})

describe('POST /stripe/webhook: Checkout Sessions', () => {
  const session = (over: Json = {}): Json => ({
    id: 'cs_1', object: 'checkout.session', mode: 'subscription', subscription: 'sub_1', customer: 'cus_1',
    client_reference_id: 'user-ref', livemode: true, ...over,
  })

  it('records the start with the client_reference_id when the session arrives first, and the created event after it adds no second start', async () => {
    const api = stripeApi({ '/v1/subscriptions/sub_1': subscription({ metadata: {} }), '/v1/checkout/sessions': noSessions })
    const res = await send(event('checkout.session.completed', session()), api)
    expect(await res.json()).toEqual({ received: true, outcome: 'recorded' })
    expect((await rows())[0]).toMatchObject({ user_id: 'user-ref', status: 'active', price_micros: 59_990_000 })
    expect(api.calls).toContain('/v1/subscriptions/sub_1')

    const created = await send(event('customer.subscription.created', subscription({ metadata: {} })), api)
    expect(await created.json()).toEqual({ received: true, outcome: 'ignored' })
    expect((await events()).map((e) => e.type)).toEqual(['started'])
  })

  it('finds the user from the Checkout Session when the created event arrives first', async () => {
    const api = stripeApi({
      '/v1/checkout/sessions': { object: 'list', data: [session()], has_more: false, url: '/v1/checkout/sessions' },
    })
    await send(event('customer.subscription.created', subscription({ metadata: {} })), api)
    expect((await rows())[0]).toMatchObject({ user_id: 'user-ref' })
    const late = await send(event('checkout.session.completed', session()), api)
    expect(await late.json()).toEqual({ received: true, outcome: 'ignored' })
    expect((await events()).map((e) => e.type)).toEqual(['started'])
  })

  it('prefers metadata.user_id over client_reference_id', async () => {
    const api = stripeApi({ '/v1/subscriptions/sub_1': subscription({ metadata: { user_id: 'meta-user' } }) })
    await send(event('checkout.session.completed', session()), api)
    expect((await rows())[0]).toMatchObject({ user_id: 'meta-user' })
  })

  it('ignores a session that is not a subscription or names no user', async () => {
    expect(await (await send(event('checkout.session.completed', session({ mode: 'payment', subscription: null })))).json()).toEqual({ received: true, outcome: 'ignored' })
    expect(await (await send(event('checkout.session.completed', session({ client_reference_id: null })))).json()).toEqual({ received: true, outcome: 'ignored' })
    expect(await rows()).toHaveLength(0)
  })
})

describe('POST /stripe/webhook: invoices and charges', () => {
  const invoice = (over: Json = {}): Json => ({
    id: 'in_1', object: 'invoice', billing_reason: 'subscription_cycle', amount_paid: 5999, currency: 'usd', livemode: true,
    subscription: null, parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1' } }, ...over,
  })

  it('records invoice.paid for a cycle as renewed at amount_paid, moving the period forward', async () => {
    await send(event('customer.subscription.created', subscription()))
    const renewed = subscription({}, { current_period_start: T1, current_period_end: T2 })
    const api = stripeApi({ '/v1/subscriptions/sub_1': renewed })
    const res = await send(event('invoice.paid', invoice({ amount_paid: 4999 })), api)
    expect(res.status).toBe(200)
    expect((await rows())[0]).toMatchObject({ status: 'active', period_end: '2027-02-01T00:00:00Z', price_micros: 59_990_000 })
    const evs = await events()
    expect(evs.map((e) => e.type)).toEqual(['started', 'renewed'])
    expect(evs[1]).toMatchObject({ store_type: 'invoice.paid', price_micros: 49_990_000, currency: 'USD' })
  })

  it('records a trial ending in payment as one conversion, whichever message arrives first', async () => {
    for (const order of ['update-first', 'invoice-first'] as const) {
      await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
      await send(event('customer.subscription.created', subscription({ status: 'trialing', trial_end: T1 })))
      const converted = subscription({ status: 'active', trial_end: T1 }, { current_period_start: T1, current_period_end: T2 })
      const api = stripeApi({ '/v1/subscriptions/sub_1': converted })
      const update = () => send(event('customer.subscription.updated', converted, { previous: { status: 'trialing' } }))
      const paid = () => send(event('invoice.paid', invoice({ period_start: T1 })), api)
      if (order === 'update-first') { await update(); await paid() } else { await paid(); await update() }
      expect((await events()).map((e) => e.type)).toEqual(['trial_started', 'converted'])
    }
  })

  it('reads the subscription off an invoice in API versions before 2025-03-31', async () => {
    const api = stripeApi({ '/v1/subscriptions/sub_1': subscription(), '/v1/checkout/sessions': noSessions })
    await send(event('invoice.paid', invoice({ subscription: 'sub_1', parent: undefined })), api)
    expect((await events()).map((e) => e.type)).toEqual(['renewed'])
  })

  it('ignores invoice.paid that is not a renewal, without reading Stripe', async () => {
    const api = stripeApi()
    const res = await send(event('invoice.paid', invoice({ billing_reason: 'subscription_create' })), api)
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    expect(api.calls).toEqual([])
  })

  it('records invoice.payment_failed as a billing issue, past due', async () => {
    await send(event('customer.subscription.created', subscription()))
    const api = stripeApi({ '/v1/subscriptions/sub_1': subscription({ status: 'past_due' }) })
    await send(event('invoice.payment_failed', invoice({ amount_paid: 0 })), api)
    expect((await rows())[0]).toMatchObject({ status: 'past_due' })
    expect((await events()).map((e) => e.type)).toEqual(['started', 'billing_issue'])
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })

  it('answers 500 when Stripe fails or cannot be reached, so Stripe retries', async () => {
    const res = await send(event('invoice.payment_failed', invoice()), stripeApi({ '/v1/subscriptions/sub_1': 500 }))
    expect(res.status).toBe(500)
    const offline: typeof fetch = async () => { throw new TypeError('network down') }
    expect((await send(event('invoice.payment_failed', invoice()), { fetcher: offline, calls: [] })).status).toBe(500)
    expect(await rows()).toHaveLength(0)
  })

  it('answers 200 ignored when the subscription no longer exists at Stripe, so Stripe stops retrying', async () => {
    const api = stripeApi()
    const res = await send(event('invoice.payment_failed', invoice()), api)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    expect(api.calls).toContain('/v1/subscriptions/sub_1')
    expect(await rows()).toHaveLength(0)
    expect(await events()).toHaveLength(0)
  })

  const charge = (over: Json = {}): Json => ({
    id: 'ch_1', object: 'charge', amount: 5999, amount_refunded: 5999, refunded: true, currency: 'usd', livemode: true, invoice: 'in_1', ...over,
  })

  it('records a full refund of the latest invoice\'s charge as refunded, ending access', async () => {
    await send(event('customer.subscription.created', subscription({ latest_invoice: 'in_1' })))
    const api = stripeApi({ '/v1/invoices/in_1': invoice(), '/v1/subscriptions/sub_1': subscription({ latest_invoice: 'in_1' }) })
    await send(event('charge.refunded', charge(), { previous: { amount_refunded: 0, refunded: false } }), api)
    expect((await rows())[0]).toMatchObject({ status: 'refunded' })
    const evs = await events()
    expect(evs.map((e) => e.type)).toEqual(['started', 'refunded'])
    expect(evs[1]).toMatchObject({ price_micros: 59_990_000, currency: 'USD' })
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })

  it('keeps paying when a full refund is of an older invoice\'s charge and the current period is paid', async () => {
    await send(event('customer.subscription.created', subscription({ latest_invoice: 'in_2' })))
    const api = stripeApi({ '/v1/invoices/in_1': invoice(), '/v1/subscriptions/sub_1': subscription({ latest_invoice: 'in_2' }) })
    const res = await send(event('charge.refunded', charge(), { previous: { amount_refunded: 0, refunded: false } }), api)
    expect(await res.json()).toEqual({ received: true, outcome: 'recorded' })
    expect((await rows())[0]).toMatchObject({ status: 'active', auto_renew: 1 })
    const evs = await events()
    expect(evs.map((e) => e.type)).toEqual(['started', 'refunded'])
    expect(evs[1]).toMatchObject({ price_micros: 59_990_000, currency: 'USD' })
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(true)
  })

  it('records a full refund of an older invoice\'s charge as refunded when the subscription is canceled', async () => {
    await send(event('customer.subscription.created', subscription({ latest_invoice: 'in_2' })))
    const api = stripeApi({ '/v1/invoices/in_1': invoice(), '/v1/subscriptions/sub_1': subscription({ status: 'canceled', latest_invoice: 'in_2' }) })
    await send(event('charge.refunded', charge(), { previous: { amount_refunded: 0, refunded: false } }), api)
    expect((await rows())[0]).toMatchObject({ status: 'refunded', auto_renew: 0 })
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(false)
  })

  it('records a partial refund as money back on a subscription that keeps running', async () => {
    await send(event('customer.subscription.created', subscription()))
    const api = stripeApi({ '/v1/invoices/in_1': invoice(), '/v1/subscriptions/sub_1': subscription() })
    await send(event('charge.refunded', charge({ amount_refunded: 3000, refunded: false }), { previous: { amount_refunded: 1000 } }), api)
    expect((await rows())[0]).toMatchObject({ status: 'active' })
    expect((await events())[1]).toMatchObject({ type: 'refunded', price_micros: 20_000_000 })
    expect(await paying('user-1', '2026-12-10T00:00:00Z')).toBe(true)
  })

  it('reads a charge without its invoice (API 2025-03-31 and later) back from Stripe', async () => {
    const withoutInvoice = charge()
    delete withoutInvoice['invoice']
    const api = stripeApi({ '/v1/charges/ch_1': charge(), '/v1/invoices/in_1': invoice(), '/v1/subscriptions/sub_1': subscription(), '/v1/checkout/sessions': noSessions })
    await send(event('charge.refunded', withoutInvoice), api)
    expect(api.calls.slice(0, 3)).toEqual(['/v1/charges/ch_1', '/v1/invoices/in_1', '/v1/subscriptions/sub_1'])
    expect((await events()).map((e) => e.type)).toEqual(['refunded'])
  })

  it('ignores a refund of a charge that belongs to no invoice', async () => {
    const res = await send(event('charge.refunded', charge({ invoice: null })), stripeApi())
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' })
    expect(await rows()).toHaveLength(0)
  })
})

describe('prices', () => {
  it('turns minor units into micros, zero- and three-decimal currencies included', () => {
    expect(minorToMicros(5999, 'usd')).toBe(59_990_000)
    expect(minorToMicros(980, 'JPY')).toBe(980_000_000)
    expect(minorToMicros(9900, 'krw')).toBe(9_900_000_000)
    expect(minorToMicros(5124, 'KWD')).toBe(5_124_000)
    expect(minorToMicros(500, 'ISK')).toBe(5_000_000)
  })

  it('stores a yen subscription at its whole-yen price', async () => {
    await send(event('customer.subscription.created', subscription({ currency: 'jpy' }, price(980, 'jpy'))))
    expect((await rows())[0]).toMatchObject({ price_micros: 980_000_000, currency: 'JPY' })
  })
})

describe('webhookEndpointStatus', () => {
  const list = (endpoints: Json[]): Json => ({ object: 'list', data: endpoints, has_more: false, url: '/v1/webhook_endpoints' })
  const endpoint = (url: string, status: string): Json => ({ id: `we_${url.length}${status}`, object: 'webhook_endpoint', url, status, enabled_events: ['*'] })

  it('is ok when an enabled endpoint points at this Worker', async () => {
    const api = stripeApi({ '/v1/webhook_endpoints': list([endpoint('https://other.test/hook', 'enabled'), endpoint('https://rt.test/stripe/webhook', 'enabled')]) })
    expect(await webhookEndpointStatus(stripeEnv, 'https://rt.test/', api.fetcher)).toBe('ok')
  })
  it('is disabled when the endpoint is disabled, or Stripe is not configured', async () => {
    const api = stripeApi({ '/v1/webhook_endpoints': list([endpoint('https://rt.test/stripe/webhook', 'disabled')]) })
    expect(await webhookEndpointStatus(stripeEnv, 'https://rt.test', api.fetcher)).toBe('disabled')
    expect(await webhookEndpointStatus({ ...stripeEnv, STRIPE_SECRET_KEY: undefined }, 'https://rt.test', api.fetcher)).toBe('disabled')
  })
  it('is missing when no endpoint points at this Worker', async () => {
    const api = stripeApi({ '/v1/webhook_endpoints': list([endpoint('https://other.test/stripe/webhook', 'enabled')]) })
    expect(await webhookEndpointStatus(stripeEnv, 'https://rt.test', api.fetcher)).toBe('missing')
  })
  it('is error when Stripe cannot be read', async () => {
    expect(await webhookEndpointStatus(stripeEnv, 'https://rt.test', stripeApi().fetcher)).toBe('error')
  })
})

describe('POST /stripe/webhook: phones', () => {
  it('answers 200 and records the change when Expo answers 503, with the error on the device', async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM devices;')
    const { id } = await createDevice(env.DB, { name: 'phone' }, Date.now())
    await setPush(env.DB, id, { pushToken: 'ExponentPushToken[s]', notifyTypes: ['started'], includeSandbox: false })
    const api = stripeApi({ '/v1/checkout/sessions': noSessions, '/--/api/v2/push/send': 503 })
    const res = await send(event('customer.subscription.created', subscription({ metadata: { user_id: 'user-p' } })), api)
    expect(res.status).toBe(200)
    expect(await rows()).toHaveLength(1)
    expect(api.calls).toContain('/--/api/v2/push/send')
    const [d] = await listDevices(env.DB)
    expect(d?.lastPushError).toContain('503')
  })
})
