import { isoUtc, type Environment, type EventInput, type EventType, type SubStatus, type SubscriptionInput } from '../types'

/** JWSTransactionDecodedPayload (StoreKit 2 / App Store Server API). Only the
 *  fields RevTile reads are typed; Apple sends more. */
export interface AppleTransactionInfo {
  transactionId: string
  originalTransactionId: string
  bundleId: string
  productId: string
  type: string
  environment: string
  purchaseDate: number
  originalPurchaseDate?: number
  expiresDate?: number
  signedDate?: number
  /** Milliunits of `currency` (59990 = 59.99). */
  price?: number
  currency?: string
  /** 1 introductory, 2 promotional, 3 offer code, 4 win-back. */
  offerType?: number
  /** FREE_TRIAL, PAY_AS_YOU_GO or PAY_UP_FRONT. */
  offerDiscountType?: string
  /** The developer's user id, set by the app at purchase (a UUID; Apple echoes it lowercased). */
  appAccountToken?: string
  revocationDate?: number
  revocationReason?: number
  inAppOwnershipType?: string
}

/** JWSRenewalInfoDecodedPayload. */
export interface AppleRenewalInfo {
  originalTransactionId: string
  productId?: string
  autoRenewProductId?: string
  /** 1 on, 0 off. */
  autoRenewStatus?: number
  environment?: string
  expirationIntent?: number
  gracePeriodExpiresDate?: number
  isInBillingRetryPeriod?: boolean
  renewalDate?: number
  /** Milliunits of `currency`. */
  renewalPrice?: number
  currency?: string
  signedDate?: number
}

/** App Store Server Notifications V2, decoded `signedPayload`. */
export interface AppleNotificationPayload {
  notificationType: string
  subtype?: string
  notificationUUID: string
  version?: string
  signedDate: number
  data?: {
    appAppleId?: number
    bundleId?: string
    bundleVersion?: string
    environment?: string
    signedTransactionInfo?: string
    signedRenewalInfo?: string
    status?: number
  }
}

export class AppleShapeError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function str(o: Record<string, unknown>, k: string): string | undefined {
  const v = o[k]
  return typeof v === 'string' ? v : undefined
}
function num(o: Record<string, unknown>, k: string): number | undefined {
  const v = o[k]
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}
function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new AppleShapeError(`Apple payload lacks ${what}`)
  return v
}

export function parseNotification(o: Record<string, unknown>): AppleNotificationPayload {
  const d = o.data
  const data = isRecord(d)
    ? {
        appAppleId: num(d, 'appAppleId'),
        bundleId: str(d, 'bundleId'),
        bundleVersion: str(d, 'bundleVersion'),
        environment: str(d, 'environment'),
        signedTransactionInfo: str(d, 'signedTransactionInfo'),
        signedRenewalInfo: str(d, 'signedRenewalInfo'),
        status: num(d, 'status'),
      }
    : undefined
  return {
    notificationType: need(str(o, 'notificationType'), 'notificationType'),
    subtype: str(o, 'subtype'),
    notificationUUID: need(str(o, 'notificationUUID'), 'notificationUUID'),
    version: str(o, 'version'),
    signedDate: need(num(o, 'signedDate'), 'signedDate'),
    data,
  }
}

export function parseTransaction(o: Record<string, unknown>): AppleTransactionInfo {
  return {
    transactionId: need(str(o, 'transactionId'), 'transactionId'),
    originalTransactionId: need(str(o, 'originalTransactionId'), 'originalTransactionId'),
    bundleId: need(str(o, 'bundleId'), 'bundleId'),
    productId: need(str(o, 'productId'), 'productId'),
    type: need(str(o, 'type'), 'type'),
    environment: need(str(o, 'environment'), 'environment'),
    purchaseDate: need(num(o, 'purchaseDate'), 'purchaseDate'),
    originalPurchaseDate: num(o, 'originalPurchaseDate'),
    expiresDate: num(o, 'expiresDate'),
    signedDate: num(o, 'signedDate'),
    price: num(o, 'price'),
    currency: str(o, 'currency'),
    offerType: num(o, 'offerType'),
    offerDiscountType: str(o, 'offerDiscountType'),
    appAccountToken: str(o, 'appAccountToken'),
    revocationDate: num(o, 'revocationDate'),
    revocationReason: num(o, 'revocationReason'),
    inAppOwnershipType: str(o, 'inAppOwnershipType'),
  }
}

export function parseRenewal(o: Record<string, unknown>): AppleRenewalInfo {
  const retry = o.isInBillingRetryPeriod
  return {
    originalTransactionId: need(str(o, 'originalTransactionId'), 'originalTransactionId'),
    productId: str(o, 'productId'),
    autoRenewProductId: str(o, 'autoRenewProductId'),
    autoRenewStatus: num(o, 'autoRenewStatus'),
    environment: str(o, 'environment'),
    expirationIntent: num(o, 'expirationIntent'),
    gracePeriodExpiresDate: num(o, 'gracePeriodExpiresDate'),
    isInBillingRetryPeriod: typeof retry === 'boolean' ? retry : undefined,
    renewalDate: num(o, 'renewalDate'),
    renewalPrice: num(o, 'renewalPrice'),
    currency: str(o, 'currency'),
    signedDate: num(o, 'signedDate'),
  }
}

