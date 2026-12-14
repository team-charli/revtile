import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  APPLE_INTERMEDIATE_MARKER_OID,
  APPLE_ROOT_CA_G3_BASE64,
  decodeJWSPayload,
  extractSPKIFromCert,
  parseCertificate,
  verifyAppleJWS,
  verifyCertSignature,
} from '../src/apple/jws'
import { appleServerApiToken, getSubscriptionStatuses, getTestNotificationStatus, requestTestNotification } from '../src/apple/server-api'
import { isPaying } from '../src/entitlement'
import { createApp } from '../src/index'
import { d1Store } from '../src/store'
import { APPLE_ROOT_CA_G3_DER_B64, APPLE_WWDR_G6_DER_B64, derFromB64 } from './fixtures/apple-certs'
import {
  TEST_INTERMEDIATE_DER_B64,
  TEST_LEAF_DER_B64,
  TEST_LEAF_NO_OID_DER_B64,
  TEST_LEAF_NO_OID_PKCS8_B64,
  TEST_LEAF_PKCS8_B64,
  TEST_ROOT_DER_B64,
} from './fixtures/apple-test-chain/chain'

const BUNDLE = 'com.example.revtile'
const NOW = Date.parse('2026-12-14T00:00:00Z')
const DAY = 86_400_000
const ROOT = derFromB64(TEST_ROOT_DER_B64)
const appleEnv = { ...env, APPLE_BUNDLE_ID: BUNDLE }

// --- signing helpers ---------------------------------------------------------

function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const part = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)))

async function keyPair(): Promise<CryptoKeyPair> {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  if (!('privateKey' in k)) throw new Error('expected a key pair')
  return k
}

