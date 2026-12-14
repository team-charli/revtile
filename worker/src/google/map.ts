import { isoUtc, type EventInput, type EventType, type SubStatus, type Subscription, type SubscriptionInput } from '../types'
import type { PlayMoney, SubscriptionPurchaseV2 } from './play-api'

/** SubscriptionNotification.notificationType, as Play numbers them. */
export const PLAY_NOTIFICATION = {
  RECOVERED: 1,
  RENEWED: 2,
  CANCELED: 3,
  PURCHASED: 4,
  ON_HOLD: 5,
  IN_GRACE_PERIOD: 6,
  RESTARTED: 7,
  PRICE_CHANGE_CONFIRMED: 8,
  DEFERRED: 9,
  PAUSED: 10,
  PAUSE_SCHEDULE_CHANGED: 11,
  REVOKED: 12,
  EXPIRED: 13,
  PRICE_CHANGE_UPDATED: 19,
  PENDING_PURCHASE_CANCELED: 20,
  PRICE_STEP_UP_CONSENT_UPDATED: 22,
} as const

/** A voidedPurchaseNotification for a subscription (a refund or chargeback). */
export const PLAY_VOIDED = 'VOIDED' as const
export type PlayNotificationKind = number | typeof PLAY_VOIDED

const NAMES = new Map<number, string>(Object.entries(PLAY_NOTIFICATION).map(([name, n]) => [n, name]))

export function playStoreType(kind: PlayNotificationKind): string {
  if (kind === PLAY_VOIDED) return 'VOIDED_PURCHASE'
  return `SUBSCRIPTION_${NAMES.get(kind) ?? `NOTIFICATION_${kind}`}`
}

/** The notification types with an event of their own; the rest take one from
 *  the state they leave the subscription in. */
export function isMappedPlayType(kind: PlayNotificationKind): boolean {
  if (kind === PLAY_VOIDED) return true
  const mapped: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 12, 13]
  return mapped.includes(kind)
}

/** google.type.Money → integer micros. */
export function playMicros(m: PlayMoney | undefined): number | null {
  if (!m || (m.units === undefined && m.nanos === undefined)) return null
  const units = Number(m.units ?? '0')
  if (!Number.isFinite(units)) return null
  return units * 1_000_000 + Math.round((m.nanos ?? 0) / 1000)
}

export interface PlayChangeContext {
  /** When the store says it happened. Default: now. */
  occurredAt?: string
  /** The row's status before this change (a trial renewing is a conversion). */
  previousStatus?: SubStatus | null
  /** Used when Play carries no obfuscated account id (the app's claim at /google/verify, or the replaced purchase's owner). */
  userId?: string | null
  /** Overrides the ledger's store_type (e.g. for /google/verify). */
  storeType?: string
}

function inFreeTrial(sub: SubscriptionPurchaseV2): boolean {
  return sub.lineItems[0]?.offerPhase?.freeTrial !== undefined
}

/** Status always comes from Play's subscriptionState. CANCELED is Play's
 *  "renewal turned off": access lasts until expiryTime, so it stays active. */
export function playStatus(sub: SubscriptionPurchaseV2, kind: PlayNotificationKind): SubStatus {
  switch (sub.subscriptionState) {
    case 'SUBSCRIPTION_STATE_ACTIVE':
    case 'SUBSCRIPTION_STATE_CANCELED':
      return inFreeTrial(sub) ? 'trialing' : 'active'
    case 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD':
      return 'grace'
    case 'SUBSCRIPTION_STATE_ON_HOLD':
    case 'SUBSCRIPTION_STATE_PAUSED':
    case 'SUBSCRIPTION_STATE_PENDING':
      return 'past_due'
    default:
      return kind === PLAY_NOTIFICATION.REVOKED || kind === PLAY_VOIDED ? 'refunded' : 'expired'
  }
}

function fallbackType(status: SubStatus, autoRenew: boolean): EventType {
  switch (status) {
    case 'expired':
      return 'expired'
    case 'refunded':
      return 'refunded'
    case 'grace':
    case 'past_due':
    case 'canceled':
      return 'billing_issue'
    default:
      return autoRenew ? 'uncanceled' : 'canceled'
  }
}

