import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { base64url, base64urlDecode, googleAccessToken } from '../src/google/auth'
import { PLAY_NOTIFICATION, playChange, playMicros } from '../src/google/map'
import { getPubSubSubscription, type PlayLineItem, type SubscriptionPurchaseV2 } from '../src/google/play-api'
import { verifyPubSubPush, type JsonWebKeySet } from '../src/google/pubsub-oidc'
import { createApp } from '../src/index'

const PKG = 'com.example.app'
const AUD = 'https://revtile.test/google/rtdn'
const PUSH_SA = 'push@example.iam.gserviceaccount.com'
const NOW = Date.parse('2026-12-14T00:00:00Z')
const EVENT_TIME = Date.parse('2026-12-13T12:00:00Z')

async function rsaPair(): Promise<CryptoKeyPair> {
  const k = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )
  if (!('privateKey' in k)) throw new Error('expected a key pair')
  return k
}

async function exportJwk(key: CryptoKey): Promise<JsonWebKey> {
  const out = await crypto.subtle.exportKey('jwk', key)
  if (out instanceof ArrayBuffer) throw new Error('expected a JWK')
  return out
}

async function exportPem(key: CryptoKey): Promise<string> {
  const out = await crypto.subtle.exportKey('pkcs8', key)
  if (!(out instanceof ArrayBuffer)) throw new Error('expected DER')
  let binary = ''
  for (const b of new Uint8Array(out)) binary += String.fromCharCode(b)
  const lines = btoa(binary).match(/.{1,64}/g) ?? []
  return `-----BEGIN PRIVATE KEY-----\n${lines.join('\n')}\n-----END PRIVATE KEY-----\n`
}

let oidcKeys: CryptoKeyPair
let forgerKeys: CryptoKeyPair
let saKeys: CryptoKeyPair
let jwks: JsonWebKeySet
let serviceAccountJson: string

beforeAll(async () => {
  oidcKeys = await rsaPair()
  forgerKeys = await rsaPair()
  saKeys = await rsaPair()
  const pub = await exportJwk(oidcKeys.publicKey)
  const key = { ...pub, kid: 'test-kid', alg: 'RS256', use: 'sig' }
  jwks = { keys: [key] }
  serviceAccountJson = JSON.stringify({
    type: 'service_account',
    project_id: 'example-project',
    client_email: 'revtile@example-project.iam.gserviceaccount.com',
    private_key: await exportPem(saKeys.privateKey),
    token_uri: 'https://oauth2.googleapis.com/token',
  })
})

function googleEnv(over: Partial<Env> = {}): Env {
  return {
    ...env,
    GOOGLE_PLAY_PACKAGE_NAME: PKG,
    GOOGLE_SERVICE_ACCOUNT_JSON: serviceAccountJson,
    GOOGLE_PUBSUB_AUDIENCE: AUD,
    GOOGLE_PUBSUB_SERVICE_ACCOUNT: PUSH_SA,
    ...over,
  }
}

async function oidc(over: Record<string, unknown> = {}, key: CryptoKey = oidcKeys.privateKey, kid = 'test-kid'): Promise<string> {
  const header = { alg: 'RS256', kid, typ: 'JWT' }
  const claims = { iss: 'https://accounts.google.com', aud: AUD, email: PUSH_SA, email_verified: true, sub: '1170', iat: NOW / 1000, exp: NOW / 1000 + 3600, ...over }
  const input = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(input))
  return `Bearer ${input}.${base64url(sig)}`
}

