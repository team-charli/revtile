/**
 * The admin API, mounted at /admin: what the `revtile` CLI reads, the same on
 * Cloudflare (Raptor Mode) and self-hosted under workerd (Triceratops Mode), which
 * runs this Worker unchanged.
 *
 * Every route needs `Authorization: Bearer <ADMIN_TOKEN>`, compared in constant
 * time; 401 otherwise. While ADMIN_TOKEN is unset every admin route answers 404.
 * JSON in and out. Lists carry both environments, each row with its
 * `environment`; counts follow the egg's rules (production only).
 *
 *   GET  /admin/status                      the egg's `live` row + { version, mode, instance }
 *   GET  /admin/users/:userId               { entitlement, subscriptions, events } (events newest first)
 *   GET  /admin/subscriptions?store=&status=&environment=&limit=&cursor=
 *                                           { items, nextCursor }, newest updated_at first, limit ≤ 500
 *   GET  /admin/events?since=&limit=        { items, lastReceivedAt }, by received_at ascending
 *   GET  /admin/pipes                       { items: [{ store, enabled, lastSeenAt, lastKind, events7d }] }
 *   GET  /admin/datasets/:id                { status: 'ok', columns, rows } | { status: 'missing' | 'error', message }
 *   POST /admin/import/stripe  { cursor? }  { imported, skipped, nextCursor }
 *   POST /admin/import/apple   { startDate, endDate, paginationToken?, sandbox? }
 *                                           { replayed, skipped, paginationToken }
 */
import { Hono, type Context } from 'hono'
import type Stripe from 'stripe'
import sharedSql from './datasets-sql.json'
import { processAppleNotification } from './apple/routes'
import { getNotificationHistory } from './apple/server-api'
import { entitlementFor, renewalLagHours, tokensMatch } from './entitlement'
import type { Env } from './env'
import type { AppOptions } from './options'
import { readOnlyProblem } from './read-only'
import { isStoreId, listProducts, setProductName, syncProducts } from './products'
import { createDevice, deleteDevice, getDevice, listDevices } from './devices'
import { KEEPS_STATUS, parseIngest } from './ingest'
import { readMilestones } from './milestones'
import { createKeyLink, KEY_KINDS, type KeyKind } from './owner-keys'
import { pairUrlFor, serverUrl } from './pairing'
import { sendTest } from './push'
import { recordChange } from './record'
import { d1Store } from './store'
import { checkoutClientReference, stripeClient } from './stripe/client'
import { subscriptionInput, userIdOf } from './stripe/map'
import { STORE_IDS, isoUtc, type Environment, type EventType, type StoreId, type SubStatus, type Subscription } from './types'

/** The RevTile release this admin API belongs to. */
export const REVTILE_VERSION = '1.3.0'

const MAX_LIMIT = 500
const DEFAULT_LIMIT = 100
const STRIPE_PAGE = 100
const STATUSES: readonly SubStatus[] = ['active', 'trialing', 'grace', 'past_due', 'canceled', 'expired', 'refunded']
const ENVIRONMENTS: readonly Environment[] = ['production', 'sandbox']

type AdminEnv = { Bindings: Env }
type AdminContext = Context<AdminEnv>
type Cell = string | number | null

/** One ledger event as the admin API answers it, with its row's user, product and environment. */
export interface AdminEvent {
  id: string
  subscriptionId: string
  store: StoreId
  storeRef: string
  userId: string | null
  productId: string
  environment: Environment
  type: EventType
  storeType: string
  occurredAt: string
  receivedAt: string
  priceMicros: number | null
  currency: string | null
}

interface SubRow {
  id: string
  user_id: string | null
  store: StoreId
  store_ref: string
  product_id: string
  status: SubStatus
  period_start: string | null
  period_end: string | null
  grace_until: string | null
  auto_renew: number
  price_micros: number | null
  currency: string | null
  environment: Environment
  created_at: string
  updated_at: string
}

export interface EventRow {
  id: string
  subscription_id: string
  store: StoreId
  store_ref: string
  user_id: string | null
  product_id: string
  environment: Environment
  type: EventType
  store_type: string
  occurred_at: string
  received_at: string
  price_micros: number | null
  currency: string | null
}