async function importSigner(pkcs8B64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('pkcs8', derFromB64(pkcs8B64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
}

async function sign(payload: unknown, o: { key?: CryptoKey; leaf?: string } = {}): Promise<string> {
  const key = o.key ?? (await importSigner(TEST_LEAF_PKCS8_B64))
  const input = `${part({ alg: 'ES256', x5c: [o.leaf ?? TEST_LEAF_DER_B64, TEST_INTERMEDIATE_DER_B64, TEST_ROOT_DER_B64] })}.${part(payload)}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}

function tx(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    transactionId: '2000000001',
    originalTransactionId: '2000000001',
    bundleId: BUNDLE,
    productId: 'pro_annual',
    type: 'Auto-Renewable Subscription',
    environment: 'Production',
    purchaseDate: NOW - DAY,
    originalPurchaseDate: NOW - DAY,
    expiresDate: NOW + 364 * DAY,
    signedDate: NOW,
    price: 59990,
    currency: 'USD',
    appAccountToken: '7c8e6c4e-1f7a-4b54-9a0e-6f2d0c9d4a11',
    inAppOwnershipType: 'PURCHASED',
    ...over,
  }
}
function renewal(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    originalTransactionId: '2000000001',
    productId: 'pro_annual',
    autoRenewProductId: 'pro_annual',
    autoRenewStatus: 1,
    environment: 'Production',
    renewalPrice: 59990,
    currency: 'USD',
    signedDate: NOW,
    ...over,
  }
}

async function notification(
  type: string,
  subtype: string | undefined,
  o: { tx?: Record<string, unknown>; renewal?: Record<string, unknown> | null; bundleId?: string; uuid?: string; signedDate?: number } = {},
): Promise<string> {
  const t = o.tx ?? tx()
  const r = o.renewal === undefined ? renewal() : o.renewal
  return sign({
    notificationType: type,
    ...(subtype ? { subtype } : {}),
    notificationUUID: o.uuid ?? crypto.randomUUID(),
    version: '2.0',
    signedDate: o.signedDate ?? NOW,
    data: {
      appAppleId: 1234567890,
      bundleId: o.bundleId ?? BUNDLE,
      bundleVersion: '1',
      environment: t.environment,
      signedTransactionInfo: await sign(t),
      ...(r ? { signedRenewalInfo: await sign(r) } : {}),
      status: 1,
    },
  })
}

// --- the app ------------------------------------------------------------------

const app = createApp({ appleTrustAnchorDer: ROOT, now: () => NOW })

async function post(path: string, body: unknown, e: typeof appleEnv | typeof env = appleEnv, a = app, auth?: string): Promise<Response> {
  const ctx = createExecutionContext()
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) }
  const res = await a.request(`https://revtile.test${path}`, { method: 'POST', headers, body: JSON.stringify(body) }, e, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
const notify = (signedPayload: string, a = app) => post('/apple/notifications', { signedPayload }, appleEnv, a)

async function count(table: 'events' | 'subscriptions'): Promise<number> {
  return (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())?.n ?? -1
}
async function eventTypes(): Promise<string[]> {
  const { results } = await env.DB.prepare('SELECT type FROM events ORDER BY occurred_at, received_at').all<{ type: string }>()
  return results.map((r) => r.type)
}
const row = () => d1Store(env.DB).bySubscriptionRef('apple', '2000000001')

beforeEach(async () => {
  await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
})

describe('POST /apple/notifications', () => {
  it('answers 404 while Apple is not configured', async () => {
    const res = await post('/apple/notifications', { signedPayload: await notification('SUBSCRIBED', 'INITIAL_BUY') }, env)
    expect(res.status).toBe(404)
  })

  it('records SUBSCRIBED/INITIAL_BUY as a started, active, priced row', async () => {
    const res = await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    expect(res.status).toBe(200)
    const s = await row()
    expect(s).toMatchObject({
      status: 'active',
      priceMicros: 59_990_000,
      currency: 'USD',
      productId: 'pro_annual',
      environment: 'production',
      userId: '7c8e6c4e-1f7a-4b54-9a0e-6f2d0c9d4a11',
      autoRenew: true,
      periodEnd: '2027-12-13T00:00:00Z',
    })
    const e = await env.DB.prepare('SELECT type, store_type, price_micros, currency FROM events').first()
    expect(e).toEqual({ type: 'started', store_type: 'SUBSCRIBED/INITIAL_BUY', price_micros: 59_990_000, currency: 'USD' })
  })

  it('answers a resent notification 200 and writes nothing twice', async () => {
    const payload = await notification('SUBSCRIBED', 'INITIAL_BUY')
    expect((await notify(payload)).status).toBe(200)
    const again = await notify(payload)
    expect(again.status).toBe(200)
    expect(await again.json()).toEqual({ received: true, duplicate: true })
    expect(await count('events')).toBe(1)
    expect(await count('subscriptions')).toBe(1)
  })

  it('keeps an auto-renew-disabled subscription paying until its period ends', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    const res = await notify(await notification('DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_DISABLED', { renewal: renewal({ autoRenewStatus: 0 }) }))
    expect(res.status).toBe(200)
    const s = await row()
    expect(s).toMatchObject({ status: 'active', autoRenew: false })
    expect(s && isPaying(s, NOW)).toBe(true)
    expect(s && isPaying(s, NOW + 365 * DAY)).toBe(false)
    expect(await eventTypes()).toEqual(['started', 'canceled'])
    await notify(await notification('DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_ENABLED'))
    expect((await row())?.autoRenew).toBe(true)
    expect(await eventTypes()).toEqual(['started', 'canceled', 'uncanceled'])
  })

  it('marks a refunded subscription refunded and not paying', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    const res = await notify(await notification('REFUND', undefined, { tx: tx({ revocationDate: NOW, revocationReason: 0 }) }))
    expect(res.status).toBe(200)
    const s = await row()
    expect(s?.status).toBe('refunded')
    expect(s && isPaying(s, NOW)).toBe(false)
    expect(await eventTypes()).toEqual(['started', 'refunded'])
  })

  it('keeps a refunded subscription refunded when a late renewal-status notification for the same period arrives', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    await notify(await notification('REFUND', undefined, { tx: tx({ revocationDate: NOW, revocationReason: 0 }), renewal: renewal({ autoRenewStatus: 0 }) }))
    const late = await notify(await notification('DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_ENABLED', { signedDate: NOW + 60_000 }))
    expect(late.status).toBe(200)
    const s = await row()
    expect(s).toMatchObject({ status: 'refunded', autoRenew: false, graceUntil: null })
    expect(s && isPaying(s, NOW)).toBe(false)
    expect(await eventTypes()).toEqual(['started', 'refunded', 'uncanceled'])
  })

  it('brings a refunded subscription back to paying when Apple reverses the refund', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    await notify(await notification('REFUND', undefined, { tx: tx({ revocationDate: NOW, revocationReason: 0 }) }))
    expect((await row())?.status).toBe('refunded')
    const res = await notify(await notification('REFUND_REVERSED', undefined, { signedDate: NOW + 60_000 }))
    expect(res.status).toBe(200)
    const s = await row()
    expect(s).toMatchObject({ status: 'active', autoRenew: true, periodEnd: '2027-12-13T00:00:00Z' })
    expect(s && isPaying(s, NOW)).toBe(true)
    expect(await eventTypes()).toEqual(['started', 'refunded', 'recovered'])
  })

  it('marks an expiry expired', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    await notify(await notification('EXPIRED', 'VOLUNTARY'))
    expect((await row())?.status).toBe('expired')
    expect(await eventTypes()).toEqual(['started', 'expired'])
  })

  it('records a failed renewal in the grace period as grace, paying until grace ends', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { tx: tx({ expiresDate: NOW - DAY / 2 }) }))
    await notify(await notification('DID_FAIL_TO_RENEW', 'GRACE_PERIOD', {
      tx: tx({ expiresDate: NOW - DAY / 2 }),
      renewal: renewal({ isInBillingRetryPeriod: true, gracePeriodExpiresDate: NOW + 6 * DAY }),
    }))
    const s = await row()
    expect(s).toMatchObject({ status: 'grace', graceUntil: '2026-12-20T00:00:00Z' })
    expect(s && isPaying(s, NOW)).toBe(true)
    await notify(await notification('DID_FAIL_TO_RENEW', undefined, { tx: tx({ expiresDate: NOW - DAY / 2 }), renewal: renewal({ isInBillingRetryPeriod: true }) }))
    expect((await row())?.status).toBe('past_due')
  })

  it('records a free trial as trialing, then its first paid renewal as converted', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', {
      tx: tx({ price: 0, offerType: 1, offerDiscountType: 'FREE_TRIAL', expiresDate: NOW + 6 * DAY }),
    }))
    const trial = await row()
    expect(trial).toMatchObject({ status: 'trialing', priceMicros: 59_990_000 })
    expect(trial && isPaying(trial, NOW)).toBe(true)
    await notify(await notification('DID_RENEW', undefined, {
      tx: tx({ transactionId: '2000000002', purchaseDate: NOW + 6 * DAY, expiresDate: NOW + 371 * DAY }),
    }))
    expect((await row())?.status).toBe('active')
    expect(await eventTypes()).toEqual(['trial_started', 'converted'])
    await notify(await notification('DID_RENEW', undefined, {
      tx: tx({ transactionId: '2000000003', purchaseDate: NOW + 371 * DAY, expiresDate: NOW + 736 * DAY }),
    }))
    expect(await eventTypes()).toEqual(['trial_started', 'converted', 'renewed'])
  })

  it('stores a sandbox notification as sandbox and never counts it as paying', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { tx: tx({ environment: 'Sandbox' }) }))
    const s = await row()
    expect(s?.environment).toBe('sandbox')
    expect(s && isPaying(s, NOW)).toBe(false)
  })

  it('keeps a purchase without an appAccountToken, with no user', async () => {
    const t = tx()
    delete t.appAccountToken
    expect((await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { tx: t }))).status).toBe(200)
    const r = await env.DB.prepare('SELECT user_id FROM subscriptions').first<{ user_id: string | null }>()
    expect(r).toEqual({ user_id: null })
  })

  it('answers 200 and writes nothing for TEST and for types RevTile does not record', async () => {
    const test = await sign({ notificationType: 'TEST', notificationUUID: crypto.randomUUID(), signedDate: NOW, data: { bundleId: BUNDLE, environment: 'Sandbox' } })
    expect((await notify(test)).status).toBe(200)
    expect((await notify(await notification('PRICE_INCREASE', 'PENDING'))).status).toBe(200)
    expect((await notify(await notification('DID_CHANGE_RENEWAL_PREF', 'DOWNGRADE'))).status).toBe(200)
    expect(await count('subscriptions')).toBe(0)
    expect(await count('events')).toBe(0)
  })

  it('marks the Apple pipe seen on a TEST notification and writes no event', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const test = await sign({ notificationType: 'TEST', notificationUUID: crypto.randomUUID(), signedDate: NOW, data: { bundleId: BUNDLE, environment: 'Sandbox' } })
    expect((await notify(test)).status).toBe(200)
    expect(await env.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen').all()).toMatchObject({ results: [{ store: 'apple', last_seen_at: '2026-12-14T00:00:00Z', last_kind: 'TEST' }] })
    expect(await count('events')).toBe(0)
    expect(await count('subscriptions')).toBe(0)
  })

  it('does not mark the pipe seen for a notification that fails verification', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const stranger = await keyPair()
    const forged = await sign({ notificationType: 'TEST', notificationUUID: 'f', signedDate: NOW, data: { bundleId: BUNDLE } }, { key: stranger.privateKey })
    expect((await notify(forged)).status).toBe(401)
    expect((await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { bundleId: 'com.other.app' }))).status).toBe(401)
    expect(await env.DB.prepare('SELECT count(*) AS n FROM pipe_seen').first<{ n: number }>()).toEqual({ n: 0 })
  })

  it('answers a verified notification with no data (a SUMMARY) 200, writing only pipe_seen', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const summary = await sign({
      notificationType: 'RENEWAL_EXTENSION', subtype: 'SUMMARY', notificationUUID: crypto.randomUUID(), version: '2.0', signedDate: NOW,
      summary: { requestIdentifier: 'r1', environment: 'Production', appAppleId: 1234567890, bundleId: BUNDLE, productId: 'pro_annual', succeededCount: 1, failedCount: 0 },
    })
    const res = await notify(summary)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true })
    expect(await env.DB.prepare('SELECT store, last_kind FROM pipe_seen').all()).toMatchObject({ results: [{ store: 'apple', last_kind: 'RENEWAL_EXTENSION/SUMMARY' }] })
    expect(await count('events')).toBe(0)
    expect(await count('subscriptions')).toBe(0)
  })

  it('refuses a payload signed by a key outside the chain, with nothing written', async () => {
    const stranger = await keyPair()
    const forged = await sign({ notificationType: 'SUBSCRIBED', subtype: 'INITIAL_BUY', notificationUUID: 'x', signedDate: NOW, data: { bundleId: BUNDLE, signedTransactionInfo: await sign(tx()) } }, { key: stranger.privateKey })
    expect((await notify(forged)).status).toBe(401)
    expect(await count('subscriptions')).toBe(0)
    expect(await count('events')).toBe(0)
  })

  it('refuses a forged inner transaction, a tampered payload, and an unsigned body', async () => {
    const stranger = await keyPair()
    const badInner = await sign({ notificationType: 'SUBSCRIBED', subtype: 'INITIAL_BUY', notificationUUID: 'x', signedDate: NOW, data: { bundleId: BUNDLE, signedTransactionInfo: await sign(tx(), { key: stranger.privateKey }) } })
    expect((await notify(badInner)).status).toBe(401)

    const [h, , s] = (await notification('SUBSCRIBED', 'INITIAL_BUY')).split('.')
    const tampered = `${h}.${part({ notificationType: 'REFUND', notificationUUID: 'y', signedDate: NOW, data: { bundleId: BUNDLE } })}.${s}`
    expect((await notify(tampered)).status).toBe(401)

    expect((await post('/apple/notifications', {})).status).toBe(401)
    expect((await post('/apple/notifications', 'not json')).status).toBe(401)
    expect(await count('subscriptions')).toBe(0)
  })

  it('refuses a leaf certificate without Apple\'s App Store marker', async () => {
    const key = await importSigner(TEST_LEAF_NO_OID_PKCS8_B64)
    const payload = await sign({ notificationType: 'TEST', notificationUUID: 'z', signedDate: NOW, data: { bundleId: BUNDLE } }, { key, leaf: TEST_LEAF_NO_OID_DER_B64 })
    expect((await notify(payload)).status).toBe(401)
  })

  it('refuses the test chain when the anchor is Apple Root CA - G3', async () => {
    const production = createApp({ now: () => NOW })
    expect((await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'), production)).status).toBe(401)
    expect(await count('subscriptions')).toBe(0)
  })

  it('refuses another app\'s bundle id, in the notification or the transaction', async () => {
    expect((await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { bundleId: 'com.other.app' }))).status).toBe(401)
    expect((await notify(await notification('SUBSCRIBED', 'INITIAL_BUY', { tx: tx({ bundleId: 'com.other.app' }) }))).status).toBe(401)
    expect(await count('subscriptions')).toBe(0)
  })
})

