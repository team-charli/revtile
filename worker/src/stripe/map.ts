import type Stripe from 'stripe'
import { isoUtc, type EventInput, type EventType, type SubStatus, type SubscriptionInput } from '../types'

/** Stripe amounts are in the currency's minor unit. These currencies have no
 *  minor unit in Stripe's API (https://docs.stripe.com/currencies#zero-decimal).
 *  UGX and ISK are listed by Stripe as zero-decimal but its API still takes them
 *  as two-decimal values ("special cases"), so they are left out here. */
const ZERO_DECIMAL = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'])
/** Three-decimal currencies: 5.124 KWD is 5124. */
const THREE_DECIMAL = new Set(['BHD', 'JOD', 'KWD', 'OMR', 'TND'])

/** A Stripe minor-unit amount (cents, yen, fils) as integer micros of the currency. */
export function minorToMicros(amount: number, currency: string): number {
  const code = currency.toUpperCase()
  const exponent = ZERO_DECIMAL.has(code) ? 0 : THREE_DECIMAL.has(code) ? 3 : 2
  return Math.round(amount * 10 ** (6 - exponent))
}

/** Stripe's subscription status as RevTile's. `incomplete`, `unpaid` and
 *  `paused` all mean a payment is owed and nothing is paid: past_due. */
export function stripeStatus(status: Stripe.Subscription.Status): SubStatus {
  switch (status) {
    case 'active':
      return 'active'
    case 'trialing':
      return 'trialing'
    case 'past_due':
    case 'unpaid':
    case 'incomplete':
    case 'paused':
      return 'past_due'
    case 'canceled':
    case 'incomplete_expired':
      return 'expired'
  }
}

/** Since API version 2025-03-31 ("basil") the billing period lives on the
 *  subscription item; before it, on the subscription. Events arrive in the
 *  webhook endpoint's own API version, so read both. */
interface PeriodFields {
  current_period_start?: number | null
  current_period_end?: number | null
}

/** Since basil an invoice names its subscription under `parent`. */
interface BasilInvoiceParent {
  parent?: { subscription_details?: { subscription?: string | Stripe.Subscription | null } | null } | null
}

function firstItem(sub: Stripe.Subscription): (Stripe.SubscriptionItem & PeriodFields) | undefined {
  return sub.items?.data?.[0]
}

function periodOf(sub: Stripe.Subscription): { start: number | null; end: number | null } {
  const item = firstItem(sub)
  const top: PeriodFields = sub
  return {
    start: item?.current_period_start ?? top.current_period_start ?? null,
    end: item?.current_period_end ?? top.current_period_end ?? null,
  }
}

/** The subscription item's sticker price, times its quantity. */
function itemPrice(sub: Stripe.Subscription): { priceMicros: number | null; currency: string | null } {
  const item = firstItem(sub)
  const price = item?.price
  if (!price) return { priceMicros: null, currency: sub.currency ? sub.currency.toUpperCase() : null }
  const currency = price.currency.toUpperCase()
  const quantity = item.quantity ?? 1
  const unit = price.unit_amount ?? (price.unit_amount_decimal ? Number(price.unit_amount_decimal) : null)
  if (unit === null || !Number.isFinite(unit)) return { priceMicros: null, currency }
  return { priceMicros: minorToMicros(unit * quantity, currency), currency }
}

/** Whether the subscription is set to end instead of renew. Newer Stripe
 *  dashboards schedule a cancel with `cancel_at` rather than `cancel_at_period_end`. */
function cancelScheduled(sub: Pick<Stripe.Subscription, 'cancel_at_period_end' | 'cancel_at'>): boolean {
  return Boolean(sub.cancel_at_period_end) || (sub.cancel_at ?? null) !== null
}

/** The subscription id an invoice belongs to, in either API shape. */
export function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const basil: Stripe.Invoice & BasilInvoiceParent = invoice
  const ref = invoice.subscription ?? basil.parent?.subscription_details?.subscription ?? null
  if (!ref) return null
  return typeof ref === 'string' ? ref : ref.id
}

