/**
 * What a sale says on the lock screen. The title is the event's label and a
 * dinosaur; the body is one sentence naming the product, the store and, when
 * the store gave one, the price. No country flags (owner, 2026-12-14) and never
 * a user id.
 */
import type { Environment, EventType, StoreId } from './types'

export const STORE_NAMES: Record<StoreId, string> = { apple: 'App Store', google_play: 'Play', stripe: 'Stripe' }

const LABELS: Record<EventType, string> = {
  started: 'New subscriber',
  trial_started: 'Trial started',
  converted: 'Trial converted',
  renewed: 'Renewal',
  canceled: 'Auto-renew off',
  uncanceled: 'Auto-renew back on',
  billing_issue: 'Billing problem',
  recovered: 'Billing recovered',
  expired: 'Expired',
  refunded: 'Refund',
}

/** A price in micros as the currency writes it (en-US). Unknown codes fall back to "<amount> <code>". */
export function formatPrice(micros: number, currency: string): string {
  const amount = micros / 1e6
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

export interface CopyInput {
  type: EventType
  store: StoreId
  environment: Environment
  productName: string
  priceMicros: number | null
  currency: string | null
}

export function notificationFor(e: CopyInput): { title: string; body: string } {
  const p = e.productName
  const s = STORE_NAMES[e.store]
  const price = e.priceMicros !== null && e.currency ? formatPrice(e.priceMicros, e.currency) : null
  const forPrice = price ? ` for ${price}` : ''
  const bodies: Record<EventType, string> = {
    started: `Someone just started ${p} (${s})${forPrice}.`,
    trial_started: `Someone just started a ${p} trial (${s}).`,
    converted: `A trial just turned into ${p} (${s})${forPrice}.`,
    renewed: `${p} (${s}) just renewed${forPrice}.`,
    canceled: `Someone turned off auto-renew on ${p} (${s}).`,
    uncanceled: `Someone turned auto-renew back on for ${p} (${s}).`,
    billing_issue: `A ${p} payment failed (${s}).`,
    recovered: `A failed ${p} payment went through (${s}).`,
    expired: `A ${p} subscription ended (${s}).`,
    refunded: price ? `${s} refunded ${price} of ${p}.` : `${s} refunded a ${p} payment.`,
  }
  const sandbox = e.environment === 'sandbox' ? '[Sandbox] ' : ''
  return { title: `${sandbox}${LABELS[e.type]} 🦖`, body: bodies[e.type] }
}