describe('POST /apple/verify', () => {
  it('records the signed transaction for the user the developer\'s server names', async () => {
    const t = tx()
    delete t.appAccountToken
    const res = await post('/apple/verify', { signedTransaction: await sign(t), userId: 'user-42' }, appleEnv, app, 'test-entitlement-token')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ paying: true, access: true, status: 'active', productId: 'pro_annual', until: '2027-12-13T00:00:00Z', environment: 'production', duplicate: false })
    expect((await row())?.userId).toBe('user-42')
    expect(await eventTypes()).toEqual(['started'])
  })

  it('from the device (no server token) a claimed user id binds nothing: only the store\'s account token does', async () => {
    const t = tx()
    delete t.appAccountToken
    expect((await post('/apple/verify', { signedTransaction: await sign(t), userId: 'user-42' })).status).toBe(200)
    expect((await row())?.userId).toBeNull()
  })

  it('a purchase whose account token belongs to another user answers 409 and binds nothing', async () => {
    const issue = async (userId: string) => {
      const ctx = createExecutionContext()
      const r = await app.request('https://revtile.test/accounts/token', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-entitlement-token' }, body: JSON.stringify({ userId }) }, appleEnv, ctx)
      await waitOnExecutionContext(ctx)
      return ((await r.json()) as { appAccountToken: string }).appAccountToken
    }
    const alices = await issue('alice')
    await issue('bob')
    const signed = await sign(tx({ appAccountToken: alices }))
    const asBob = await post('/apple/verify', { signedTransaction: signed, userId: 'bob' }, appleEnv, app, 'test-entitlement-token')
    expect(asBob.status).toBe(409)
    expect(await asBob.json()).toEqual({ error: 'belongs_to_another_account' })
    const asAlice = await post('/apple/verify', { signedTransaction: signed, userId: 'alice' }, appleEnv, app, 'test-entitlement-token')
    expect(asAlice.status).toBe(200)
    expect(await asAlice.json()).toMatchObject({ paying: true, access: true })
  })

  it('a wrong server token is refused outright', async () => {
    expect((await post('/apple/verify', { signedTransaction: await sign(tx()), userId: 'x' }, appleEnv, app, 'not-the-token')).status).toBe(401)
  })

  it('lands once when the app and the notification report the same purchase', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    const res = await post('/apple/verify', { signedTransaction: await sign(tx()) })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ paying: true, duplicate: true })
    expect(await eventTypes()).toEqual(['started'])
  })

  it('leaves the row alone when the app replays an old, lapsed transaction', async () => {
    await notify(await notification('SUBSCRIBED', 'INITIAL_BUY'))
    const old = tx({ transactionId: '1999999999', purchaseDate: NOW - 400 * DAY, expiresDate: NOW - 35 * DAY })
    const res = await post('/apple/verify', { signedTransaction: await sign(old) })
    expect(res.status).toBe(200)
    expect((await row())?.status).toBe('active')
    expect(await eventTypes()).toEqual(['started'])
  })

  it('refuses a forged or missing transaction, with nothing written', async () => {
    const stranger = await keyPair()
    expect((await post('/apple/verify', { signedTransaction: await sign(tx(), { key: stranger.privateKey }) })).status).toBe(401)
    expect((await post('/apple/verify', { userId: 'u' })).status).toBe(401)
    expect((await post('/apple/verify', { signedTransaction: await sign(tx({ bundleId: 'com.other.app' })) })).status).toBe(401)
    expect(await count('subscriptions')).toBe(0)
  })
})

