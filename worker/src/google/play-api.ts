import type { Env } from '../env'
import { ANDROID_PUBLISHER_SCOPE, PUBSUB_SCOPE, googleAccessToken, parseServiceAccount } from './auth'

export { playChange } from './map'

/** google.type.Money */
export interface PlayMoney {
  currencyCode: string
  units?: string
  nanos?: number
}

export interface PlayLineItem {
  productId: string
  expiryTime?: string
  latestSuccessfulOrderId?: string
  autoRenewingPlan?: {
    autoRenewEnabled?: boolean
    recurringPrice?: PlayMoney
  }
  prepaidPlan?: { allowExtendAfterTime?: string }
  offerDetails?: { basePlanId?: string; offerId?: string; offerTags?: string[] }
  /** Which phase of the offer the line item is in; exactly one member is set. */
  offerPhase?: { basePrice?: object; freeTrial?: object; introductoryPrice?: object; prorationPeriod?: object }
}

export type PlaySubscriptionState =
  | 'SUBSCRIPTION_STATE_UNSPECIFIED'
  | 'SUBSCRIPTION_STATE_PENDING'
  | 'SUBSCRIPTION_STATE_ACTIVE'
  | 'SUBSCRIPTION_STATE_PAUSED'
  | 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'
  | 'SUBSCRIPTION_STATE_ON_HOLD'
  | 'SUBSCRIPTION_STATE_CANCELED'
  | 'SUBSCRIPTION_STATE_EXPIRED'
  | 'SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED'

/** Response of purchases.subscriptionsv2.get (the fields RevTile reads). */
export interface SubscriptionPurchaseV2 {
  kind?: string
  regionCode?: string
  startTime?: string
  lineItems: PlayLineItem[]
  subscriptionState: PlaySubscriptionState
  /** Deprecated by Play in favour of lineItems[].latestSuccessfulOrderId. */
  latestOrderId?: string
  /** Set on an upgrade, downgrade or resubscribe: the purchase this one replaces. */
  linkedPurchaseToken?: string
  /** Present only on license-tester purchases. */
  testPurchase?: object
  acknowledgementState?: 'ACKNOWLEDGEMENT_STATE_UNSPECIFIED' | 'ACKNOWLEDGEMENT_STATE_PENDING' | 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'
  /** The ids the app attached at purchase (BillingFlowParams.setObfuscatedAccountId). */
  externalAccountIdentifiers?: {
    externalAccountId?: string
    obfuscatedExternalAccountId?: string
    obfuscatedExternalProfileId?: string
  }
}

/** Cloud Pub/Sub push envelope. */
export interface PubSubPush {
  message?: { data?: string; messageId?: string; message_id?: string; publishTime?: string; attributes?: Record<string, string> }
  subscription?: string
}

/** The decoded Real-time Developer Notification. */
export interface DeveloperNotification {
  version?: string
  packageName?: string
  eventTimeMillis?: string
  subscriptionNotification?: { version?: string; notificationType: number; purchaseToken: string; subscriptionId?: string }
  voidedPurchaseNotification?: { purchaseToken: string; orderId?: string; productType?: number; refundType?: number }
  oneTimeProductNotification?: object
  testNotification?: { version?: string }
}

