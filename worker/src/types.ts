export type StoreId = 'apple' | 'google_play' | 'stripe'
export const STORE_IDS: readonly StoreId[] = ['apple', 'google_play', 'stripe']

export type SubStatus = 'active' | 'trialing' | 'grace' | 'past_due' | 'canceled' | 'expired' | 'refunded'

export type EventType =
  | 'started'
  | 'trial_started'
  | 'converted'
  | 'renewed'
  | 'canceled'
  | 'uncanceled'
  | 'billing_issue'
  | 'recovered'
  | 'expired'
  | 'refunded'

export type Environment = 'production' | 'sandbox'

/** What a store handler knows about a subscription after verifying a notification. */
export interface SubscriptionInput {
  store: StoreId
  storeRef: string
  userId: string | null
  productId: string
  status: SubStatus
  periodStart: string | null
  periodEnd: string | null
  graceUntil: string | null
  autoRenew: boolean
  priceMicros: number | null
  currency: string | null
  environment: Environment
}

export interface Subscription extends SubscriptionInput {
  id: string
  createdAt: string
  updatedAt: string
}

/** One verified change, as it goes into the ledger. */
export interface EventInput {
  store: StoreId
  storeRef: string
  type: EventType
  storeType: string
  occurredAt: string
  priceMicros: number | null
  currency: string | null
  payloadHash: string
}

/** What every store handler hands the route layer. */
export interface Change {
  subscription: Subscription
  event: EventInput
}

/** ISO-8601 UTC, second precision: the one timestamp shape RevTile stores. */
export function isoUtc(input: number | string | Date): string {
  const d = input instanceof Date ? input : new Date(input)
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z')
}