describe('verifyAppleJWS', () => {
  it('returns the payload of a chain-valid JWS', async () => {
    expect(await verifyAppleJWS(await sign(tx()), ROOT)).toMatchObject({ transactionId: '2000000001' })
  })
  it('refuses a JWS signed outside the certificates\' validity', async () => {
    await expect(verifyAppleJWS(await sign(tx({ signedDate: Date.parse('2019-06-01T00:00:00Z') })), ROOT)).rejects.toThrow(/not valid/)
  })
  it('refuses a chain that is not exactly leaf, intermediate, root', async () => {
    const key = await importSigner(TEST_LEAF_PKCS8_B64)
    const input = `${part({ alg: 'ES256', x5c: [TEST_LEAF_DER_B64, TEST_ROOT_DER_B64] })}.${part(tx())}`
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
    await expect(verifyAppleJWS(`${input}.${b64url(new Uint8Array(sig))}`, ROOT)).rejects.toThrow(/exactly 3/)
  })
  it('decodes a payload without verifying it', () => {
    expect(decodeJWSPayload(`${part({ alg: 'none' })}.${part({ a: 'é' })}.x`)).toEqual({ a: 'é' })
    expect(() => decodeJWSPayload('only.two')).toThrow('Invalid JWS format')
  })
})

// Apple's real, public certificates: the one path a test-chain JWS can never
// exercise. Pins the DER walk and the signature conversion against G6 → G3
// (P-384 / SHA-384), the chain every StoreKit and notification JWS takes.
describe('Apple certificate chain (real G6 to G3)', () => {
  const root = derFromB64(APPLE_ROOT_CA_G3_DER_B64)
  const g6 = derFromB64(APPLE_WWDR_G6_DER_B64)

  it('fixture root equals the embedded trust anchor', () => {
    expect(APPLE_ROOT_CA_G3_DER_B64).toBe(APPLE_ROOT_CA_G3_BASE64)
  })

  it('extracts an importable P-384 SPKI from both certificates', async () => {
    for (const der of [root, g6]) {
      const spki = extractSPKIFromCert(der)
      expect(spki[0]).toBe(0x30)
      const key = await crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-384' }, false, ['verify'])
      expect(key.type).toBe('public')
    }
  })

  it('verifies G6 was signed by G3, and G3 by itself', async () => {
    await expect(verifyCertSignature(g6, root)).resolves.toBe(true)
    await expect(verifyCertSignature(root, root)).resolves.toBe(true)
  })

  it('rejects the chain in the wrong direction', async () => {
    await expect(verifyCertSignature(root, g6)).resolves.toBe(false)
  })

  it('finds Apple\'s intermediate marker on G6', () => {
    expect(parseCertificate(g6).extensions.has(APPLE_INTERMEDIATE_MARKER_OID)).toBe(true)
  })

  it('embeds the 583-byte Apple Root CA - G3 Apple publishes', async () => {
    expect(APPLE_ROOT_CA_G3_BASE64.length % 4).toBe(0)
    const der = derFromB64(APPLE_ROOT_CA_G3_BASE64)
    expect(der.length).toBe(583)
    const digest = await crypto.subtle.digest('SHA-256', der)
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe('63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179')
  })
})

