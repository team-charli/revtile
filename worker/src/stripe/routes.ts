import { Hono } from 'hono'
import Stripe from 'stripe'
import type { Env } from '../env'
import type { AppOptions } from '../options'
import { ensureStripeName } from '../products'
import { recordChange } from '../record'
import { d1Store } from '../store'
import { isoUtc } from '../types'
import { checkoutClientReference, retrieveSubscription, stripeClient } from './client'
import { invoiceSubscriptionId, stripeChange, type StripeChangeHints } from './map'

export type StripeOutcome = 'recorded' | 'duplicate' | 'ignored'

/** POST /stripe/webhook. 404 until both Stripe secrets are set; 401 with
 *  nothing written when the signature does not verify; 200 for every verified
 *  event, a resent one and one RevTile does not record included (each marks
 *  the Stripe pipe seen), and one naming an object Stripe no longer has; 500
 *  when a Stripe read fails otherwise or the write fails, so Stripe retries. */
export function stripeRoutes(opts: AppOptions): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()

  app.post('/webhook', async (c) => {
    const secret = c.env.STRIPE_WEBHOOK_SECRET
    if (!c.env.STRIPE_SECRET_KEY || !secret) return c.notFound()

    const signature = c.req.header('stripe-signature')
    const body = await c.req.text()
    if (!signature) return c.json({ error: 'unauthorized' }, 401)

    let event: Stripe.Event
    try {
      event = await stripeClient(c.env, opts.fetcher).webhooks.constructEventAsync(
        body,
        signature,
        secret,
        undefined,
        Stripe.createSubtleCryptoProvider(),
      )
    } catch {
      return c.json({ error: 'unauthorized' }, 401)
    }

    try {
      await d1Store(c.env.DB).markPipeSeen('stripe', event.type, isoUtc((opts.now ?? Date.now)()))
      const outcome = await handleStripeEvent(c.env, c.executionCtx, event, opts.fetcher)
      return c.json({ received: true, outcome })
    } catch (err) {
      if (isMissingAtStripe(err)) {
        // What the event names is gone at Stripe and will stay gone: a retry
        // can only fail the same way, so Stripe is told to stop.
        console.warn(`revtile: Stripe ${event.type} ${event.id} names an object Stripe no longer has; ignored`, err.message)
        return c.json({ received: true, outcome: 'ignored' satisfies StripeOutcome })
      }
      console.error(`revtile: Stripe ${event.type} ${event.id} failed`, err)
      return c.json({ error: 'processing failed' }, 500)
    }
  })

  return app
}

/** A Stripe read refused for good: the object does not exist (404,
 *  `resource_missing`). 5xx and network failures are not, and get retried. */
function isMissingAtStripe(err: unknown): err is Stripe.errors.StripeError {
  return err instanceof Stripe.errors.StripeError && (err.statusCode === 404 || err.code === 'resource_missing')
}

/** Routes one verified event to its change. Events that do not carry the
 *  subscription (invoices, charges, Checkout Sessions) have it retrieved. */
export async function handleStripeEvent(
  env: Env,
  ctx: Pick<ExecutionContext, 'waitUntil'>,
  event: Stripe.Event,
  fetcher?: typeof fetch,
): Promise<StripeOutcome> {
  const store = d1Store(env.DB)

  async function record(subscription: Stripe.Subscription, hints?: StripeChangeHints): Promise<StripeOutcome> {
    const change = stripeChange(event, subscription, hints)
    if (!change) return 'ignored'
    // Name a new price before the push, so its first notification says the product's name.
    await ensureStripeName(env, change.sub.productId, fetcher)
    const result = await recordChange(env, ctx, change.sub, change.event, fetcher)
    return result.duplicate ? 'duplicate' : 'recorded'
  }

  /** A row RevTile has not seen yet, with no `metadata.user_id`: the Checkout
   *  Session that created it may carry the user as `client_reference_id`.
   *  Stripe usually sends `customer.subscription.created` before
   *  `checkout.session.completed`, so this is where the user is found. */
  async function userHint(subscription: Stripe.Subscription): Promise<StripeChangeHints> {
    if (subscription.metadata?.['user_id']) return {}
    if (await store.bySubscriptionRef('stripe', subscription.id)) return {}
    return { userId: await checkoutClientReference(env, subscription.id, fetcher) }
  }

  async function subscriptionFrom(ref: string | Stripe.Subscription): Promise<Stripe.Subscription> {
    return typeof ref === 'string' ? retrieveSubscription(env, ref, fetcher) : ref
  }

  switch (event.type) {
    case 'customer.subscription.created': {
      const subscription = event.data.object
      // A Checkout Session that arrived first already recorded the start from
      // the live subscription; a second start would count one subscriber twice.
      const existing = await store.bySubscriptionRef('stripe', subscription.id)
      if (existing) {
        const metaUser = subscription.metadata?.['user_id']
        if (existing.userId === null && metaUser) await store.attachUser('stripe', subscription.id, metaUser)
        return 'ignored'
      }
      return record(subscription, await userHint(subscription))
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const subscription = event.data.object
      return record(subscription, await userHint(subscription))
    }

    case 'checkout.session.completed': {
      const session = event.data.object
      if (session.mode !== 'subscription' || !session.subscription || !session.client_reference_id) return 'ignored'
      const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id
      const existing = await store.bySubscriptionRef('stripe', subscriptionId)
      if (existing) {
        // The start is already in the ledger; the user id was looked up from
        // this session when the row was written.
        if (existing.userId === null) await store.attachUser('stripe', subscriptionId, session.client_reference_id)
        return 'ignored'
      }
      return record(await subscriptionFrom(session.subscription))
    }

    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const invoice = event.data.object
      if (event.type === 'invoice.paid' && invoice.billing_reason !== 'subscription_cycle') return 'ignored'
      const subscriptionId = invoiceSubscriptionId(invoice)
      if (!subscriptionId) return 'ignored'
      const subscription = await retrieveSubscription(env, subscriptionId, fetcher)
      return record(subscription, await userHint(subscription))
    }

    case 'charge.refunded': {
      const fromEvent = event.data.object
      // Since API version 2025-03-31 a charge no longer names its invoice;
      // read in RevTile's pinned version, it still does.
      const named = Object.prototype.hasOwnProperty.call(fromEvent, 'invoice')
      const charge = named ? fromEvent : await stripeClient(env, fetcher).charges.retrieve(fromEvent.id)
      const invoiceRef = charge.invoice
      if (!invoiceRef) return 'ignored'
      const invoice = typeof invoiceRef === 'string' ? await stripeClient(env, fetcher).invoices.retrieve(invoiceRef) : invoiceRef
      const subscriptionId = invoiceSubscriptionId(invoice)
      if (!subscriptionId) return 'ignored'
      const subscription = await retrieveSubscription(env, subscriptionId, fetcher)
      return record(subscription, { ...(await userHint(subscription)), refundedInvoiceId: invoice.id })
    }

    default:
      return 'ignored'
  }
}
