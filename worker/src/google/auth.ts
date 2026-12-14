/** Google service-account auth: a signed JWT assertion exchanged for an OAuth2
 *  access token (RFC 7523 JWT bearer flow), WebCrypto only, no libraries. */

export const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
/** Pub/Sub read, for the reconcile's check that the push subscription still exists
 *  (the service account needs roles/pubsub.viewer on its project). */
export const PUBSUB_SCOPE = 'https://www.googleapis.com/auth/pubsub'
export const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token'

export interface ServiceAccountKey {
  client_email: string
  private_key: string
  token_uri?: string
  project_id?: string
}

export function parseServiceAccount(json: string): ServiceAccountKey {
  const parsed: unknown = JSON.parse(json)
  if (typeof parsed !== 'object' || parsed === null) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not a JSON object')
  const o = parsed as Record<string, unknown>
  if (typeof o.client_email !== 'string' || typeof o.private_key !== 'string') {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON lacks client_email or private_key')
  }
  return {
    client_email: o.client_email,
    private_key: o.private_key,
    token_uri: typeof o.token_uri === 'string' ? o.token_uri : undefined,
    project_id: typeof o.project_id === 'string' ? o.project_id : undefined,
  }
}

export function base64url(input: string | ArrayBuffer | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input instanceof Uint8Array ? input : new Uint8Array(input)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64urlDecode(input: string): Uint8Array<ArrayBuffer> {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

function pemToPkcs8(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----/g, '').replace(/\\n|\s+/g, '')
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
}

/** Signs the JWT assertion the token endpoint exchanges. Exported for tests. */
export async function signAssertion(key: ServiceAccountKey, scope: string, nowMs: number): Promise<string> {
  const now = Math.floor(nowMs / 1000)
  const header = { alg: 'RS256', typ: 'JWT' }
  const claims = { iss: key.client_email, scope, aud: key.token_uri ?? DEFAULT_TOKEN_URI, iat: now, exp: now + 3600 }
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`
  const cryptoKey = await crypto.subtle.importKey('pkcs8', pemToPkcs8(key.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(signingInput))
  return `${signingInput}.${base64url(signature)}`
}

/** Access tokens last an hour; one isolate reuses them until a minute before. */
const tokenCache = new Map<string, { token: string; expiresAtMs: number }>()

export async function googleAccessToken(
  serviceAccountJson: string,
  scope: string = ANDROID_PUBLISHER_SCOPE,
  fetcher: typeof fetch = fetch,
  nowMs: number = Date.now(),
): Promise<string> {
  const key = parseServiceAccount(serviceAccountJson)
  const cacheKey = `${key.client_email} ${scope}`
  const cached = tokenCache.get(cacheKey)
  if (cached && cached.expiresAtMs > nowMs) return cached.token

  const assertion = await signAssertion(key, scope, nowMs)
  const res = await fetcher(key.token_uri ?? DEFAULT_TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${assertion}`,
  })
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status}): ${(await res.text()).slice(0, 200)}`)
  const data = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) throw new Error('Google token exchange answered without an access_token')
  const lifetimeS = typeof data.expires_in === 'number' ? data.expires_in : 3600
  tokenCache.set(cacheKey, { token: data.access_token, expiresAtMs: nowMs + Math.max(0, lifetimeS - 60) * 1000 })
  return data.access_token
}