export const AUTO_RENEWABLE = 'Auto-Renewable Subscription'

/** Everything the map needs to know about the row's history. */
export interface ApplePrior {
  /** The type of the row's latest period-starting event (started,
   *  trial_started, converted, renewed or recovered), or null for a new row. */
  lastPeriodEvent: EventType | null
}

const NO_PRIOR: ApplePrior = { lastPeriodEvent: null }

export function isFreeTrial(tx: AppleTransactionInfo): boolean {
  return tx.offerType === 1 && (tx.offerDiscountType === 'FREE_TRIAL' || tx.price === 0)
}

export function appleEnvironment(env: string | undefined): Environment {
  return env === 'Production' ? 'production' : 'sandbox'
}

const micros = (milliunits: number | undefined): number | null => (milliunits === undefined ? null : milliunits * 1000)

/** The event key for things that happen once per transaction (a period
 *  starting, a transaction expiring or being refunded), so the notification and
 *  the app's own /apple/verify call for the same transaction land once. */
export function transactionEventKey(tx: AppleTransactionInfo, kind: 'period' | 'expired' | 'refunded'): string {
  return `apple:${tx.transactionId}:${kind}`
}

/** The event for a period that starts with this transaction. A first sighting
 *  is a start; a paid period after a trial is the conversion (even when it is
 *  also a billing recovery: the conversion is the milestone the books count). */
function periodEvent(tx: AppleTransactionInfo, prior: ApplePrior, firstSighting: 'started' | 'renewed', recovery: boolean): EventType {
  if (isFreeTrial(tx)) return 'trial_started'
  if (prior.lastPeriodEvent === null) return firstSighting
  if (prior.lastPeriodEvent === 'trial_started') return 'converted'
  return recovery ? 'recovered' : 'renewed'
}

/** The status of a subscription Apple still calls live, from the renewal info. */
function liveStatus(tx: AppleTransactionInfo, renewal: AppleRenewalInfo | null, atMs: number): { status: SubStatus; graceUntil: string | null } {
  if (renewal?.isInBillingRetryPeriod) {
    const grace = renewal.gracePeriodExpiresDate
    return grace !== undefined && grace > atMs ? { status: 'grace', graceUntil: isoUtc(grace) } : { status: 'past_due', graceUntil: null }
  }
  return { status: isFreeTrial(tx) ? 'trialing' : 'active', graceUntil: null }
}

function baseSub(tx: AppleTransactionInfo, renewal: AppleRenewalInfo | null, userId: string | null): SubscriptionInput {
  // The row carries the recurring price: what a renewal charges. During a free
  // trial that is the renewal price, not the trial's zero.
  const recurring = isFreeTrial(tx)
    ? { price: micros(renewal?.renewalPrice), currency: renewal?.currency ?? null }
    : { price: micros(tx.price ?? renewal?.renewalPrice), currency: tx.currency ?? renewal?.currency ?? null }
  return {
    store: 'apple',
    storeRef: tx.originalTransactionId,
    userId,
    productId: tx.productId,
    status: 'active',
    periodStart: isoUtc(tx.purchaseDate),
    periodEnd: tx.expiresDate === undefined ? null : isoUtc(tx.expiresDate),
    graceUntil: null,
    autoRenew: renewal ? renewal.autoRenewStatus !== 0 : true,
    priceMicros: recurring.price,
    currency: recurring.currency,
    environment: appleEnvironment(tx.environment),
  }
}

function ev(tx: AppleTransactionInfo, type: EventType, storeType: string, occurredMs: number, payloadHash: string, charged: boolean): EventInput {
  return {
    store: 'apple',
    storeRef: tx.originalTransactionId,
    type,
    storeType,
    occurredAt: isoUtc(occurredMs),
    // Only events where money moved carry a price; a trial start carries its zero.
    priceMicros: charged ? micros(tx.price) : null,
    currency: charged ? (tx.currency ?? null) : null,
    payloadHash,
  }
}

/**
 * One App Store Server Notification as a RevTile change, or null when the
 * notification type changes nothing RevTile tracks (it is answered 200 and not
 * written). `payloadHash` keys events that can repeat within one transaction
 * (renewal status flips, billing failures); events that happen once per
 * transaction are keyed by the transaction id instead (`transactionEventKey`).
 */