function purchase(over: Partial<SubscriptionPurchaseV2> = {}, item: Partial<PlayLineItem> = {}): SubscriptionPurchaseV2 {
  return {
    kind: 'androidpublisher#subscriptionPurchaseV2',
    regionCode: 'US',
    startTime: '2026-12-01T00:00:00.000Z',
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    externalAccountIdentifiers: { obfuscatedExternalAccountId: 'user-g' },
    lineItems: [
      {
        productId: 'pro_annual',
        expiryTime: '2027-12-01T00:00:00.123Z',
        latestSuccessfulOrderId: 'GPA.1111',
        autoRenewingPlan: { autoRenewEnabled: true, recurringPrice: { currencyCode: 'USD', units: '59', nanos: 990000000 } },
        offerPhase: { basePrice: {} },
        ...item,
      },
    ],
    ...over,
  }
}

interface Stub {
  purchases: Map<string, SubscriptionPurchaseV2 | number>
  pubsub?: Response
  calls: string[]
}

function stub(purchases: Record<string, SubscriptionPurchaseV2 | number> = {}): Stub {
  return { purchases: new Map(Object.entries(purchases)), calls: [] }
}

function fetcherFor(s: Stub): typeof fetch {
  return async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    s.calls.push(`${init?.method ?? 'GET'} ${url}`)
    if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'play-access-token', expires_in: 3600 })
    const sub = url.match(/\/purchases\/subscriptionsv2\/tokens\/([^/]+)$/)
    if (sub?.[1]) {
      const p = s.purchases.get(decodeURIComponent(sub[1]))
      if (p === undefined) return new Response('{"error":"not found"}', { status: 404 })
      if (typeof p === 'number') return new Response('{"error":"stubbed"}', { status: p })
      return Response.json(p)
    }
    if (url.endsWith(':acknowledge')) return new Response('', { status: 200 })
    if (url.startsWith('https://pubsub.googleapis.com/v1/')) return s.pubsub ?? new Response('', { status: 404 })
    return new Response('unexpected request', { status: 599 })
  }
}

function subNote(type: number, token = 'tok-1', packageName = PKG): object {
  return {
    version: '1.0',
    packageName,
    eventTimeMillis: String(EVENT_TIME),
    subscriptionNotification: { version: '1.0', notificationType: type, purchaseToken: token, subscriptionId: 'pro_annual' },
  }
}

function pushBody(notification: object, messageId = 'msg-1'): string {
  return JSON.stringify({
    message: { data: btoa(JSON.stringify(notification)), messageId, publishTime: '2026-12-13T12:00:01Z' },
    subscription: 'projects/example-project/subscriptions/revtile-rtdn',
  })
}

async function call(path: string, body: string, s: Stub, opts: { auth?: string | null; env?: Env } = {}): Promise<Response> {
  const ctx = createExecutionContext()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (opts.auth) headers.Authorization = opts.auth
  const app = createApp({ googleJwks: jwks, fetcher: fetcherFor(s), now: () => NOW })
  const res = await app.request(`https://revtile.test${path}`, { method: 'POST', headers, body }, opts.env ?? googleEnv(), ctx)
  await waitOnExecutionContext(ctx)
  return res
}

async function rtdn(notification: object, s: Stub, messageId = 'msg-1', auth?: string | null): Promise<Response> {
  return call('/google/rtdn', pushBody(notification, messageId), s, { auth: auth === undefined ? await oidc() : auth })
}

async function count(table: 'events' | 'subscriptions'): Promise<number> {
  const r = await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>()
  return r?.n ?? 0
}

interface SubRow {
  user_id: string | null
  product_id: string
  status: string
  period_start: string | null
  period_end: string | null
  grace_until: string | null
  auto_renew: number
  price_micros: number | null
  currency: string | null
  environment: string
}
async function row(token = 'tok-1'): Promise<SubRow | null> {
  return env.DB.prepare("SELECT * FROM subscriptions WHERE store = 'google_play' AND store_ref = ?").bind(token).first<SubRow>()
}
async function eventTypes(): Promise<string[]> {
  const { results } = await env.DB.prepare('SELECT type FROM events ORDER BY occurred_at, received_at').all<{ type: string }>()
  return results.map((r) => r.type)
}

beforeEach(async () => {
  await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
})

