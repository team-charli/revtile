/** The Stripe events RevTile's webhook listens to: the one list, used by the Worker when it sets up
 *  its own webhook (owner-keys.ts) and by the skill's stripe-webhook.ts. */
export const STRIPE_EVENTS = [
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
  'charge.refunded',
  'checkout.session.completed',
] as const