// --- App Store Server API -------------------------------------------------------

describe('App Store Server API', () => {
  async function apiEnv() {
    const pair = await keyPair()
    const exported = await crypto.subtle.exportKey('pkcs8', pair.privateKey)
    if (!(exported instanceof ArrayBuffer)) throw new Error('expected PKCS8 bytes')
    const pkcs8 = new Uint8Array(exported)
    let bin = ''
    for (const b of pkcs8) bin += String.fromCharCode(b)
    const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(bin).replace(/(.{64})/g, '$1\n')}\n-----END PRIVATE KEY-----\n`
    return {
      e: { ...appleEnv, APPLE_KEY_ID: 'KEY123', APPLE_ISSUER_ID: '57246542-96fe-1a63-e053-0824d011072a', APPLE_PRIVATE_KEY: pem },
      publicKey: pair.publicKey,
    }
  }

  function stub(answer: unknown) {
    const calls: { url: string; method: string; auth: string | null }[] = []
    const fetcher: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      calls.push({ url, method: init?.method ?? 'GET', auth: new Headers(init?.headers).get('Authorization') })
      return Response.json(answer)
    }
    return { calls, fetcher }
  }

  it('signs an ES256 token for the App Store Server API', async () => {
    const { e, publicKey } = await apiEnv()
    const token = await appleServerApiToken(e, NOW)
    const [h = '', p = '', s = ''] = token.split('.')
    expect(decodeJWSPayload(`${p}.${h}.x`)).toEqual({ alg: 'ES256', kid: 'KEY123', typ: 'JWT' })
    const claims = decodeJWSPayload(token)
    expect(claims).toEqual({ iss: '57246542-96fe-1a63-e053-0824d011072a', iat: NOW / 1000, exp: NOW / 1000 + 1200, aud: 'appstoreconnect-v1', bid: BUNDLE })
    expect(Number(claims.exp) - Number(claims.iat)).toBeLessThanOrEqual(3600)
    const sig = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0))
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, sig, new TextEncoder().encode(`${h}.${p}`))).toBe(true)
  })

  it('reads subscription statuses from production or sandbox and verifies what comes back', async () => {
    const { e } = await apiEnv()
    const signedTransactionInfo = await sign(tx())
    const answer = { environment: 'Production', bundleId: BUNDLE, data: [{ subscriptionGroupIdentifier: '1', lastTransactions: [{ originalTransactionId: '2000000001', status: 1, signedTransactionInfo, signedRenewalInfo: await sign(renewal()) }] }] }
    const prod = stub(answer)
    const result = await getSubscriptionStatuses(e, '2000000001', false, prod.fetcher, ROOT)
    expect(prod.calls).toEqual([{ url: 'https://api.storekit.itunes.apple.com/inApps/v1/subscriptions/2000000001', method: 'GET', auth: expect.stringMatching(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/) }])
    expect(result).toMatchObject({ status: 1, transaction: { transactionId: '2000000001', price: 59990 }, renewal: { autoRenewStatus: 1 }, signedTransactionInfo })

    const sandbox = stub(answer)
    await getSubscriptionStatuses(e, '2000000001', true, sandbox.fetcher, ROOT)
    expect(sandbox.calls[0]?.url).toBe('https://api.storekit-sandbox.itunes.apple.com/inApps/v1/subscriptions/2000000001')

    await expect(getSubscriptionStatuses(e, '2000000001', false, stub(answer).fetcher)).rejects.toThrow(/trust anchor/)
    expect(await getSubscriptionStatuses(e, 'unknown', false, stub(answer).fetcher, ROOT)).toBeNull()
  })

  it('requests a test notification and reads it back', async () => {
    const { e } = await apiEnv()
    const req = stub({ testNotificationToken: 'tok-1' })
    expect(await requestTestNotification(e, true, req.fetcher)).toBe('tok-1')
    expect(req.calls[0]).toMatchObject({ url: 'https://api.storekit-sandbox.itunes.apple.com/inApps/v1/notifications/test', method: 'POST' })

    const read = stub({ signedPayload: 'header.payload.sig', sendAttempts: [{ attemptDate: NOW, sendAttemptResult: 'SUCCESS' }] })
    expect(await getTestNotificationStatus(e, 'tok-1', false, read.fetcher)).toBe('header.payload.sig')
    expect(read.calls[0]).toMatchObject({ url: 'https://api.storekit.itunes.apple.com/inApps/v1/notifications/test/tok-1', method: 'GET' })
  })
})