export class PlayApiError extends Error {
  override name = 'PlayApiError'
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const PUBLISHER = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications'

function configured(env: Env): { packageName: string; serviceAccountJson: string } {
  if (!env.GOOGLE_PLAY_PACKAGE_NAME || !env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('Google Play is not configured')
  return { packageName: env.GOOGLE_PLAY_PACKAGE_NAME, serviceAccountJson: env.GOOGLE_SERVICE_ACCOUNT_JSON }
}

/** purchases.subscriptionsv2.get: Play's current word on a purchase token.
 *  Throws `PlayApiError` carrying Play's status when Play refuses. */
export async function getSubscriptionV2(env: Env, purchaseToken: string, fetcher: typeof fetch = fetch): Promise<SubscriptionPurchaseV2> {
  const { packageName, serviceAccountJson } = configured(env)
  const token = await googleAccessToken(serviceAccountJson, ANDROID_PUBLISHER_SCOPE, fetcher)
  const url = `${PUBLISHER}/${encodeURIComponent(packageName)}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`
  const res = await fetcher(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new PlayApiError(`subscriptionsv2.get answered ${res.status}: ${(await res.text()).slice(0, 200)}`, res.status)
  const body = (await res.json()) as SubscriptionPurchaseV2
  if (!Array.isArray(body.lineItems)) body.lineItems = []
  return body
}

/** Play refunds and revokes a purchase left unacknowledged for three days. It
 *  refuses acknowledgement while the payment itself is still pending. */
export function needsAcknowledgement(sub: Pick<SubscriptionPurchaseV2, 'acknowledgementState' | 'subscriptionState'>): boolean {
  return sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' && sub.subscriptionState !== 'SUBSCRIPTION_STATE_PENDING'
}

/** purchases.subscriptions.acknowledge. Never throws: false means the app's own
 *  acknowledgement is still owed. A 4xx is a state answer (already acknowledged,
 *  or not acknowledgeable) and only logged. */
export async function acknowledge(env: Env, productId: string, purchaseToken: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  const short = `${purchaseToken.slice(0, 12)}…`
  try {
    const { packageName, serviceAccountJson } = configured(env)
    const token = await googleAccessToken(serviceAccountJson, ANDROID_PUBLISHER_SCOPE, fetcher)
    const url = `${PUBLISHER}/${encodeURIComponent(packageName)}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`
    const res = await fetcher(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}' })
    if (res.ok) {
      console.log(`revtile: acknowledged Play purchase ${short}`)
      return true
    }
    const text = (await res.text()).slice(0, 200)
    const log = res.status >= 500 ? console.error : console.warn
    log(`revtile: Play acknowledge answered ${res.status} for ${short}: ${text}`)
    return false
  } catch (err) {
    console.error(`revtile: Play acknowledge failed for ${short}`, err)
    return false
  }
}

/** True when Play holds the acknowledgement after this call. */
export async function ensureAcknowledged(env: Env, sub: SubscriptionPurchaseV2, purchaseToken: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED') return true
  const productId = sub.lineItems[0]?.productId
  if (!productId || !needsAcknowledgement(sub)) return false
  return acknowledge(env, productId, purchaseToken, fetcher)
}

export interface PubSubSubscriptionCheck {
  /** `ok`: it exists. `missing`: Pub/Sub says 404. `error`: unconfigured, unreadable or refused. */
  status: 'ok' | 'missing' | 'error'
  /** It pushes somewhere (a pull subscription delivers nothing to RevTile). */
  hasPushConfig: boolean
  pushEndpoint: string | null
  /** Pub/Sub deletes a subscription with an expiration policy after that much
   *  inactivity; a quiet app loses its pipe. Null when it never expires. */
  expirationTtl: string | null
  detail: string
}

/** Reads `GOOGLE_PUBSUB_SUBSCRIPTION` (`projects/<p>/subscriptions/<s>`, or a
 *  bare name in the service account's project) for the reconcile's pipe check. */
export async function getPubSubSubscription(env: Env, fetcher: typeof fetch = fetch): Promise<PubSubSubscriptionCheck> {
  const none = { hasPushConfig: false, pushEndpoint: null, expirationTtl: null }
  const raw = env.GOOGLE_PUBSUB_SUBSCRIPTION
  const json = env.GOOGLE_SERVICE_ACCOUNT_JSON
  if (!raw || !json) return { status: 'error', ...none, detail: 'GOOGLE_PUBSUB_SUBSCRIPTION or GOOGLE_SERVICE_ACCOUNT_JSON is not set' }
  try {
    let name = raw
    if (!raw.startsWith('projects/')) {
      const project = parseServiceAccount(json).project_id
      if (!project) return { status: 'error', ...none, detail: `${raw} names no project and the service account carries no project_id` }
      name = `projects/${project}/subscriptions/${raw}`
    }
    const token = await googleAccessToken(json, PUBSUB_SCOPE, fetcher)
    const res = await fetcher(`https://pubsub.googleapis.com/v1/${name}`, { headers: { Authorization: `Bearer ${token}` } })
    if (res.status === 404) return { status: 'missing', ...none, detail: `${name} does not exist` }
    if (!res.ok) {
      const why = res.status === 403 ? ' (the service account needs roles/pubsub.viewer)' : ''
      return { status: 'error', ...none, detail: `GET ${name} answered ${res.status}${why}: ${(await res.text()).slice(0, 200)}` }
    }
    const body = (await res.json()) as { pushConfig?: { pushEndpoint?: string }; expirationPolicy?: { ttl?: string } }
    const pushEndpoint = body.pushConfig?.pushEndpoint || null
    const expirationTtl = body.expirationPolicy?.ttl || null
    const detail = `${name} ${pushEndpoint ? `pushes to ${pushEndpoint}` : 'has no push endpoint'}${expirationTtl ? `, expires after ${expirationTtl} idle` : ''}`
    return { status: 'ok', hasPushConfig: pushEndpoint !== null, pushEndpoint, expirationTtl, detail }
  } catch (err) {
    return { status: 'error', ...none, detail: `GET ${raw} failed: ${String(err)}` }
  }
}
