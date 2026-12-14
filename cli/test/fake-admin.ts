/** A stand-in for a RevTile's admin API (the plan's table), on Bun.serve: the routes, their JSON
 *  shapes, bearer auth, and a record of every request so tests can check what the CLI sent. */

export const TOKEN = 'rt_admin_fake_token_1234567890abcdef'

export interface SeenRequest {
  method: string
  path: string
  query: Record<string, string>
  auth: string | null
  body: unknown
}

export interface FakeSub {
  id: string; userId: string | null; store: string; storeRef: string; productId: string; status: string
  periodStart: string | null; periodEnd: string | null; graceUntil: string | null; autoRenew: boolean
  priceMicros: number | null; currency: string | null; environment: string; createdAt: string; updatedAt: string
}
export interface FakeEvent {
  id: string; subscriptionId: string; store: string; type: string; storeType: string; occurredAt: string
  receivedAt: string; priceMicros: number | null; currency: string | null; userId: string | null; productId: string; environment: string
}

export interface FakeDevice {
  id: string; name: string; token: string; hasPush: boolean; notifyTypes: string[]; includeSandbox: boolean; demo: boolean
  createdAt: string; lastSeenAt: string | null; lastPushAt: string | null; lastPushError: string | null
}
export interface FakeProduct { store: string; productId: string; name: string | null; source: string | null }

export interface FakeState {
  status: Record<string, unknown>
  subscriptions: FakeSub[]
  events: FakeEvent[]
  /** /admin/events treats `since` as >= when true (the CLI must not print an event twice), > when false. */
  sinceInclusive: boolean
  pipes: unknown
  /** What GET /admin/setup answers; null: the route is missing (a RevTile older than it). */
  setup: unknown
  datasets: Record<string, unknown>
  /** Pages /admin/import/stripe hands out, by cursor ('' for the first). */
  stripePages: Record<string, { imported: number; skipped: number; nextCursor: string | null }>
  applePages: Record<string, { replayed: number; skipped: number; paginationToken: string | null }>
  healthStatus: number
  /** The most rows any page hands out, so tests can make the CLI page. */
  pageCap: number
  devices: FakeDevice[]
  /** A device made by POST /devices gets its push token after this many GET /devices (null: never). */
  registerAfterPolls: number | null
  /** What POST /devices/:id/test answers. */
  testAnswer: { ok: boolean; error: string | null }
  products: FakeProduct[]
  /** false: the RevTile predates the phone routes, so they answer 404. */
  phoneRoutes: boolean
}

export interface FakeAdmin {
  url: string
  requests: SeenRequest[]
  state: FakeState
  stop(): void
}

