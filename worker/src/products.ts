/**
 * Product display names, so a notification says "Starter" instead of
 * com.acme.pro.monthly. Stripe names come from the price's product, fetched once
 * per new price; Play names from the subscription's store listing title; Apple
 * names only by hand (the Worker's In-App Purchase key cannot read App Store
 * Connect). A name the owner sets by hand is never overwritten by a fetch. A
 * product with no name shows its raw id.
 */
import type { Env } from './env'
import { ANDROID_PUBLISHER_SCOPE, googleAccessToken } from './google/auth'
import { stripeClient } from './stripe/client'
import { isoUtc, STORE_IDS, type StoreId } from './types'

export type NameSource = 'store' | 'owner'

export interface ProductItem {
  store: StoreId
  productId: string
  name: string | null
  source: NameSource | null
}

export function isStoreId(v: unknown): v is StoreId {
  return typeof v === 'string' && (STORE_IDS as readonly string[]).includes(v)
}

export async function productName(db: D1Database, store: StoreId, productId: string): Promise<string> {
  const row = await db.prepare('SELECT display_name FROM products WHERE store = ? AND product_id = ?').bind(store, productId).first<{ display_name: string }>()
  return row?.display_name ?? productId
}

/** Writes a name. A 'store' write never replaces an 'owner' one. */
export async function setProductName(db: D1Database, store: StoreId, productId: string, name: string, source: NameSource, now: number): Promise<void> {
  const guard = source === 'store' ? " WHERE products.source != 'owner'" : ''
  await db
    .prepare(
      `INSERT INTO products (store, product_id, display_name, source, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (store, product_id) DO UPDATE SET display_name = excluded.display_name, source = excluded.source, updated_at = excluded.updated_at${guard}`,
    )
    .bind(store, productId, name, source, isoUtc(now))
    .run()
}

/** Every product RevTile has seen (from the ledger's rows) or has a name for, named or not. */
export async function listProducts(db: D1Database): Promise<ProductItem[]> {
  const { results } = await db
    .prepare(
      `SELECT k.store AS store, k.product_id AS product_id, p.display_name AS name, p.source AS source FROM
         (SELECT DISTINCT store, product_id FROM subscriptions WHERE product_id != ''
          UNION SELECT store, product_id FROM products) k
       LEFT JOIN products p ON p.store = k.store AND p.product_id = k.product_id
       ORDER BY k.store, k.product_id`,
    )
    .all<{ store: StoreId; product_id: string; name: string | null; source: NameSource | null }>()
  return results.map((r) => ({ store: r.store, productId: r.product_id, name: r.name, source: r.source }))
}

async function hasName(db: D1Database, store: StoreId, productId: string): Promise<boolean> {
  return (await db.prepare('SELECT 1 AS x FROM products WHERE store = ? AND product_id = ?').bind(store, productId).first()) !== null
}

/** Names a Stripe price from its product the first time RevTile sees it. Never throws. */
export async function ensureStripeName(env: Env, priceId: string, fetcher: typeof fetch = fetch, now: number = Date.now()): Promise<void> {
  if (!priceId || !env.STRIPE_SECRET_KEY) return
  try {
    if (await hasName(env.DB, 'stripe', priceId)) return
    const price = await stripeClient(env, fetcher).prices.retrieve(priceId, { expand: ['product'] })
    const product = price.product
    const name = typeof product === 'object' && product !== null && !('deleted' in product && product.deleted) && 'name' in product ? product.name : price.nickname
    if (name) await setProductName(env.DB, 'stripe', priceId, name, 'store', now)
  } catch (err) {
    console.warn(`revtile: could not name Stripe price ${priceId}`, err)
  }
}

interface PlaySubscription {
  productId?: string
  listings?: { languageCode?: string; title?: string }[]
}

/** monetization.subscriptions.list: product id → listing title (en-US first, else the first listing). */
export async function listPlayTitles(env: Env, fetcher: typeof fetch = fetch): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  if (!env.GOOGLE_PLAY_PACKAGE_NAME || !env.GOOGLE_SERVICE_ACCOUNT_JSON) return out
  const token = await googleAccessToken(env.GOOGLE_SERVICE_ACCOUNT_JSON, ANDROID_PUBLISHER_SCOPE, fetcher)
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(env.GOOGLE_PLAY_PACKAGE_NAME)}/subscriptions`
  let pageToken: string | null = null
  for (let page = 0; page < 20; page++) {
    const url = pageToken ? `${base}?pageToken=${encodeURIComponent(pageToken)}` : base
    const res = await fetcher(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) throw new Error(`Play subscriptions.list answered ${res.status}`)
    const body = (await res.json()) as { subscriptions?: PlaySubscription[]; nextPageToken?: string }
    for (const s of body.subscriptions ?? []) {
      const listings = s.listings ?? []
      const title = (listings.find((l) => l.languageCode === 'en-US') ?? listings[0])?.title
      if (s.productId && title) out.set(s.productId, title)
    }
    pageToken = body.nextPageToken ?? null
    if (!pageToken) break
  }
  return out
}

/** Fetches every name the stores can give (Stripe and Play) for products RevTile has seen. */
export async function syncProducts(env: Env, fetcher: typeof fetch = fetch, now: number = Date.now()): Promise<{ named: number; unnamed: number }> {
  const seen = await listProducts(env.DB)
  const play = await listPlayTitles(env, fetcher)
  for (const p of seen) {
    if (p.source === 'owner') continue
    if (p.store === 'google_play') {
      const title = play.get(p.productId)
      if (title) await setProductName(env.DB, 'google_play', p.productId, title, 'store', now)
    } else if (p.store === 'stripe' && p.name === null) {
      await ensureStripeName(env, p.productId, fetcher, now)
    }
  }
  const after = await listProducts(env.DB)
  const named = after.filter((p) => p.name !== null).length
  return { named, unnamed: after.length - named }
}