function subscriptionOf(r: SubRow): Subscription {
  return {
    id: r.id,
    userId: r.user_id,
    store: r.store,
    storeRef: r.store_ref,
    productId: r.product_id,
    status: r.status,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    graceUntil: r.grace_until,
    autoRenew: r.auto_renew === 1,
    priceMicros: r.price_micros,
    currency: r.currency,
    environment: r.environment,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

export function eventOf(r: EventRow): AdminEvent {
  return {
    id: r.id,
    subscriptionId: r.subscription_id,
    store: r.store,
    storeRef: r.store_ref,
    userId: r.user_id,
    productId: r.product_id,
    environment: r.environment,
    type: r.type,
    storeType: r.store_type,
    occurredAt: r.occurred_at,
    receivedAt: r.received_at,
    priceMicros: r.price_micros,
    currency: r.currency,
  }
}

export const EVENT_SELECT = `SELECT e.id AS id, e.subscription_id AS subscription_id, e.store AS store, s.store_ref AS store_ref,
  s.user_id AS user_id, s.product_id AS product_id, s.environment AS environment, e.type AS type, e.store_type AS store_type,
  e.occurred_at AS occurred_at, e.received_at AS received_at, e.price_micros AS price_micros, e.currency AS currency
  FROM events e JOIN subscriptions s ON s.id = e.subscription_id`

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** The D1 datasets' SQL by id, from worker/src/datasets-sql.json. */
export function sharedDatasets(): Record<string, string> {
  const raw: unknown = sharedSql
  const out: Record<string, string> = {}
  if (isRecord(raw) && isRecord(raw.datasets)) {
    for (const [id, sql] of Object.entries(raw.datasets)) if (typeof sql === 'string') out[id] = sql
  }
  return out
}

export class BadRequest extends Error {}

/** `limit` from the query: DEFAULT_LIMIT when absent, a whole number 1..MAX_LIMIT otherwise. */
export function limitOf(raw: string | undefined): number {
  if (raw === undefined || raw === '') return DEFAULT_LIMIT
  if (!/^\d+$/.test(raw)) throw new BadRequest('limit must be a whole number from 1 to 500')
  const n = Number(raw)
  if (n < 1 || n > MAX_LIMIT) throw new BadRequest('limit must be a whole number from 1 to 500')
  return n
}

function oneOf<T extends string>(raw: string | undefined, allowed: readonly T[], name: string): T | null {
  if (raw === undefined || raw === '') return null
  const hit = allowed.find((a) => a === raw)
  if (!hit) throw new BadRequest(`${name} must be one of ${allowed.join(', ')}`)
  return hit
}

function base64url(text: string): string {
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
}

/** The subscriptions cursor: the last row's updated_at and id, opaque to the caller. */
function encodeCursor(updatedAt: string, id: string): string {
  return base64url(JSON.stringify([updatedAt, id]))
}
function decodeCursor(cursor: string): { updatedAt: string; id: string } {
  try {
    const parsed: unknown = JSON.parse(fromBase64url(cursor))
    if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === 'string' && typeof parsed[1] === 'string') {
      return { updatedAt: parsed[0], id: parsed[1] }
    }
  } catch {
    // falls through to the refusal
  }
  throw new BadRequest('cursor is not one this API wrote')
}

/** An instant from an ISO-8601 string or epoch milliseconds, else null. */
export function instantOf(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const ms = /^\d+$/.test(v.trim()) ? Number(v) : Date.parse(v)
    return Number.isFinite(ms) ? ms : null
  }
  return null
}

export async function jsonBody(c: Context): Promise<Record<string, unknown>> {
  const text = await c.req.text()
  if (text.trim() === '') return {}
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw new BadRequest('the body must be a JSON object')
  }
  if (!isRecord(body)) throw new BadRequest('the body must be a JSON object')
  return body
}

export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** Runs one dataset read against D1. Columns follow the first row's keys. */
async function runDataset(db: D1Database, sql: string): Promise<{ status: 'ok'; columns: string[]; rows: Record<string, Cell>[] } | { status: 'error'; message: string }> {
  const problem = readOnlyProblem(sql)
  if (problem) return { status: 'error', message: problem }
  try {
    const { results } = await db.prepare(sql).all<Record<string, Cell>>()
    return { status: 'ok', columns: results[0] ? Object.keys(results[0]) : [], rows: results }
  } catch (err) {
    return { status: 'error', message: errorText(err) }
  }
}