describe('POST /google/rtdn', () => {
  it('records a purchase priced from recurringPrice, and acknowledges it', async () => {
    const s = stub({ 'tok-1': purchase() })
    const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    expect(res.status).toBe(200)
    expect(await row()).toMatchObject({
      user_id: 'user-g',
      product_id: 'pro_annual',
      status: 'active',
      period_start: '2026-12-01T00:00:00Z',
      period_end: '2027-12-01T00:00:00Z',
      auto_renew: 1,
      price_micros: 59_990_000,
      currency: 'USD',
      environment: 'production',
    })
    const ev = await env.DB.prepare('SELECT * FROM events').first<{ type: string; store_type: string; payload_hash: string; price_micros: number; occurred_at: string }>()
    expect(ev).toMatchObject({ type: 'started', store_type: 'SUBSCRIPTION_PURCHASED', payload_hash: expect.stringMatching(/^google_play:charge:tok-1:/), price_micros: 59_990_000, occurred_at: '2026-12-13T12:00:00Z' })
    expect(s.calls.some((c) => c.startsWith('POST ') && c.endsWith('/purchases/subscriptions/pro_annual/tokens/tok-1:acknowledge'))).toBe(true)
  })

  it('writes nothing twice when Pub/Sub redelivers the same message', async () => {
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    s.purchases.set('tok-1', purchase({}, { expiryTime: '2028-12-01T00:00:00Z' }))
    const first = await rtdn(subNote(PLAY_NOTIFICATION.RENEWED), s, 'msg-2')
    const again = await rtdn(subNote(PLAY_NOTIFICATION.RENEWED), s, 'msg-2')
    expect(first.status).toBe(200)
    expect(again.status).toBe(200)
    expect(await again.json()).toMatchObject({ received: true, duplicate: true })
    expect(await eventTypes()).toEqual(['started', 'renewed'])
    expect(await count('subscriptions')).toBe(1)
  })

  it('refuses a push without a token, or with a token for another audience, signer or account', async () => {
    const s = stub({ 'tok-1': purchase() })
    const refused = [
      null,
      'Bearer not-a-jwt',
      await oidc({ aud: 'https://elsewhere.test/google/rtdn' }),
      await oidc({}, forgerKeys.privateKey),
      await oidc({ email: 'someone@example.iam.gserviceaccount.com' }),
      await oidc({ email_verified: false }),
      await oidc({ iss: 'https://evil.test' }),
      await oidc({ exp: NOW / 1000 - 600 }),
    ]
    for (const auth of refused) {
      const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s, 'msg-x', auth)
      expect(res.status).toBe(401)
    }
    expect(await count('subscriptions')).toBe(0)
    expect(await count('events')).toBe(0)
    expect(s.calls).toEqual([])
  })

  it('answers a test notification with 200 and writes nothing', async () => {
    const s = stub()
    const res = await rtdn({ version: '1.0', packageName: PKG, eventTimeMillis: String(EVENT_TIME), testNotification: { version: '1.0' } }, s)
    expect(res.status).toBe(200)
    expect(await count('subscriptions')).toBe(0)
    expect(await count('events')).toBe(0)
  })

  it('marks the Play pipe seen on a test notification and writes no event', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const s = stub()
    const res = await rtdn({ version: '1.0', packageName: PKG, eventTimeMillis: String(EVENT_TIME), testNotification: { version: '1.0' } }, s)
    expect(res.status).toBe(200)
    expect(await env.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen').all()).toMatchObject({ results: [{ store: 'google_play', last_seen_at: '2026-12-14T00:00:00Z', last_kind: 'testNotification' }] })
    expect(await count('events')).toBe(0)
    expect(s.calls).toEqual([])
  })

  it('does not mark the pipe seen for a push it refuses', async () => {
    await env.DB.exec('DELETE FROM pipe_seen;')
    const res = await rtdn({ version: '1.0', packageName: PKG, testNotification: { version: '1.0' } }, stub(), 'msg-1', await oidc({ aud: 'https://elsewhere.test' }))
    expect(res.status).toBe(401)
    expect(await env.DB.prepare('SELECT count(*) AS n FROM pipe_seen').first<{ n: number }>()).toEqual({ n: 0 })
  })

  it('ignores a notification for another package', async () => {
    const s = stub({ 'tok-1': purchase() })
    const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'tok-1', 'com.someone.else'), s)
    expect(res.status).toBe(200)
    expect(await count('subscriptions')).toBe(0)
    expect(s.calls).toEqual([])
  })

  it('stores a license-tester purchase as sandbox', async () => {
    const s = stub({ 'tok-1': purchase({ testPurchase: {} }) })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    expect((await row())?.environment).toBe('sandbox')
  })

  it('keeps a purchase with no obfuscated account id, unattributed', async () => {
    const s = stub({ 'tok-1': purchase({ externalAccountIdentifiers: undefined }) })
    const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    expect(res.status).toBe(200)
    const r = await row()
    expect(r).not.toBeNull()
    expect(r?.user_id).toBeNull()
  })

  it('turns a free trial into trial_started, and its first renewal into converted', async () => {
    const s = stub({ 'tok-1': purchase({}, { offerPhase: { freeTrial: {} } }) })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    expect((await row())?.status).toBe('trialing')
    s.purchases.set('tok-1', purchase({}, { expiryTime: '2028-12-01T00:00:00Z' }))
    await rtdn(subNote(PLAY_NOTIFICATION.RENEWED), s, 'msg-2')
    expect((await row())?.status).toBe('active')
    expect(await eventTypes()).toEqual(['trial_started', 'converted'])
  })

  it('keeps a canceled subscription paying until it expires, then ends it', async () => {
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    s.purchases.set('tok-1', purchase({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' }, { autoRenewingPlan: { autoRenewEnabled: false, recurringPrice: { currencyCode: 'USD', units: '59', nanos: 990000000 } } }))
    await rtdn(subNote(PLAY_NOTIFICATION.CANCELED), s, 'msg-2')
    expect(await row()).toMatchObject({ status: 'active', auto_renew: 0 })
    s.purchases.set('tok-1', purchase({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }, { autoRenewingPlan: { autoRenewEnabled: false } }))
    await rtdn(subNote(PLAY_NOTIFICATION.EXPIRED), s, 'msg-3')
    expect((await row())?.status).toBe('expired')
    expect(await eventTypes()).toEqual(['started', 'canceled', 'expired'])
  })

  it('marks a revoked purchase refunded', async () => {
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    s.purchases.set('tok-1', purchase({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }))
    await rtdn(subNote(PLAY_NOTIFICATION.REVOKED), s, 'msg-2')
    expect((await row())?.status).toBe('refunded')
  })

  it('closes the purchase a linkedPurchaseToken replaces, and carries its owner over', async () => {
    const s = stub({ 'old-tok': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'old-tok'), s)
    s.purchases.set('new-tok', purchase({ linkedPurchaseToken: 'old-tok', externalAccountIdentifiers: undefined }, { productId: 'pro_monthly' }))
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'new-tok'), s, 'msg-2')
    expect((await row('old-tok'))?.status).toBe('expired')
    expect(await row('new-tok')).toMatchObject({ status: 'active', user_id: 'user-g', product_id: 'pro_monthly' })
    expect(await eventTypes()).toEqual(['started', 'started', 'expired'])
  })

  it('records nothing for a notification with no event of its own that changes nothing', async () => {
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    const res = await rtdn(subNote(PLAY_NOTIFICATION.PRICE_CHANGE_CONFIRMED), s, 'msg-2')
    expect(res.status).toBe(200)
    expect(await eventTypes()).toEqual(['started'])
  })

  it('records a voided subscription purchase as a refund', async () => {
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    s.purchases.set('tok-1', purchase({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }))
    await rtdn({ version: '1.0', packageName: PKG, eventTimeMillis: String(EVENT_TIME), voidedPurchaseNotification: { purchaseToken: 'tok-1', orderId: 'GPA.1111', productType: 1, refundType: 1 } }, s, 'msg-2')
    expect((await row())?.status).toBe('refunded')
    expect(await eventTypes()).toEqual(['started', 'refunded'])
  })

  it('answers 502 when Play cannot be read, so Pub/Sub retries, and writes nothing', async () => {
    const s = stub({ 'tok-1': 503 })
    const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    expect(res.status).toBe(502)
    expect(await count('events')).toBe(0)
  })

  it('answers 502 when Play does not know a token RevTile has no row for yet, so Pub/Sub redelivers', async () => {
    for (const status of [404, 400]) {
      const s = stub({ 'tok-new': status })
      const res = await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'tok-new'), s, `msg-${status}`)
      expect(res.status).toBe(502)
    }
    expect(await count('subscriptions')).toBe(0)
    expect(await count('events')).toBe(0)
  })

  it('answers 200 when Play says the token is gone (410), or does not know a token already on record', async () => {
    expect((await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'tok-gone'), stub({ 'tok-gone': 410 }))).status).toBe(200)
    const s = stub({ 'tok-1': purchase() })
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED), s)
    for (const status of [404, 400]) {
      s.purchases.set('tok-1', status)
      expect((await rtdn(subNote(PLAY_NOTIFICATION.CANCELED), s, `msg-k${status}`)).status).toBe(200)
    }
    expect(await eventTypes()).toEqual(['started'])
  })

  it('answers 404 while Google Play is not configured', async () => {
    const s = stub({ 'tok-1': purchase() })
    for (const missing of [{ GOOGLE_PLAY_PACKAGE_NAME: undefined }, { GOOGLE_SERVICE_ACCOUNT_JSON: undefined }]) {
      const res = await call('/google/rtdn', pushBody(subNote(PLAY_NOTIFICATION.PURCHASED)), s, { auth: await oidc(), env: googleEnv(missing) })
      expect(res.status).toBe(404)
    }
    expect(await count('events')).toBe(0)
  })
})

