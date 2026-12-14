import type { Env } from '../env'
import { base64ToBytes, verifyAppleJWS } from './jws'
import { parseRenewal, parseTransaction, type AppleRenewalInfo, type AppleTransactionInfo } from './map'

/** The App Store Server API, with the developer's In-App Purchase key. */
export const APPLE_API_PRODUCTION = 'https://api.storekit.itunes.apple.com'
export const APPLE_API_SANDBOX = 'https://api.storekit-sandbox.itunes.apple.com'

/** Apple accepts tokens that live at most 60 minutes. */
const TOKEN_LIFETIME_SECONDS = 20 * 60

function base64url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const jsonPart = (value: unknown): string => base64url(new TextEncoder().encode(JSON.stringify(value)))

function pemBody(pem: string): Uint8Array {
  const body = pem.replace(/-----(BEGIN|END) [A-Z ]+-----/g, '').replace(/\\n/g, '').replace(/\s+/g, '')
  return base64ToBytes(body)
}

function need(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} is not set`)
  return value
}

/**
 * The bearer token for the App Store Server API: an ES256 JWT signed with the
 * In-App Purchase key (`APPLE_PRIVATE_KEY`, the .p8 file's PKCS8 PEM).
 */
export async function appleServerApiToken(env: Env, nowMs: number = Date.now()): Promise<string> {
  const keyDer = pemBody(need(env.APPLE_PRIVATE_KEY, 'APPLE_PRIVATE_KEY'))
  const keyBuf = new ArrayBuffer(keyDer.byteLength)
  new Uint8Array(keyBuf).set(keyDer)
  const key = await crypto.subtle.importKey('pkcs8', keyBuf, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const iat = Math.floor(nowMs / 1000)
  const header = { alg: 'ES256', kid: need(env.APPLE_KEY_ID, 'APPLE_KEY_ID'), typ: 'JWT' }
  const claims = {
    iss: need(env.APPLE_ISSUER_ID, 'APPLE_ISSUER_ID'),
    iat,
    exp: iat + TOKEN_LIFETIME_SECONDS,
    aud: 'appstoreconnect-v1',
    bid: need(env.APPLE_BUNDLE_ID, 'APPLE_BUNDLE_ID'),
  }
  const signingInput = `${jsonPart(header)}.${jsonPart(claims)}`
  // WebCrypto's ECDSA signature is raw r‖s, which is what JWS wants.
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(signingInput))
  return `${signingInput}.${base64url(new Uint8Array(sig))}`
}

async function call(env: Env, sandbox: boolean, method: 'GET' | 'POST', path: string, fetcher: typeof fetch, body?: unknown): Promise<unknown> {
  const url = `${sandbox ? APPLE_API_SANDBOX : APPLE_API_PRODUCTION}${path}`
  const headers: Record<string, string> = { Authorization: `Bearer ${await appleServerApiToken(env)}` }
  const init: RequestInit = { method, headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await fetcher(url, init)
  if (!res.ok) throw new Error(`App Store Server API ${method} ${path.replace(/\?.*$/, '')} answered ${res.status}`)
  return res.json()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export interface AppleSubscriptionStatus {
  /** 1 active, 2 expired, 3 billing retry, 4 grace period, 5 revoked. */
  status: number | null
  transaction: AppleTransactionInfo
  renewal: AppleRenewalInfo | null
  signedTransactionInfo: string
}

/**
 * `GET /inApps/v1/subscriptions/{originalTransactionId}`: the latest
 * transaction and renewal info of the subscription, both verified. Null when
 * Apple's answer carries no entry for it.
 */
export async function getSubscriptionStatuses(
  env: Env,
  originalTransactionId: string,
  sandbox: boolean,
  fetcher: typeof fetch = fetch,
  trustAnchorDer?: Uint8Array,
): Promise<AppleSubscriptionStatus | null> {
  const body = await call(env, sandbox, 'GET', `/inApps/v1/subscriptions/${encodeURIComponent(originalTransactionId)}`, fetcher)
  const groups = isRecord(body) && Array.isArray(body.data) ? body.data : []
  for (const group of groups) {
    const last = isRecord(group) && Array.isArray(group.lastTransactions) ? group.lastTransactions : []
    for (const item of last) {
      if (!isRecord(item) || item.originalTransactionId !== originalTransactionId) continue
      const signedTransactionInfo = item.signedTransactionInfo
      if (typeof signedTransactionInfo !== 'string') continue
      const transaction = parseTransaction(await verifyAppleJWS(signedTransactionInfo, trustAnchorDer))
      const renewal = typeof item.signedRenewalInfo === 'string' ? parseRenewal(await verifyAppleJWS(item.signedRenewalInfo, trustAnchorDer)) : null
      return { status: typeof item.status === 'number' ? item.status : null, transaction, renewal, signedTransactionInfo }
    }
  }
  return null
}

/** `POST /inApps/v1/notifications/test`: asks Apple to send a TEST notification
 *  to the configured URL. Returns the token to read the result with. */
export async function requestTestNotification(env: Env, sandbox: boolean, fetcher: typeof fetch = fetch): Promise<string> {
  const body = await call(env, sandbox, 'POST', '/inApps/v1/notifications/test', fetcher)
  if (!isRecord(body) || typeof body.testNotificationToken !== 'string') throw new Error('Apple answered without a testNotificationToken')
  return body.testNotificationToken
}

/** `GET /inApps/v1/notifications/test/{token}`: the TEST notification Apple
 *  sent, as the Apple-signed `signedPayload`. */
export async function getTestNotificationStatus(env: Env, token: string, sandbox: boolean, fetcher: typeof fetch = fetch): Promise<string> {
  const body = await call(env, sandbox, 'GET', `/inApps/v1/notifications/test/${encodeURIComponent(token)}`, fetcher)
  if (!isRecord(body) || typeof body.signedPayload !== 'string') throw new Error('Apple answered without a signedPayload')
  return body.signedPayload
}

export interface NotificationHistoryPage {
  /** Each notification's `signedPayload`, exactly as Apple delivered it. */
  signedPayloads: string[]
  /** The token for the next page; null on the last. */
  paginationToken: string | null
}

/** `POST /inApps/v1/notifications/history`: one page of the notifications Apple
 *  sent (or tried to send) between `startDate` and `endDate`, epoch milliseconds. */
export async function getNotificationHistory(
  env: Env,
  window: { startDate: number; endDate: number; paginationToken?: string | null },
  sandbox: boolean,
  fetcher: typeof fetch = fetch,
): Promise<NotificationHistoryPage> {
  const query = window.paginationToken ? `?paginationToken=${encodeURIComponent(window.paginationToken)}` : ''
  const body = await call(env, sandbox, 'POST', `/inApps/v1/notifications/history${query}`, fetcher, { startDate: window.startDate, endDate: window.endDate })
  if (!isRecord(body)) throw new Error('Apple answered the notification history with no object')
  const items = Array.isArray(body.notificationHistory) ? body.notificationHistory : []
  const signedPayloads = items.flatMap((item) => (isRecord(item) && typeof item.signedPayload === 'string' ? [item.signedPayload] : []))
  const more = body.hasMore === true && typeof body.paginationToken === 'string' && body.paginationToken !== ''
  return { signedPayloads, paginationToken: more ? String(body.paginationToken) : null }
}