function eventType(kind: PlayNotificationKind, sub: SubscriptionPurchaseV2, status: SubStatus, autoRenew: boolean, previous: SubStatus | null): EventType {
  switch (kind) {
    case PLAY_NOTIFICATION.PURCHASED:
      return inFreeTrial(sub) ? 'trial_started' : 'started'
    case PLAY_NOTIFICATION.RENEWED:
      return previous === 'trialing' ? 'converted' : 'renewed'
    case PLAY_NOTIFICATION.RECOVERED:
      return 'recovered'
    case PLAY_NOTIFICATION.CANCELED:
      return 'canceled'
    case PLAY_NOTIFICATION.RESTARTED:
      return 'uncanceled'
    case PLAY_NOTIFICATION.IN_GRACE_PERIOD:
    case PLAY_NOTIFICATION.ON_HOLD:
      return 'billing_issue'
    case PLAY_NOTIFICATION.EXPIRED:
      return 'expired'
    case PLAY_NOTIFICATION.REVOKED:
    case PLAY_VOIDED:
      return 'refunded'
    default:
      return fallbackType(status, autoRenew)
  }
}

const CHARGED: ReadonlySet<EventType> = new Set(['started', 'converted', 'renewed', 'recovered'])

/** One verified Play change: the row as Play now reports it, and the event. */
export function playChange(
  notificationType: PlayNotificationKind,
  sub: SubscriptionPurchaseV2,
  purchaseToken: string,
  payloadHash: string,
  ctx: PlayChangeContext = {},
): { sub: SubscriptionInput; event: EventInput } {
  const item = sub.lineItems[0]
  const occurredAt = ctx.occurredAt ?? isoUtc(Date.now())
  const status = playStatus(sub, notificationType)
  const autoRenew = item?.autoRenewingPlan?.autoRenewEnabled ?? false
  const price = item?.autoRenewingPlan?.recurringPrice
  const priceMicros = playMicros(price)
  const currency = price?.currencyCode ? price.currencyCode.toUpperCase() : null
  const periodEnd = item?.expiryTime ? isoUtc(item.expiryTime) : null
  const type = eventType(notificationType, sub, status, autoRenew, ctx.previousStatus ?? null)

  let periodStart: string | null = null
  if (type === 'started' || type === 'trial_started') periodStart = sub.startTime ? isoUtc(sub.startTime) : occurredAt
  else if (CHARGED.has(type)) periodStart = occurredAt

  const obfuscated = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId
  const userId = obfuscated || ctx.userId || null

  let eventPrice: number | null = null
  let eventCurrency: string | null = null
  if (CHARGED.has(type)) {
    eventPrice = priceMicros
    eventCurrency = priceMicros === null ? null : currency
  } else if (type === 'trial_started') {
    eventPrice = 0
    eventCurrency = currency
  }

  return {
    sub: {
      store: 'google_play',
      storeRef: purchaseToken,
      userId,
      productId: item?.productId ?? '',
      status,
      periodStart,
      periodEnd,
      graceUntil: status === 'grace' ? periodEnd : null,
      autoRenew,
      priceMicros,
      currency,
      environment: sub.testPurchase !== undefined ? 'sandbox' : 'production',
    },
    event: {
      store: 'google_play',
      storeRef: purchaseToken,
      type,
      storeType: ctx.storeType ?? playStoreType(notificationType),
      occurredAt,
      priceMicros: eventPrice,
      currency: eventCurrency,
      // One charge per period, whichever message (a Pub/Sub push, its retry, or the reconcile) brings it.
      payloadHash: CHARGED.has(type) ? `google_play:charge:${purchaseToken}:${periodEnd ?? 'none'}` : payloadHash,
    },
  }
}

/** A purchase carrying `linkedPurchaseToken` replaces that older purchase
 *  (upgrade, downgrade, resubscribe): the old row ends as expired, once. */
export function linkedClose(old: Subscription, occurredAt: string): { sub: SubscriptionInput; event: EventInput } {
  return {
    sub: {
      store: old.store,
      storeRef: old.storeRef,
      userId: old.userId,
      productId: old.productId,
      status: 'expired',
      periodStart: old.periodStart,
      periodEnd: old.periodEnd,
      graceUntil: null,
      autoRenew: false,
      priceMicros: old.priceMicros,
      currency: old.currency,
      environment: old.environment,
    },
    event: {
      store: old.store,
      storeRef: old.storeRef,
      type: 'expired',
      storeType: 'LINKED_PURCHASE_REPLACED',
      occurredAt,
      priceMicros: null,
      currency: null,
      payloadHash: `google-linked:${old.storeRef}`,
    },
  }
}