describe('POST /google/verify', () => {
  it('verifies a purchase with Play, records it once, and acknowledges it', async () => {
    const s = stub({ 'tok-v': purchase() })
    const res = await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-v' }), s)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ paying: true, status: 'active', productId: 'pro_annual', userId: 'user-g', duplicate: false, acknowledged: true })
    const ev = await env.DB.prepare('SELECT payload_hash, type FROM events').first<{ payload_hash: string; type: string }>()
    expect(ev).toEqual({ payload_hash: 'google_play:charge:tok-v:2027-12-01T00:00:00Z', type: 'started' })

    const again = await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-v' }), s)
    expect(await again.json()).toMatchObject({ duplicate: true })
    // The PURCHASED notification for the same purchase arrives after the app's verify.
    await rtdn(subNote(PLAY_NOTIFICATION.PURCHASED, 'tok-v'), s)
    expect(await eventTypes()).toEqual(['started'])
  })

  it('binds the user the developer\'s server names when Play carries none', async () => {
    const s = stub({ 'tok-v': purchase({ externalAccountIdentifiers: undefined }) })
    const res = await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-v', userId: 'app-user-7' }), s, { auth: 'Bearer test-entitlement-token' })
    expect(await res.json()).toMatchObject({ access: true })
    expect((await row('tok-v'))?.user_id).toBe('app-user-7')
  })

  it('from the device a claimed user id binds nothing', async () => {
    const s = stub({ 'tok-d': purchase({ externalAccountIdentifiers: undefined }) })
    await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-d', userId: 'app-user-7' }), s)
    expect((await row('tok-d'))?.user_id).toBeNull()
  })

  it('answers 409 when Play\'s account id belongs to someone else, and refuses a wrong server token', async () => {
    const s = stub({ 'tok-x': purchase({ externalAccountIdentifiers: { obfuscatedExternalAccountId: 'someone-else' } }) })
    const res = await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-x', userId: 'app-user-7' }), s, { auth: 'Bearer test-entitlement-token' })
    expect(res.status).toBe(409)
    expect(await count('subscriptions')).toBe(0)
    expect((await call('/google/verify', JSON.stringify({ purchaseToken: 'tok-x', userId: 'app-user-7' }), s, { auth: 'Bearer wrong' })).status).toBe(401)
  })

  it('refuses a token Play does not know, and a body without one', async () => {
    const s = stub()
    expect((await call('/google/verify', JSON.stringify({ purchaseToken: 'nope' }), s)).status).toBe(400)
    expect((await call('/google/verify', JSON.stringify({}), s)).status).toBe(400)
    expect(await count('subscriptions')).toBe(0)
  })
})

