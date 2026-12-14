import { env } from 'cloudflare:workers'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { ensureStripeName, listProducts, productName, setProductName, syncProducts } from '../src/products'

const NOW = Date.parse('2026-12-14T00:00:00Z')
const PKG = 'com.example.app'
let serviceAccountJson = ''

beforeAll(async () => {
  const k = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )
  if (!('privateKey' in k)) throw new Error('expected a key pair')
  const der = await crypto.subtle.exportKey('pkcs8', k.privateKey)
  if (!(der instanceof ArrayBuffer)) throw new Error('expected DER')
  let bin = ''
  for (const b of new Uint8Array(der)) bin += String.fromCharCode(b)
  const pem = `-----BEGIN PRIVATE KEY-----\n${(btoa(bin).match(/.{1,64}/g) ?? []).join('\n')}\n-----END PRIVATE KEY-----\n`
  serviceAccountJson = JSON.stringify({ type: 'service_account', client_email: 'rt@example.iam.gserviceaccount.com', private_key: pem, token_uri: 'https://oauth2.googleapis.com/token' })
})

function fake(routes: Record<string, unknown>) {
  const calls: string[] = []
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    calls.push(url.pathname)
    if (url.href === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'tok', expires_in: 3600 })
    const body = routes[url.pathname]
    return body === undefined ? Response.json({ error: { message: `no stub ${url.pathname}` } }, { status: 404 }) : Response.json(body)
  }
  return { fetcher, calls }
}

async function sub(store: string, productId: string): Promise<void> {
  await env.DB.prepare(`INSERT INTO subscriptions (id, store, store_ref, product_id, status, environment, created_at, updated_at) VALUES (?, ?, ?, ?, 'active', 'production', 'x', 'x')`)
    .bind(crypto.randomUUID(), store, crypto.randomUUID(), productId).run()
}

describe('products', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM products; DELETE FROM events; DELETE FROM subscriptions;')
  })

  it('productName is the display name, else the raw id', async () => {
    expect(await productName(env.DB, 'stripe', 'price_1')).toBe('price_1')
    await setProductName(env.DB, 'stripe', 'price_1', 'Pro', 'store', NOW)
    expect(await productName(env.DB, 'stripe', 'price_1')).toBe('Pro')
  })

  it('a hand-set name survives a sync', async () => {
    await sub('google_play', 'pro_annual')
    await setProductName(env.DB, 'google_play', 'pro_annual', 'Starter', 'owner', NOW)
    const api = fake({ [`/androidpublisher/v3/applications/${PKG}/subscriptions`]: { subscriptions: [{ productId: 'pro_annual', listings: [{ languageCode: 'en-US', title: 'Pro Annual' }] }] } })
    const e: Env = { ...env, GOOGLE_PLAY_PACKAGE_NAME: PKG, GOOGLE_SERVICE_ACCOUNT_JSON: serviceAccountJson }
    await syncProducts(e, api.fetcher, NOW)
    expect(await productName(env.DB, 'google_play', 'pro_annual')).toBe('Starter')
  })

  it('Play sync maps productId to the listing title, and counts what stays unnamed', async () => {
    await sub('google_play', 'pro_annual')
    await sub('google_play', 'gone_product')
    await sub('apple', 'com.example.pro')
    const api = fake({ [`/androidpublisher/v3/applications/${PKG}/subscriptions`]: { subscriptions: [{ productId: 'pro_annual', listings: [{ languageCode: 'en-US', title: 'Pro Annual' }] }] } })
    const e: Env = { ...env, GOOGLE_PLAY_PACKAGE_NAME: PKG, GOOGLE_SERVICE_ACCOUNT_JSON: serviceAccountJson }
    expect(await syncProducts(e, api.fetcher, NOW)).toEqual({ named: 1, unnamed: 2 })
    expect(await productName(env.DB, 'google_play', 'pro_annual')).toBe('Pro Annual')
    const list = await listProducts(env.DB)
    expect(list).toContainEqual({ store: 'apple', productId: 'com.example.pro', name: null, source: null })
    expect(list).toContainEqual({ store: 'google_play', productId: 'pro_annual', name: 'Pro Annual', source: 'store' })
  })

  it('a Stripe price is named from its product once', async () => {
    const e: Env = { ...env, STRIPE_SECRET_KEY: 'sk_test_x' }
    const api = fake({ '/v1/prices/price_monthly': { id: 'price_monthly', object: 'price', product: { id: 'prod_1', object: 'product', name: 'Pro' } } })
    await ensureStripeName(e, 'price_monthly', api.fetcher, NOW)
    await ensureStripeName(e, 'price_monthly', api.fetcher, NOW)
    expect(await productName(env.DB, 'stripe', 'price_monthly')).toBe('Pro')
    expect(api.calls.filter((c) => c === '/v1/prices/price_monthly')).toHaveLength(1)
  })
})
