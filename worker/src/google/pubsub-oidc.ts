import type { Env } from '../env'
import { base64urlDecode } from './auth'

/** Verifies the OIDC token Pub/Sub attaches to every authenticated push:
 *  RS256 by one of Google's keys, issued by Google, for this Worker's audience,
 *  on behalf of the push service account the developer configured, unexpired. */

export type GoogleJwk = JsonWebKey & { kid?: string }
export interface JsonWebKeySet {
  keys: GoogleJwk[]
}

export const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])
const JWKS_TTL_MS = 10 * 60 * 1000
const CLOCK_SKEW_S = 60

/** An unknown kid re-reads Google's keys at most this often, so requests that
 *  carry made-up kids (no authentication needed to send one) cannot make the
 *  Worker fetch Google's certs on every request. */
const JWKS_REFETCH_MIN_MS = 60 * 1000

let jwksCache: { jwks: JsonWebKeySet; expiresAtMs: number } | null = null
let lastJwksFetchMs = Number.NEGATIVE_INFINITY

async function fetchGoogleJwks(fetcher: typeof fetch, nowMs: number, force: boolean): Promise<JsonWebKeySet> {
  if (jwksCache && (force ? nowMs - lastJwksFetchMs < JWKS_REFETCH_MIN_MS : jwksCache.expiresAtMs > nowMs)) return jwksCache.jwks
  lastJwksFetchMs = nowMs
  const res = await fetcher(GOOGLE_CERTS_URL)
  if (!res.ok) throw new Error(`Google certs answered ${res.status}`)
  const jwks = (await res.json()) as JsonWebKeySet
  if (!Array.isArray(jwks.keys)) throw new Error('Google certs carried no keys')
  jwksCache = { jwks, expiresAtMs: nowMs + JWKS_TTL_MS }
  return jwks
}

export class PubSubAuthError extends Error {
  override name = 'PubSubAuthError'
}

function decodeJson(part: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(new TextDecoder().decode(base64urlDecode(part)))
  if (typeof parsed !== 'object' || parsed === null) throw new PubSubAuthError('token part is not a JSON object')
  return parsed as Record<string, unknown>
}

export interface VerifyDeps {
  fetcher?: typeof fetch
  nowMs?: number
}

/** Throws (a `PubSubAuthError` naming the reason) unless the header carries a
 *  valid Pub/Sub push token. `jwks` replaces Google's keys, for tests. */
export async function verifyPubSubPush(authHeader: string | null, env: Env, jwks?: JsonWebKeySet, deps: VerifyDeps = {}): Promise<void> {
  const audience = env.GOOGLE_PUBSUB_AUDIENCE
  const pushAccount = env.GOOGLE_PUBSUB_SERVICE_ACCOUNT
  if (!audience || !pushAccount) throw new PubSubAuthError('GOOGLE_PUBSUB_AUDIENCE or GOOGLE_PUBSUB_SERVICE_ACCOUNT is not set')
  if (!authHeader || !authHeader.startsWith('Bearer ')) throw new PubSubAuthError('no bearer token')
  const token = authHeader.slice(7).trim()
  const parts = token.split('.')
  if (parts.length !== 3) throw new PubSubAuthError('not a JWT')
  const [h, p, s] = parts as [string, string, string]

  let header: Record<string, unknown>
  let claims: Record<string, unknown>
  try {
    header = decodeJson(h)
    claims = decodeJson(p)
  } catch {
    throw new PubSubAuthError('token does not decode')
  }
  if (header.alg !== 'RS256') throw new PubSubAuthError(`unexpected alg ${String(header.alg)}`)
  const kid = typeof header.kid === 'string' ? header.kid : null

  const fetcher = deps.fetcher ?? fetch
  const nowMs = deps.nowMs ?? Date.now()
  const pick = (set: JsonWebKeySet): GoogleJwk | undefined =>
    set.keys.find((k) => k.kty === 'RSA' && (kid === null || k.kid === kid))
  let jwk: GoogleJwk | undefined
  if (jwks) {
    jwk = pick(jwks)
  } else {
    jwk = pick(await fetchGoogleJwks(fetcher, nowMs, false))
    // Google rotates keys; an unknown kid earns a fresh read, at most one a minute.
    if (!jwk) jwk = pick(await fetchGoogleJwks(fetcher, nowMs, true))
  }
  if (!jwk || !jwk.n || !jwk.e) throw new PubSubAuthError(`no Google key for kid ${String(kid)}`)

  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  let signature: Uint8Array<ArrayBuffer>
  try {
    signature = base64urlDecode(s)
  } catch {
    throw new PubSubAuthError('signature does not decode')
  }
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, new TextEncoder().encode(`${h}.${p}`))
  if (!ok) throw new PubSubAuthError('bad signature')

  if (typeof claims.iss !== 'string' || !ISSUERS.has(claims.iss)) throw new PubSubAuthError(`unexpected issuer ${String(claims.iss)}`)
  const aud = claims.aud
  const audOk = typeof aud === 'string' ? aud === audience : Array.isArray(aud) && aud.includes(audience)
  if (!audOk) throw new PubSubAuthError('wrong audience')
  if (claims.email !== pushAccount) throw new PubSubAuthError('wrong service account')
  if (claims.email_verified !== true) throw new PubSubAuthError('email not verified')
  const nowS = Math.floor(nowMs / 1000)
  if (typeof claims.exp !== 'number' || claims.exp + CLOCK_SKEW_S < nowS) throw new PubSubAuthError('token expired')
  if (typeof claims.iat === 'number' && claims.iat - CLOCK_SKEW_S > nowS) throw new PubSubAuthError('token issued in the future')
}