describe('playChange', () => {
  it('maps a grace period to grace with graceUntil at Play\'s extended expiry', () => {
    const p = purchase({ subscriptionState: 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' }, { expiryTime: '2027-01-08T00:00:00Z' })
    const { sub, event } = playChange(PLAY_NOTIFICATION.IN_GRACE_PERIOD, p, 't', 'h')
    expect(sub).toMatchObject({ status: 'grace', graceUntil: '2027-01-08T00:00:00Z', periodEnd: '2027-01-08T00:00:00Z' })
    expect(event).toMatchObject({ type: 'billing_issue', priceMicros: null })
  })
  it('maps account hold to past_due and recovery back to active', () => {
    expect(playChange(PLAY_NOTIFICATION.ON_HOLD, purchase({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' }), 't', 'h').sub.status).toBe('past_due')
    const rec = playChange(PLAY_NOTIFICATION.RECOVERED, purchase(), 't', 'h')
    expect(rec.sub.status).toBe('active')
    expect(rec.event).toMatchObject({ type: 'recovered', priceMicros: 59_990_000, currency: 'USD' })
  })
  it('maps a restart to uncanceled', () => {
    expect(playChange(PLAY_NOTIFICATION.RESTARTED, purchase(), 't', 'h').event.type).toBe('uncanceled')
  })
  it('converts Play money to micros', () => {
    expect(playMicros({ currencyCode: 'USD', units: '59', nanos: 990000000 })).toBe(59_990_000)
    expect(playMicros({ currencyCode: 'JPY', units: '1200' })).toBe(1_200_000_000)
    expect(playMicros(undefined)).toBeNull()
  })
})

describe('verifyPubSubPush', () => {
  it('accepts a good token and refuses one when the audience is not configured', async () => {
    await expect(verifyPubSubPush(await oidc(), googleEnv(), jwks, { nowMs: NOW })).resolves.toBeUndefined()
    await expect(verifyPubSubPush(await oidc(), googleEnv({ GOOGLE_PUBSUB_AUDIENCE: undefined }), jwks, { nowMs: NOW })).rejects.toThrow()
  })
  it('fetches Google\'s keys when none are given', async () => {
    const urls: string[] = []
    const fetcher: typeof fetch = async (input) => {
      urls.push(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
      return Response.json(jwks)
    }
    await verifyPubSubPush(await oidc(), googleEnv(), undefined, { fetcher, nowMs: NOW })
    expect(urls).toEqual(['https://www.googleapis.com/oauth2/v3/certs'])
  })
  it('re-reads Google\'s keys for an unknown kid at most once a minute', async () => {
    // Runs after the test above: the module's key cache is shared, so these
    // times sit a day past it, where that cache has expired.
    let fetches = 0
    const fetcher: typeof fetch = async () => {
      fetches++
      return Response.json(jwks)
    }
    const t0 = NOW + 86_400_000
    const at = async (ms: number, kid: string) =>
      verifyPubSubPush(await oidc({ iat: ms / 1000, exp: ms / 1000 + 3600 }, oidcKeys.privateKey, kid), googleEnv(), undefined, { fetcher, nowMs: ms })
    await expect(at(t0, 'rotated-kid')).rejects.toThrow(/no Google key/)
    expect(fetches).toBe(1)
    await expect(at(t0 + 1_000, 'rotated-kid')).rejects.toThrow(/no Google key/)
    await expect(at(t0 + 30_000, 'another-kid')).rejects.toThrow(/no Google key/)
    expect(fetches).toBe(1)
    await expect(at(t0 + 61_000, 'rotated-kid')).rejects.toThrow(/no Google key/)
    expect(fetches).toBe(2)
    await expect(at(t0 + 62_000, 'rotated-kid')).rejects.toThrow(/no Google key/)
    expect(fetches).toBe(2)
    await expect(at(t0 + 63_000, 'test-kid')).resolves.toBeUndefined()
    expect(fetches).toBe(2)
  })
})

describe('googleAccessToken', () => {
  it('exchanges a JWT signed by the service account key, and reuses the token', async () => {
    const sa = JSON.parse(serviceAccountJson) as Record<string, string>
    const json = JSON.stringify({ ...sa, client_email: 'token-test@example-project.iam.gserviceaccount.com' })
    const pubJwk = await exportJwk(saKeys.publicKey)
    const verifyKey = await crypto.subtle.importKey('jwk', pubJwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
    let exchanges = 0
    const fetcher: typeof fetch = async (_input, init) => {
      exchanges++
      const form = new URLSearchParams(String(init?.body))
      expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
      const [h, p, sig] = (form.get('assertion') ?? '').split('.') as [string, string, string]
      const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', verifyKey, base64urlDecode(sig), new TextEncoder().encode(`${h}.${p}`))
      expect(ok).toBe(true)
      const claims = JSON.parse(new TextDecoder().decode(base64urlDecode(p))) as Record<string, unknown>
      expect(claims).toMatchObject({ iss: 'token-test@example-project.iam.gserviceaccount.com', aud: 'https://oauth2.googleapis.com/token', scope: 'https://www.googleapis.com/auth/androidpublisher' })
      return Response.json({ access_token: 'ya29.test', expires_in: 3600 })
    }
    expect(await googleAccessToken(json, undefined, fetcher)).toBe('ya29.test')
    expect(await googleAccessToken(json, undefined, fetcher)).toBe('ya29.test')
    expect(exchanges).toBe(1)
  })
})

describe('getPubSubSubscription', () => {
  it('reports a push subscription as ok, a missing one as missing, a refused read as error', async () => {
    const e = googleEnv({ GOOGLE_PUBSUB_SUBSCRIPTION: 'revtile-rtdn' })
    const s = stub()
    s.pubsub = Response.json({ name: 'projects/example-project/subscriptions/revtile-rtdn', pushConfig: { pushEndpoint: AUD } })
    expect(await getPubSubSubscription(e, fetcherFor(s))).toMatchObject({ status: 'ok', hasPushConfig: true, pushEndpoint: AUD, expirationTtl: null })
    expect(s.calls).toContain('GET https://pubsub.googleapis.com/v1/projects/example-project/subscriptions/revtile-rtdn')
    s.pubsub = new Response('', { status: 404 })
    expect((await getPubSubSubscription(e, fetcherFor(s))).status).toBe('missing')
    s.pubsub = new Response('denied', { status: 403 })
    expect((await getPubSubSubscription(e, fetcherFor(s))).status).toBe('error')
    s.pubsub = Response.json({ pushConfig: {}, expirationPolicy: { ttl: '2678400s' } })
    expect(await getPubSubSubscription(e, fetcherFor(s))).toMatchObject({ status: 'ok', hasPushConfig: false, expirationTtl: '2678400s' })
    expect((await getPubSubSubscription(googleEnv(), fetcherFor(s))).status).toBe('error')
  })
})