/** The egg's live row for one environment (the live SQL counts production; sandbox swaps that one filter), plus version and mode. */
export async function liveAnswer(env: Env, sql: string | undefined, environment: Environment): Promise<{ ok: true; body: Record<string, Cell> } | { ok: false; message: string }> {
  if (!sql) return { ok: false, message: 'the live dataset is missing' }
  const text = environment === 'production' ? sql : sql.replace("environment = 'production'", `environment = '${environment === 'sandbox' ? 'sandbox' : 'production'}'`)
  const answer = await runDataset(env.DB, text)
  if (answer.status !== 'ok') return { ok: false, message: answer.message }
  const mode = env.REVTILE_MODE === 'triceratops' ? 'triceratops' : 'raptor'
  return { ok: true, body: { ...answer.rows[0], version: REVTILE_VERSION, mode, instance: env.REVTILE_INSTANCE ?? null } }
}

/** One user's entitlement, rows and events (newest first): GET /admin/users/:id and /device/users/:id. */
export async function userAnswer(env: Env, userId: string, now: number) {
  const subscriptions = await d1Store(env.DB).forUser(userId)
  const { results } = await env.DB.prepare(`${EVENT_SELECT} WHERE s.user_id = ? ORDER BY e.occurred_at DESC, e.received_at DESC, e.id DESC`)
    .bind(userId)
    .all<EventRow>()
  return {
    entitlement: entitlementFor(subscriptions, now, renewalLagHours(env.RENEWAL_LAG_HOURS)),
    subscriptions,
    events: results.map(eventOf),
  }
}

