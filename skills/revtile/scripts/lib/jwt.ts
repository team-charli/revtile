/** Minimal JWT signing for the setup scripts, WebCrypto only, so the scripts
 *  run from the installed plugin with no dependencies. */

function b64url(bytes: Uint8Array | string): string {
  const buf = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
  let s = ''
  for (const b of buf) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function pemBody(pem: string): Uint8Array {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
}

export async function signJwt(
  alg: 'RS256' | 'ES256',
  privateKeyPem: string,
  header: Record<string, unknown>,
  claims: Record<string, unknown>,
): Promise<string> {
  const algo = alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' }
  const key = await crypto.subtle.importKey('pkcs8', pemBody(privateKeyPem), algo, false, ['sign'])
  const input = `${b64url(JSON.stringify({ ...header, alg, typ: 'JWT' }))}.${b64url(JSON.stringify(claims))}`
  const sig = await crypto.subtle.sign(alg === 'RS256' ? algo : { name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}

export interface ServiceAccount {
  client_email: string
  private_key: string
  project_id?: string
  token_uri?: string
}

/** A Google OAuth access token for a service account and scope. */
export async function googleAccessToken(sa: ServiceAccount, scope: string, fetcher: typeof fetch = fetch): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const aud = sa.token_uri ?? 'https://oauth2.googleapis.com/token'
  const assertion = await signJwt('RS256', sa.private_key, {}, { iss: sa.client_email, scope, aud, iat: now, exp: now + 3600 })
  const res = await fetcher(aud, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!res.ok) throw new Error(`Google token exchange answered ${res.status}: ${await res.text()}`)
  const json = (await res.json()) as { access_token?: string }
  if (!json.access_token) throw new Error('Google token exchange returned no access_token')
  return json.access_token
}

/** An App Store Server API token (In-App Purchase key). */
export async function appleServerToken(issuerId: string, keyId: string, privateKeyPem: string, bundleId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  return signJwt('ES256', privateKeyPem, { kid: keyId }, { iss: issuerId, iat: now, exp: now + 1800, aud: 'appstoreconnect-v1', bid: bundleId })
}