/** The developer's user id: subscription metadata `user_id`, else the
 *  Checkout Session's `client_reference_id` (from the event itself or found by
 *  the route), else none: kept and shown as unattributed. */
export function userIdOf(sub: Stripe.Subscription, hint: string | null | undefined): string | null {
  const fromMetadata = sub.metadata?.['user_id']
  return fromMetadata ? fromMetadata : hint ?? null
}

export function subscriptionInput(sub: Stripe.Subscription, livemode: boolean, userId: string | null): SubscriptionInput {
  const status = stripeStatus(sub.status)
  const period = periodOf(sub)
  const { priceMicros, currency } = itemPrice(sub)
  const ended = status === 'expired'
  return {
    store: 'stripe',
    storeRef: sub.id,
    userId,
    productId: firstItem(sub)?.price?.id ?? '',
    status,
    periodStart: period.start === null ? null : isoUtc(period.start * 1000),
    periodEnd: period.end === null ? null : isoUtc(period.end * 1000),
    graceUntil: null,
    autoRenew: !ended && !cancelScheduled(sub),
    priceMicros,
    currency,
    environment: livemode ? 'production' : 'sandbox',
  }
}

/** Which ledger event a `customer.subscription.updated` is, from what changed.
 *  A status change wins over a cancel flip; an update that is neither (a new
 *  period, metadata, a plan change) is not a lifecycle event and returns null:
 *  `invoice.paid` carries the renewal and the reconcile the rest. */
function updatedType(sub: Stripe.Subscription, previous: Partial<Stripe.Subscription> | undefined): EventType | null {
  if (!previous) return null
  const was = previous.status
  if (was !== undefined && was !== sub.status) {
    if (was === 'trialing' && sub.status === 'active') return 'converted'
    if (sub.status === 'active' || sub.status === 'trialing') return 'recovered'
    if (sub.status === 'past_due' || sub.status === 'unpaid' || sub.status === 'paused') return 'billing_issue'
    if (sub.status === 'canceled' || sub.status === 'incomplete_expired') return 'expired'
    return null
  }
  const flippedFlag = 'cancel_at_period_end' in previous && Boolean(previous.cancel_at_period_end) !== Boolean(sub.cancel_at_period_end)
  const flippedAt = 'cancel_at' in previous && (previous.cancel_at ?? null) !== (sub.cancel_at ?? null)
  if (flippedFlag || flippedAt) return cancelScheduled(sub) ? 'canceled' : 'uncanceled'
  return null
}

/** The first cycle invoice after a trial: its period starts where the trial ended. */
function isTrialEndInvoice(invoice: Stripe.Invoice, sub: Stripe.Subscription): boolean {
  if (!sub.trial_end) return false
  const starts = [invoice.period_start, ...(invoice.lines?.data ?? []).map((l) => l.period?.start)].filter((v): v is number => typeof v === 'number')
  return starts.some((t) => Math.abs(t - sub.trial_end!) <= 60)
}

export interface StripeChangeHints {
  /** A user id found outside the event (a Checkout Session's client_reference_id). */
  userId?: string | null
  /** For `charge.refunded`: the id of the invoice the refunded charge paid. */
  refundedInvoiceId?: string | null
}

/** Whether a full refund ends the subscription's access: the refunded charge
 *  paid the period now running (the subscription's latest invoice), or the
 *  subscription has ended anyway. A refund of an older period's charge is money
 *  back on a subscription whose current period is paid. */
function refundEndsAccess(subscription: Stripe.Subscription, refundedInvoiceId: string | null | undefined): boolean {
  if (subscription.status === 'canceled' || subscription.status === 'incomplete_expired') return true
  const latest = subscription.latest_invoice
  const latestId = typeof latest === 'string' ? latest : (latest?.id ?? null)
  return Boolean(refundedInvoiceId) && refundedInvoiceId === latestId
}