const H = 3_600_000
const D = 24 * H
export function iso(ms: number): string {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

const isRecordLike = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

export function sampleState(now = Date.now()): FakeState {
  const sub = (i: number, over: Partial<FakeSub>): FakeSub => ({
    id: `sub_${i}`, userId: `user-${i}`, store: 'stripe', storeRef: `sub_ref_${i}`, productId: 'pro_monthly', status: 'active',
    periodStart: iso(now - 2 * D), periodEnd: iso(now + 28 * D), graceUntil: null, autoRenew: true,
    priceMicros: 59_990_000, currency: 'USD', environment: 'production', createdAt: iso(now - 2 * D), updatedAt: iso(now - i * H), ...over,
  })
  const ev = (i: number, over: Partial<FakeEvent>): FakeEvent => ({
    id: `ev_${i}`, subscriptionId: 'sub_1', store: 'stripe', type: 'started', storeType: 'customer.subscription.created',
    occurredAt: iso(now - (10 - i) * H), receivedAt: iso(now - (10 - i) * H), priceMicros: 59_990_000, currency: 'USD',
    userId: 'user-1', productId: 'pro_monthly', environment: 'production', ...over,
  })
  return {
    status: {
      now_utc: iso(now), version: '1.2.0', mode: 'raptor',
      new_5h: 2, new_5h_apple: 1, new_5h_play: 0, new_5h_stripe: 1,
      new_12h: 4, new_12h_apple: 2, new_12h_play: 1, new_12h_stripe: 1,
      new_24h: 7, new_24h_apple: 3, new_24h_play: 2, new_24h_stripe: 2,
      new_prev_24h: 5, new_prev_24h_apple: 2, new_prev_24h_play: 1, new_prev_24h_stripe: 2,
      paying: 1234, paying_apple: 517, paying_play: 301, paying_stripe: 416,
      unattributed: 3, wont_renew: 21, grace: 4, past_due: 2, new_28d: 96, ended_28d: 17,
      trials_active: 38, trials_started_today: 6, trials_end_7d: 11, trials_wont_renew: 5, trials_converted_28d: 29, trials_ended_28d: 8,
    },
    subscriptions: [
      sub(1, { store: 'apple', productId: 'pro_yearly', priceMicros: 599_990_000 }),
      sub(2, { store: 'google_play', productId: 'pro_monthly', status: 'grace', graceUntil: iso(now + 3 * D), currency: 'EUR', priceMicros: 9_990_000 }),
      sub(3, { userId: null, status: 'trialing', priceMicros: 0 }),
      sub(4, { status: 'expired', autoRenew: false, periodEnd: iso(now - 5 * D) }),
      sub(5, { environment: 'sandbox', store: 'apple' }),
    ],
    events: [
      ev(1, { type: 'trial_started', priceMicros: 0 }),
      ev(2, { type: 'converted' }),
      ev(3, { id: 'ev_3', subscriptionId: 'sub_2', store: 'google_play', type: 'billing_issue', storeType: 'SUBSCRIPTION_IN_GRACE_PERIOD', userId: 'user-2', currency: 'EUR', priceMicros: 9_990_000 }),
      ev(4, { subscriptionId: 'sub_1', store: 'apple', type: 'renewed', storeType: 'DID_RENEW', productId: 'pro_yearly', priceMicros: 599_990_000 }),
    ],
    sinceInclusive: false,
    setup: {
      server: { version: '1.3.0', mode: 'raptor', instance: 'i1', url: null },
      stores: [
        { store: 'apple', configured: true, lastNotificationAt: new Date(now - 3 * 3_600_000).toISOString(), lastNotificationKind: 'TEST' },
        { store: 'google_play', configured: false, lastNotificationAt: null, lastNotificationKind: null },
        { store: 'stripe', configured: true, lastNotificationAt: null, lastNotificationKind: null },
      ],
      app: { tokensIssued: 0, firstTokenAt: null, lastEntitlementCheckAt: null },
      purchase: { verifiedForUser: { sandbox: null, production: null }, accessGranted: { sandbox: null, production: null } },
      phone: { paired: 1, lastPushAt: new Date(now - 60_000).toISOString(), lastPushError: null, lastDeliveredAt: null },
    },
    pipes: {
      items: [
        { store: 'apple', enabled: true, lastSeenAt: iso(now - 3 * H), lastKind: 'DID_RENEW', events7d: 12 },
        { store: 'google_play', enabled: false, lastSeenAt: null, lastKind: null, events7d: 0 },
        { store: 'stripe', enabled: true, lastSeenAt: iso(now - 9 * D), lastKind: 'customer.subscription.updated', events7d: 0 },
      ],
    },
    datasets: {
      live: { status: 'ok', columns: ['paying'], rows: [{ paying: 1234 }] },
      subscriptions: { status: 'ok', columns: ['id'], rows: [] },
      events: { status: 'ok', columns: ['subscription_id'], rows: [] },
    },
    stripePages: {
      '': { imported: 100, skipped: 0, nextCursor: 'sub_100' },
      sub_100: { imported: 98, skipped: 2, nextCursor: 'sub_200' },
      sub_200: { imported: 40, skipped: 1, nextCursor: null },
    },
    applePages: {
      '': { replayed: 20, skipped: 3, paginationToken: 'tok_1' },
      tok_1: { replayed: 7, skipped: 0, paginationToken: null },
    },
    healthStatus: 200,
    pageCap: 500,
    devices: [
      { id: 'dev-aaaa-1111', name: "Zach's iPhone", token: 'tok_iphone_secret', hasPush: true, notifyTypes: ['started', 'renewed'], includeSandbox: false, demo: false, createdAt: iso(now - 5 * D), lastSeenAt: iso(now - H), lastPushAt: iso(now - 2 * H), lastPushError: null },
      { id: 'dev-bbbb-2222', name: 'Pixel', token: 'tok_pixel_secret', hasPush: true, notifyTypes: ['started'], includeSandbox: true, demo: false, createdAt: iso(now - 3 * D), lastSeenAt: iso(now - 2 * D), lastPushAt: null, lastPushError: 'DeviceNotRegistered: gone' },
    ],
    registerAfterPolls: 1,
    testAnswer: { ok: true, error: null },
    products: [
      { store: 'apple', productId: 'pro_yearly', name: null, source: null },
      { store: 'stripe', productId: 'pro_monthly', name: 'Pro', source: 'store' },
    ],
    phoneRoutes: true,
  }
}

export function fakeAdmin(state: FakeState = sampleState(), token = TOKEN): FakeAdmin {
  const requests: SeenRequest[] = []
  const pollsSince = new Map<string, number>()
  const json = (body: unknown, status = 200): Response => Response.json(body, { status })

  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(req) {
      const url = new URL(req.url)
      let body: unknown = null
      if (req.method === 'POST' || req.method === 'PUT') { try { body = await req.json() } catch { body = null } }
      const auth = req.headers.get('authorization')
      requests.push({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), auth, body })

      if (url.pathname === '/health') return json({ ok: true, name: 'revtile' }, state.healthStatus)
      if (!url.pathname.startsWith('/admin/')) return json({ error: 'not found' }, 404)
      if (auth !== `Bearer ${token}`) return json({ error: 'unauthorized' }, 401)

      const p = url.pathname.slice('/admin'.length)
      const q = url.searchParams
      if (req.method === 'GET' && p === '/status') return json(state.status)
      if (req.method === 'GET' && p.startsWith('/users/')) {
        const userId = decodeURIComponent(p.slice('/users/'.length))
        const subs = state.subscriptions.filter((s) => s.userId === userId)
        const ids = new Set(subs.map((s) => s.id))
        const events = state.events.filter((e) => ids.has(e.subscriptionId)).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
        const live = subs.find((s) => s.environment === 'production' && ['active', 'trialing', 'grace'].includes(s.status))
        const entitlement = live
          ? { paying: true, store: live.store, productId: live.productId, until: live.graceUntil && live.periodEnd && live.graceUntil > live.periodEnd ? live.graceUntil : live.periodEnd }
          : { paying: false, store: null, productId: null, until: null }
        return json({ entitlement, subscriptions: subs, events })
      }
      if (req.method === 'GET' && p === '/subscriptions') {
        let items = [...state.subscriptions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        if (q.get('store')) items = items.filter((s) => s.store === q.get('store'))
        if (q.get('status')) items = items.filter((s) => s.status === q.get('status'))
        if (q.get('environment')) items = items.filter((s) => s.environment === q.get('environment'))
        const limit = Math.min(state.pageCap, Number(q.get('limit') ?? 100))
        const start = q.get('cursor') ? Number(q.get('cursor')) : 0
        const page = items.slice(start, start + limit)
        const next = start + limit < items.length ? String(start + limit) : null
        return json({ items: page, nextCursor: next })
      }
      if (req.method === 'GET' && p === '/events') {
        const since = q.get('since')
        const limit = Math.min(state.pageCap, Number(q.get('limit') ?? 100))
        const sorted = [...state.events].sort((a, b) => a.receivedAt.localeCompare(b.receivedAt))
        const after = since ? sorted.filter((e) => (state.sinceInclusive ? e.receivedAt >= since : e.receivedAt > since)) : sorted
        const items = after.slice(0, limit)
        const last = items[items.length - 1]
        return json({ items, lastReceivedAt: last ? last.receivedAt : since })
      }
      if (req.method === 'GET' && p === '/pipes') return json(state.pipes)
      if (req.method === 'POST' && p === '/key-links') {
        const kind = isRecordLike(body) ? body.for : undefined
        return kind === 'google' || kind === 'apple' || kind === 'stripe' ? json({ url: `${url.origin}/keys/link-for-${kind}`, expiresAt: '2026-12-14T18:00:00Z' }, 201) : json({ error: 'for must be one of google, apple, stripe' }, 400)
      }
      if (req.method === 'GET' && p === '/setup') return state.setup === null ? json({ error: 'not found' }, 404) : json(state.setup)
      if (p.startsWith('/devices') || p.startsWith('/products')) {
        if (!state.phoneRoutes) return json({ error: 'not found' }, 404)
        if (req.method === 'POST' && p === '/devices') {
          const name = body && typeof body === 'object' && 'name' in body && typeof body.name === 'string' ? body.name : ''
          if (!name) return json({ error: 'name must be a non-empty string' }, 400)
          const id = `dev-new-${state.devices.length + 1}`
          const token = `tok_new_${state.devices.length + 1}`
          state.devices.push({ id, name, token, hasPush: false, notifyTypes: ['started'], includeSandbox: false, demo: false, createdAt: iso(Date.now()), lastSeenAt: null, lastPushAt: null, lastPushError: null })
          pollsSince.set(id, 0)
          return json({ id, token, pairUrl: `revtile://pair?u=${encodeURIComponent(url.origin)}&t=${token}&n=${encodeURIComponent(url.host)}` }, 201)
        }
        if (req.method === 'GET' && p === '/devices') {
          for (const [id, n] of pollsSince) {
            pollsSince.set(id, n + 1)
            const d = state.devices.find((x) => x.id === id)
            if (d && state.registerAfterPolls !== null && n + 1 >= state.registerAfterPolls) d.hasPush = true
          }
          return json({ items: state.devices.map(({ token: _t, ...d }) => d) })
        }
        const del = p.match(/^\/devices\/([^/]+)$/)
        if (req.method === 'DELETE' && del) {
          const i = state.devices.findIndex((d) => d.id === decodeURIComponent(del[1] ?? ''))
          if (i < 0) return json({ error: 'no such device' }, 404)
          state.devices.splice(i, 1)
          return new Response(null, { status: 204 })
        }
        const test = p.match(/^\/devices\/([^/]+)\/test$/)
        if (req.method === 'POST' && test) {
          return state.devices.some((d) => d.id === decodeURIComponent(test[1] ?? '')) ? json(state.testAnswer) : json({ error: 'no such device' }, 404)
        }
        if (req.method === 'GET' && p === '/products') return json({ items: state.products })
        if (req.method === 'POST' && p === '/products/sync') return json({ named: 1, unnamed: 1 })
        const put = p.match(/^\/products\/([^/]+)\/(.+)$/)
        if (req.method === 'PUT' && put) {
          const name = body && typeof body === 'object' && 'name' in body && typeof body.name === 'string' ? body.name : ''
          const store = decodeURIComponent(put[1] ?? '')
          const productId = decodeURIComponent(put[2] ?? '')
          const hit = state.products.find((x) => x.store === store && x.productId === productId)
          if (hit) { hit.name = name; hit.source = 'owner' } else state.products.push({ store, productId, name, source: 'owner' })
          return new Response(null, { status: 204 })
        }
      }
      if (req.method === 'GET' && p.startsWith('/datasets/')) {
        const id = decodeURIComponent(p.slice('/datasets/'.length))
        return json(state.datasets[id] ?? { status: 'missing' })
      }
      if (req.method === 'POST' && p === '/import/stripe') {
        const cursor = body && typeof body === 'object' && 'cursor' in body && typeof body.cursor === 'string' ? body.cursor : ''
        const page = state.stripePages[cursor]
        return page ? json(page) : json({ error: `no page ${cursor}` }, 400)
      }
      if (req.method === 'POST' && p === '/import/apple') {
        const token = body && typeof body === 'object' && 'paginationToken' in body && typeof body.paginationToken === 'string' ? body.paginationToken : ''
        const page = state.applePages[token]
        return page ? json(page) : json({ error: `no page ${token}` }, 400)
      }
      return json({ error: 'not found' }, 404)
    },
  })
  return { url: `http://127.0.0.1:${server.port}`, requests, state, stop: () => { void server.stop(true) } }
}
