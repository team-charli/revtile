/** One real sale, one ledger row: the keys that make a store's second word on the same thing a duplicate. */
import { env } from 'cloudflare:workers'
import type Stripe from 'stripe'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { PLAY_NOTIFICATION, playChange } from '../src/google/map'
import type { SubscriptionPurchaseV2 } from '../src/google/play-api'
import { reconcile } from '../src/reconcile'
import { d1Store } from '../src/store'
import { stripeChange } from '../src/stripe/map'
import { isoUtc } from '../src/types'

const T0 = Date.parse('2026-12-01T00:00:00Z') / 1000
const T1 = Date.parse('2027-01-01T00:00:00Z') / 1000
const T2 = Date.parse('2027-02-01T00:00:00Z') / 1000
type Json = Record<string, unknown>

function sub(periodStart = T0, periodEnd = T1, over: Json = {}): Stripe.Subscription {
  return {
    id: 'sub_k', object: 'subscription', status: 'active', livemode: true, customer: 'cus_1', currency: 'usd',
    cancel_at_period_end: false, cancel_at: null, metadata: { user_id: 'u' }, trial_end: null,
    items: { object: 'list', data: [{ id: 'si', object: 'subscription_item', quantity: 1, current_period_start: periodStart, current_period_end: periodEnd, price: { id: 'price_m', object: 'price', currency: 'usd', unit_amount: 999, recurring: { interval: 'month' } } }] },
    ...over,
  } as unknown as Stripe.Subscription
}
function ev(type: string, object: Json, id: string): Stripe.Event {
  return { id, object: 'event', api_version: '2025-03-31.basil', created: T0, livemode: true, type, pending_webhooks: 1, request: { id: null, idempotency_key: null }, data: { object } } as unknown as Stripe.Event
}

describe('natural keys', () => {
  it('Stripe: the subscription created event and the Checkout Session record the start under one key', () => {
    const s = sub()
    const a = stripeChange(ev('customer.subscription.created', s as unknown as Json, 'evt_a'), s)
    const b = stripeChange(ev('checkout.session.completed', { object: 'checkout.session', mode: 'subscription', subscription: 'sub_k', client_reference_id: 'u' }, 'evt_b'), s)
    expect(a?.event.payloadHash).toBe(b?.event.payloadHash)
  })

  it('Stripe: a renewal recorded by reconcile and the late invoice.paid for the same period share a key', async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
    const store = d1Store(env.DB)
    const first = stripeChange(ev('customer.subscription.created', sub() as unknown as Json, 'evt_start'), sub())
    if (!first) throw new Error('no start')
    await store.applyChange(first.sub, first.event)
    const renewed = sub(T1, T2)
    const now = (T1 + 30 * 3600) * 1000
    const e: Env = { ...env, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' }
    const fetcher: typeof fetch = async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      if (url.pathname === '/v1/subscriptions/sub_k') return Response.json(renewed)
      return Response.json({ object: 'list', data: [], has_more: false })
    }
    await reconcile(e, store, { now: () => now, fetcher })
    const invoice = { object: 'invoice', billing_reason: 'subscription_cycle', currency: 'usd', amount_paid: 999, parent: { subscription_details: { subscription: 'sub_k' } } }
    const late = stripeChange(ev('invoice.paid', invoice, 'evt_late'), renewed)
    if (!late) throw new Error('no renewal')
    const r = await store.applyChange(late.sub, late.event)
    expect(r.duplicate).toBe(true)
    const { results } = await env.DB.prepare("SELECT type FROM events WHERE type = 'renewed'").all()
    expect(results).toHaveLength(1)
  })

  it('Play: a charge for one period carries one key, whatever message brought it', () => {
    const play = { lineItems: [{ productId: 'pro', expiryTime: isoUtc(T2 * 1000), autoRenewingPlan: { autoRenewEnabled: true, recurringPrice: { currencyCode: 'USD', units: '9', nanos: 990_000_000 } } }], subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE' } as SubscriptionPurchaseV2
    const fromPush = playChange(PLAY_NOTIFICATION.RENEWED, play, 'tok', 'google:msg-1')
    const fromReconcile = playChange(PLAY_NOTIFICATION.RENEWED, play, 'tok', 'reconcile:google_play:tok:x:active')
    expect(fromPush.event.payloadHash).toBe(fromReconcile.event.payloadHash)
  })
})