/** One verified Stripe event as a RevTile change, or null when the event
 *  carries nothing RevTile records. `subscription` is the event's own object
 *  for `customer.subscription.*`, and the subscription the route retrieved
 *  for invoices, charges and Checkout Sessions. */
/** One key per real thing, so a store's second word on it is a duplicate:
 *  the start (the subscription event and the Checkout Session both announce it),
 *  and each period's charge (the webhook and the reconcile can both record it). */
export function stripeStartKey(subscriptionId: string): string {
  return `stripe:start:${subscriptionId}`
}
export function stripeChargeKey(subscriptionId: string, periodEnd: string | null): string {
  return `stripe:charge:${subscriptionId}:${periodEnd ?? 'none'}`
}
export function stripeConversionKey(subscription: Pick<Stripe.Subscription, 'id' | 'trial_end'>): string | null {
  return subscription.trial_end ? `stripe:converted:${subscription.id}:${subscription.trial_end}` : null
}

export function stripeChange(
  event: Stripe.Event,
  subscription: Stripe.Subscription | null,
  hints: StripeChangeHints = {},
): { sub: SubscriptionInput; event: EventInput } | null {
  if (!subscription) return null
  const occurredAt = isoUtc(event.created * 1000)
  const payloadHash = `stripe:${event.id}`

  let hint = hints.userId
  if (event.type === 'checkout.session.completed') hint = hint ?? event.data.object.client_reference_id
  const sub = subscriptionInput(subscription, event.livemode, userIdOf(subscription, hint))
  const ledger = (type: EventType, priceMicros: number | null = sub.priceMicros, currency: string | null = sub.currency, hash: string = payloadHash) => ({
    sub,
    event: { store: 'stripe' as const, storeRef: sub.storeRef, type, storeType: event.type, occurredAt, priceMicros, currency, payloadHash: hash },
  })
  // A trial that ends in payment arrives twice (the subscription turning
  // trialing to active, and its first cycle invoice paid), in either order.
  // Both carry one key, so the conversion lands once, whichever comes first.
  const conversionKey = stripeConversionKey(subscription) ?? payloadHash

  switch (event.type) {
    case 'customer.subscription.created':
    case 'checkout.session.completed':
      return ledger(subscription.status === 'trialing' ? 'trial_started' : 'started', sub.priceMicros, sub.currency, stripeStartKey(subscription.id))

    case 'customer.subscription.updated': {
      const type = updatedType(subscription, event.data.previous_attributes)
      if (type === 'converted') return ledger('converted', sub.priceMicros, sub.currency, conversionKey)
      return type ? ledger(type) : null
    }

    case 'customer.subscription.deleted':
      return ledger('expired')

    case 'invoice.paid': {
      const invoice = event.data.object
      if (invoice.billing_reason !== 'subscription_cycle') return null
      const currency = invoice.currency.toUpperCase()
      const paid = minorToMicros(invoice.amount_paid, currency)
      if (isTrialEndInvoice(invoice, subscription)) return ledger('converted', paid, currency, conversionKey)
      return ledger('renewed', paid, currency, stripeChargeKey(subscription.id, sub.periodEnd))
    }

    case 'invoice.payment_failed':
      return ledger('billing_issue')

    case 'charge.refunded': {
      const charge = event.data.object
      const currency = charge.currency.toUpperCase()
      const before = event.data.previous_attributes?.amount_refunded
      const refunded = typeof before === 'number' ? charge.amount_refunded - before : charge.amount_refunded
      // Only a full refund of the charge that paid the running period ends the
      // subscription's access; a partial one, or one of an older period's
      // charge, is money back on a subscription that keeps running.
      if (charge.refunded && refundEndsAccess(subscription, hints.refundedInvoiceId)) {
        sub.status = 'refunded'
        sub.autoRenew = false
      }
      return ledger('refunded', minorToMicros(refunded, currency), currency)
    }

    default:
      return null
  }
}