export function adminRoutes(opts: AppOptions = {}): Hono<AdminEnv> {
  const app = new Hono<AdminEnv>()
  const now = opts.now ?? Date.now
  const datasets = opts.datasetSql ?? sharedDatasets()

  app.use('*', async (c, next) => {
    const expected = c.env.ADMIN_TOKEN ?? ''
    if (!expected) return c.json({ error: 'not found' }, 404)
    const header = c.req.header('Authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!tokensMatch(token, expected)) return c.json({ error: 'unauthorized' }, 401)
    await next()
  })

  app.onError((err, c) => {
    if (err instanceof BadRequest) return c.json({ error: err.message }, 400)
    console.error('revtile: admin route failed', err)
    return c.json({ error: errorText(err) }, 500)
  })

  app.get('/status', async (c) => {
    const answer = await liveAnswer(c.env, datasets.live, 'production')
    if (!answer.ok) return c.json({ error: answer.message }, 500)
    return c.json(answer.body)
  })

  app.get('/users/:userId', async (c) => c.json(await userAnswer(c.env, c.req.param('userId'), now())))

  app.post('/devices', async (c) => {
    const body = await jsonBody(c)
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) throw new BadRequest('name must be a non-empty string')
    const { id, token } = await createDevice(c.env.DB, { name }, now())
    return c.json({ id, token, pairUrl: pairUrlFor(serverUrl(c.env, c.req.url), token) }, 201)
  })

  app.get('/devices', async (c) => c.json({
    items: (await listDevices(c.env.DB)).map((d) => ({
      id: d.id, name: d.name, hasPush: d.pushToken !== null, notifyTypes: d.notifyTypes, includeSandbox: d.includeSandbox,
      demo: d.demo, createdAt: d.createdAt, lastSeenAt: d.lastSeenAt, lastPushAt: d.lastPushAt, lastPushError: d.lastPushError,
    })),
  }))

  app.delete('/devices/:id', async (c) => (await deleteDevice(c.env.DB, c.req.param('id'))) ? c.body(null, 204) : c.json({ error: 'no such device' }, 404))

  app.post('/devices/:id/test', async (c) => {
    const d = await getDevice(c.env.DB, c.req.param('id'))
    if (!d) return c.json({ error: 'no such device' }, 404)
    return c.json(await sendTest(c.env, d, opts.fetcher))
  })

  app.get('/subscriptions', async (c) => {
    const limit = limitOf(c.req.query('limit'))
    const store = oneOf(c.req.query('store'), STORE_IDS, 'store')
    const status = oneOf(c.req.query('status'), STATUSES, 'status')
    const environment = oneOf(c.req.query('environment'), ENVIRONMENTS, 'environment')
    const rawCursor = c.req.query('cursor')
    const cursor = rawCursor ? decodeCursor(rawCursor) : null

    const where: string[] = []
    const binds: (string | number)[] = []
    if (store) { where.push('store = ?'); binds.push(store) }
    if (status) { where.push('status = ?'); binds.push(status) }
    if (environment) { where.push('environment = ?'); binds.push(environment) }
    if (cursor) { where.push('(updated_at < ? OR (updated_at = ? AND id < ?))'); binds.push(cursor.updatedAt, cursor.updatedAt, cursor.id) }
    const sql = `SELECT * FROM subscriptions ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY updated_at DESC, id DESC LIMIT ?`
    const { results } = await c.env.DB.prepare(sql).bind(...binds, limit + 1).all<SubRow>()
    const page = results.slice(0, limit)
    const last = page.at(-1)
    return c.json({
      items: page.map(subscriptionOf),
      nextCursor: results.length > limit && last ? encodeCursor(last.updated_at, last.id) : null,
    })
  })

  app.get('/events', async (c) => {
    const limit = limitOf(c.req.query('limit'))
    const rawSince = c.req.query('since')
    let since: string | null = null
    if (rawSince !== undefined && rawSince !== '') {
      const ms = instantOf(rawSince)
      if (ms === null) throw new BadRequest('since must be an ISO-8601 time')
      since = isoUtc(ms)
    }
    let rows: EventRow[]
    if (since) {
      const { results } = await c.env.DB.prepare(`${EVENT_SELECT} WHERE e.received_at > ? ORDER BY e.received_at, e.id LIMIT ?`).bind(since, limit).all<EventRow>()
      rows = results
    } else {
      // No starting point: the newest `limit`, still oldest first, so a poller can follow on from the last.
      const { results } = await c.env.DB.prepare(`${EVENT_SELECT} ORDER BY e.received_at DESC, e.id DESC LIMIT ?`).bind(limit).all<EventRow>()
      rows = results.reverse()
    }
    return c.json({ items: rows.map(eventOf), lastReceivedAt: rows.at(-1)?.received_at ?? since })
  })

  app.get('/pipes', async (c) => {
    const e = c.env
    const enabled: Record<StoreId, boolean> = {
      apple: Boolean(e.APPLE_BUNDLE_ID),
      google_play: Boolean(e.GOOGLE_PLAY_PACKAGE_NAME && e.GOOGLE_SERVICE_ACCOUNT_JSON),
      stripe: Boolean(e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET),
    }
    const seen = await e.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen').all<{ store: StoreId; last_seen_at: string; last_kind: string }>()
    const counts = await e.DB.prepare(
      `SELECT e.store AS store, count(*) AS n FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.environment = 'production' AND e.received_at >= ? GROUP BY e.store`,
    )
      .bind(isoUtc(now() - 7 * 86_400_000))
      .all<{ store: StoreId; n: number }>()
    return c.json({
      items: STORE_IDS.map((store) => {
        const s = seen.results.find((r) => r.store === store)
        return {
          store,
          enabled: enabled[store],
          lastSeenAt: s?.last_seen_at ?? null,
          lastKind: s?.last_kind ?? null,
          events7d: counts.results.find((r) => r.store === store)?.n ?? 0,
        }
      }),
    })
  })

  /** What is working, from what this RevTile has itself seen (never from what it was told): the
   *  server, each store's notifications, the developer's backend asking (account tokens, access
   *  checks), a store-verified purchase bound to a user and then granted access, and the phones.
   *  `revtile doctor` prints it as setup's checklist. */
  app.get('/setup', async (c) => {
    const e = c.env
    const milestones = await readMilestones(e.DB)
    const at = (name: string): string | null => milestones.get(name)?.lastAt ?? null
    const seen = await e.DB.prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen').all<{ store: StoreId; last_seen_at: string; last_kind: string }>()
    const configured: Record<StoreId, boolean> = {
      apple: Boolean(e.APPLE_BUNDLE_ID),
      google_play: Boolean(e.GOOGLE_PLAY_PACKAGE_NAME && e.GOOGLE_SERVICE_ACCOUNT_JSON),
      stripe: Boolean(e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET),
    }
    const tokens = await e.DB.prepare('SELECT count(*) AS n, min(created_at) AS first FROM account_tokens').first<{ n: number; first: string | null }>()
    const phones = await e.DB.prepare(
      `SELECT count(*) AS paired, max(last_push_at) AS last_push_at, max(last_delivered_at) AS last_delivered_at,
         (SELECT last_push_error FROM devices WHERE last_push_error IS NOT NULL ORDER BY last_push_at DESC LIMIT 1) AS last_push_error
       FROM devices WHERE demo = 0`,
    ).first<{ paired: number; last_push_at: string | null; last_delivered_at: string | null; last_push_error: string | null }>()
    return c.json({
      server: { version: REVTILE_VERSION, mode: e.REVTILE_MODE === 'triceratops' ? 'triceratops' : 'raptor', instance: e.REVTILE_INSTANCE ?? null, url: e.REVTILE_URL || null },
      stores: STORE_IDS.map((store) => {
        const s = seen.results.find((r) => r.store === store)
        return { store, configured: configured[store], lastNotificationAt: s?.last_seen_at ?? null, lastNotificationKind: s?.last_kind ?? null }
      }),
      app: { tokensIssued: tokens?.n ?? 0, firstTokenAt: tokens?.first ?? null, lastEntitlementCheckAt: at('entitlement_checked') },
      purchase: {
        verifiedForUser: { sandbox: at('purchase_verified:sandbox'), production: at('purchase_verified:production') },
        accessGranted: { sandbox: at('access_granted:sandbox'), production: at('access_granted:production') },
      },
      phone: { paired: phones?.paired ?? 0, lastPushAt: phones?.last_push_at ?? null, lastPushError: phones?.last_push_error ?? null, lastDeliveredAt: phones?.last_delivered_at ?? null },
    })
  })

  /** A one-time link (15 minutes) to the page where the owner adds one store's key with their own
   *  hands: `{ for: 'google' | 'apple' | 'stripe' }`. The agent gives the owner the URL. */
  app.post('/key-links', async (c) => {
    if (!c.env.REVTILE_KEY_SECRET) return c.json({ error: 'this RevTile has no REVTILE_KEY_SECRET yet: run `revtile up` to update it' }, 409)
    const body = await jsonBody(c)
    const kind = body.for
    if (typeof kind !== 'string' || !(KEY_KINDS as readonly string[]).includes(kind)) throw new BadRequest(`for must be one of ${KEY_KINDS.join(', ')}`)
    return c.json(await createKeyLink(c.env, serverUrl(c.env, c.req.url), kind as KeyKind, now()), 201)
  })

  app.get('/datasets/:id', async (c) => {
    const id = c.req.param('id')
    const sql = Object.prototype.hasOwnProperty.call(datasets, id) ? datasets[id] : undefined
    if (sql === undefined) {
      // The egg's PostHog datasets are the caller's to fetch; anything else does not exist.
      const known = ['apple_proceeds', 'stripe_proceeds'].includes(id)
      return c.json({ status: 'missing', message: known ? `${id} is a PostHog dataset; RevTile does not hold it` : `There is no dataset ${id}` }, known ? 200 : 404)
    }
    const answer = await runDataset(c.env.DB, sql)
    return c.json(answer, answer.status === 'ok' ? 200 : 500)
  })

  /** One page of the developer's Stripe subscriptions, each recorded once as a
   *  start (`started`, or `trial_started` while trialing) at its start date,
   *  with the row in its current state. A subscription already imported, or
   *  whose start the webhooks already recorded, is skipped. */
  app.post('/import/stripe', async (c) => {
    const body = await jsonBody(c)
    const cursor = typeof body.cursor === 'string' && body.cursor !== '' ? body.cursor : undefined
    if (!c.env.STRIPE_SECRET_KEY) return c.json({ error: 'Stripe is not configured: set STRIPE_SECRET_KEY' }, 400)

    let page: Stripe.ApiList<Stripe.Subscription>
    try {
      page = await stripeClient(c.env, opts.fetcher).subscriptions.list({ status: 'all', limit: STRIPE_PAGE, ...(cursor ? { starting_after: cursor } : {}) })
    } catch (err) {
      return c.json({ error: `Stripe answered: ${errorText(err)}` }, 502)
    }
    const subs = page.data
    const known = await alreadyStarted(c.env.DB, subs.map((s) => s.id))

    let imported = 0
    let skipped = 0
    try {
      for (const s of subs) {
        if (known.has(s.id)) {
          skipped++
          continue
        }
        const hint = s.metadata?.['user_id'] ? null : await checkoutClientReference(c.env, s.id, opts.fetcher)
        const input = subscriptionInput(s, s.livemode, userIdOf(s, hint))
        const result = await recordChange(c.env, c.executionCtx, input, {
          store: 'stripe',
          storeRef: s.id,
          type: s.status === 'trialing' ? 'trial_started' : 'started',
          storeType: 'import',
          occurredAt: isoUtc(s.start_date * 1000),
          priceMicros: input.priceMicros,
          currency: input.currency,
          payloadHash: `import:stripe:${s.id}`,
        }, opts.fetcher, { notify: false })
        if (result.duplicate) skipped++
        else imported++
      }
    } catch (err) {
      return c.json({ error: `Stripe import failed after ${imported} imported: ${errorText(err)}` }, 502)
    }
    return c.json({ imported, skipped, nextCursor: page.has_more ? (subs.at(-1)?.id ?? null) : null })
  })

  app.post('/ingest', async (c) => {
    const parsed = await parseIngest(await jsonBody(c))
    if ('error' in parsed) throw new BadRequest(parsed.error)
    if (!parsed.statusGiven && KEEPS_STATUS.has(parsed.event.type)) {
      const existing = await d1Store(c.env.DB).bySubscriptionRef(parsed.sub.store, parsed.sub.storeRef)
      if (existing) parsed.sub.status = existing.status
    }
    if (parsed.productName) await setProductName(c.env.DB, parsed.sub.store, parsed.sub.productId, parsed.productName, 'store', now())
    const result = await recordChange(c.env, c.executionCtx, parsed.sub, parsed.event, opts.fetcher)
    return c.json(result.duplicate ? { recorded: false, duplicate: true } : { recorded: true })
  })

  app.get('/products', async (c) => c.json({ items: await listProducts(c.env.DB) }))

  app.put('/products/:store/:productId', async (c) => {
    const store = c.req.param('store')
    if (!isStoreId(store)) throw new BadRequest(`store must be one of ${STORE_IDS.join(', ')}`)
    const body = await jsonBody(c)
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) throw new BadRequest('name must be a non-empty string')
    await setProductName(c.env.DB, store, c.req.param('productId'), name, 'owner', now())
    return c.body(null, 204)
  })

  app.post('/products/sync', async (c) => {
    try {
      return c.json(await syncProducts(c.env, opts.fetcher, now()))
    } catch (err) {
      return c.json({ error: `product sync failed: ${errorText(err)}` }, 502)
    }
  })

  /** One page of App Store Server API notification history, each signed
   *  payload replayed through what POST /apple/notifications runs. */
  app.post('/import/apple', async (c) => {
    const body = await jsonBody(c)
    const startDate = instantOf(body.startDate)
    const endDate = instantOf(body.endDate)
    if (startDate === null || endDate === null) throw new BadRequest('startDate and endDate must be ISO-8601 times or epoch milliseconds')
    if (startDate >= endDate) throw new BadRequest('startDate must be before endDate')
    const paginationToken = typeof body.paginationToken === 'string' && body.paginationToken !== '' ? body.paginationToken : null
    const sandbox = body.sandbox === true
    const e = c.env
    if (!(e.APPLE_BUNDLE_ID && e.APPLE_ISSUER_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY)) {
      return c.json({ error: 'Apple is not configured: set APPLE_BUNDLE_ID, APPLE_ISSUER_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY' }, 400)
    }

    let history
    try {
      history = await getNotificationHistory(e, { startDate, endDate, paginationToken }, sandbox, opts.fetcher)
    } catch (err) {
      return c.json({ error: errorText(err) }, 502)
    }
    let replayed = 0
    let skipped = 0
    for (const signedPayload of history.signedPayloads) {
      const outcome = await processAppleNotification(e, c.executionCtx, signedPayload, {
        appleTrustAnchorDer: opts.appleTrustAnchorDer,
        fetcher: opts.fetcher,
        now,
        markPipeSeen: false,
        notify: false,
      })
      if (outcome.kind === 'recorded' && !outcome.duplicate) replayed++
      else skipped++
      if (outcome.kind === 'unauthorized' || outcome.kind === 'malformed') console.warn(`revtile: Apple history notification skipped (${outcome.kind})`)
    }
    return c.json({ replayed, skipped, paginationToken: history.paginationToken })
  })

  return app
}

/** The Stripe subscriptions among `ids` whose start is already in the ledger:
 *  imported before, or recorded by the webhooks. The ids go in as one JSON
 *  array: D1 takes at most 100 bound parameters a query. */
async function alreadyStarted(db: D1Database, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set()
  const { results } = await db
    .prepare(
      `SELECT s.store_ref AS ref FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.store = 'stripe' AND s.store_ref IN (SELECT value FROM json_each(?1)) AND e.type IN ('started', 'trial_started')
       UNION SELECT substr(payload_hash, 15) FROM events WHERE payload_hash IN (SELECT 'import:stripe:' || value FROM json_each(?1))`,
    )
    .bind(JSON.stringify(ids))
    .all<{ ref: string }>()
  return new Set(results.map((r) => r.ref))
}