export function appleChange(
  notification: AppleNotificationPayload,
  tx: AppleTransactionInfo,
  renewal: AppleRenewalInfo | null,
  payloadHash: string,
  prior: ApplePrior = NO_PRIOR,
): { sub: SubscriptionInput; event: EventInput } | null {
  const { notificationType: type, subtype } = notification
  const storeType = subtype ? `${type}/${subtype}` : type
  const at = notification.signedDate
  const userId = tx.appAccountToken ?? null
  const sub = baseSub(tx, renewal, userId)

  switch (type) {
    case 'SUBSCRIBED':
    case 'DID_RENEW': {
      const event: EventType = type === 'SUBSCRIBED'
        ? (isFreeTrial(tx) ? 'trial_started' : 'started')
        : periodEvent(tx, prior, 'renewed', subtype === 'BILLING_RECOVERY')
      return {
        sub: { ...sub, status: isFreeTrial(tx) ? 'trialing' : 'active', graceUntil: null },
        event: ev(tx, event, storeType, tx.purchaseDate, transactionEventKey(tx, 'period'), true),
      }
    }
    case 'DID_CHANGE_RENEWAL_STATUS': {
      if (subtype !== 'AUTO_RENEW_DISABLED' && subtype !== 'AUTO_RENEW_ENABLED') return null
      const disabled = subtype === 'AUTO_RENEW_DISABLED'
      return {
        sub: { ...sub, ...liveStatus(tx, renewal, at), autoRenew: !disabled },
        event: ev(tx, disabled ? 'canceled' : 'uncanceled', storeType, at, payloadHash, false),
      }
    }
    case 'DID_FAIL_TO_RENEW': {
      const grace = subtype === 'GRACE_PERIOD' && renewal?.gracePeriodExpiresDate !== undefined
      return {
        sub: {
          ...sub,
          status: grace ? 'grace' : 'past_due',
          graceUntil: grace && renewal?.gracePeriodExpiresDate !== undefined ? isoUtc(renewal.gracePeriodExpiresDate) : null,
        },
        event: ev(tx, 'billing_issue', storeType, at, payloadHash, false),
      }
    }
    case 'EXPIRED':
    case 'GRACE_PERIOD_EXPIRED':
      return {
        sub: { ...sub, status: 'expired', graceUntil: null, autoRenew: false },
        event: ev(tx, 'expired', storeType, at, transactionEventKey(tx, 'expired'), false),
      }
    case 'REFUND':
    case 'REVOKE':
      return {
        sub: { ...sub, status: 'refunded', graceUntil: null, autoRenew: false },
        event: ev(tx, 'refunded', storeType, tx.revocationDate ?? at, transactionEventKey(tx, 'refunded'), true),
      }
    case 'REFUND_REVERSED':
      // Apple took the refund back: the money is the developer's again and the
      // subscription is live as its transaction and renewal info say. The
      // `recovered` event is what lets the store revive a refunded row.
      return {
        sub: { ...sub, ...liveStatus(tx, renewal, at) },
        event: ev(tx, 'recovered', storeType, at, payloadHash, true),
      }
    default:
      // OFFER_REDEEMED, DID_CHANGE_RENEWAL_PREF, PRICE_INCREASE, RENEWAL_EXTENDED,
      // REFUND_DECLINED, CONSUMPTION_REQUEST, TEST, ...: no
      // RevTile event type describes them; the next mapped notification or the
      // reconcile carries whatever they changed.
      return null
  }
}

/**
 * A signed transaction the developer's app hands RevTile after a purchase (or
 * the reconcile reads from the App Store Server API), as a change. Its state
 * comes from the transaction itself: revoked → refunded, past its expiry →
 * expired, otherwise a period that started.
 */
export function appleTransactionChange(
  tx: AppleTransactionInfo,
  renewal: AppleRenewalInfo | null,
  opts: { userId: string | null; nowMs: number; storeType: string; prior?: ApplePrior },
): { sub: SubscriptionInput; event: EventInput } {
  const userId = tx.appAccountToken ?? opts.userId
  const sub = baseSub(tx, renewal, userId)
  if (tx.revocationDate !== undefined) {
    return {
      sub: { ...sub, status: 'refunded', autoRenew: false },
      event: ev(tx, 'refunded', opts.storeType, tx.revocationDate, transactionEventKey(tx, 'refunded'), true),
    }
  }
  if (tx.expiresDate !== undefined && tx.expiresDate <= opts.nowMs) {
    const retry = liveStatus(tx, renewal, opts.nowMs)
    if (retry.status === 'grace' || retry.status === 'past_due') {
      return { sub: { ...sub, ...retry }, event: ev(tx, 'billing_issue', opts.storeType, opts.nowMs, `apple:${tx.transactionId}:billing_issue`, false) }
    }
    return {
      sub: { ...sub, status: 'expired', autoRenew: false },
      event: ev(tx, 'expired', opts.storeType, tx.expiresDate, transactionEventKey(tx, 'expired'), false),
    }
  }
  return {
    sub: { ...sub, status: isFreeTrial(tx) ? 'trialing' : 'active' },
    event: ev(tx, periodEvent(tx, opts.prior ?? NO_PRIOR, 'started', false), opts.storeType, tx.purchaseDate, transactionEventKey(tx, 'period'), true),
  }
}
