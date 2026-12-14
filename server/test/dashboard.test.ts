/**
 * Triceratops Mode's dashboard routes: the password, the page with the runtime first, the files
 * it may serve and nothing else, D1 datasets read-only from SQLite, PostHog missing without keys
 * and proxied with them.
 */
import { Database } from 'bun:sqlite'
import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dashboardRoutes, readOnlyProblem, runRead } from '../src/dashboard'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const DASHBOARD = join(ROOT, 'dashboard')
const MIGRATIONS = join(ROOT, 'worker', 'migrations')
const PASSWORD = 'correct horse battery staple'
const auth = (password = PASSWORD, user = 'anyone'): Record<string, string> => ({ authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64') })

function freshDb(): Database {
  const db = new Database(':memory:')
  for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql')).sort()) db.exec(readFileSync(join(MIGRATIONS, f), 'utf8'))
  const iso = (msAgo: number): string => new Date(Date.now() - msAgo).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const H = 3600_000
  const D = 24 * H
  const sub = db.prepare('INSERT INTO subscriptions (id, user_id, store, store_ref, product_id, status, period_start, period_end, auto_renew, price_micros, currency, environment, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)')
  sub.run('sub_fake_1', 'user_fake_1', 'stripe', 'cs_fake_1', 'pro_month', 'active', iso(2 * H), iso(-28 * D), 9_990_000, 'USD', 'production', iso(2 * H), iso(2 * H))
  sub.run('sub_fake_2', null, 'apple', 'tx_fake_2', 'pro_year', 'active', iso(3 * D), iso(-362 * D), 599_990_000, 'USD', 'production', iso(3 * D), iso(3 * D))
  sub.run('sub_fake_sbx', 'user_fake_3', 'apple', 'tx_fake_sbx', 'pro_month', 'active', iso(H), iso(-29 * D), 9_990_000, 'USD', 'sandbox', iso(H), iso(H))
  const ev = db.prepare('INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, price_micros, currency, received_at, payload_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  ev.run('ev_fake_1', 'sub_fake_1', 'stripe', 'started', 'checkout.session.completed', iso(2 * H), 9_990_000, 'USD', iso(2 * H), 'hash_fake_1')
  ev.run('ev_fake_2', 'sub_fake_2', 'apple', 'started', 'SUBSCRIBED', iso(3 * D), 599_990_000, 'USD', iso(3 * D), 'hash_fake_2')
  ev.run('ev_fake_3', 'sub_fake_sbx', 'apple', 'started', 'SUBSCRIBED', iso(H), 9_990_000, 'USD', iso(H), 'hash_fake_3')
  return db
}

describe('the password', () => {
  it('with none set, every dashboard route answers 503 and says to set DASHBOARD_PASSWORD', async () => {
    const app = dashboardRoutes({ db: freshDb(), password: '', dashboardDir: DASHBOARD })
    for (const path of ['/dashboard/', '/dashboard/revtile.js', '/dashboard/api/datasets/live']) {
      const res = await app.request(path, { headers: auth('') })
      expect(res.status).toBe(503)
      expect(await res.text()).toContain('set DASHBOARD_PASSWORD')
    }
  })
  it('without the password, 401 with a Basic challenge; with it under any user name, the page', async () => {
    const app = dashboardRoutes({ db: freshDb(), password: PASSWORD, dashboardDir: DASHBOARD })
    for (const headers of [{}, auth('wrong'), { authorization: 'Bearer ' + PASSWORD }, { authorization: 'Basic !!!' }]) {
      const res = await app.request('/dashboard/', { headers })
      expect(res.status).toBe(401)
      expect(res.headers.get('www-authenticate')).toMatch(/^Basic realm=/)
    }
    expect((await app.request('/dashboard/api/datasets/live')).status).toBe(401)
    expect((await app.request('/dashboard/', { headers: auth(PASSWORD, 'someone-else') })).status).toBe(200)
  })
})

describe('the page', () => {
  const app = dashboardRoutes({ db: freshDb(), password: PASSWORD, dashboardDir: DASHBOARD })
  it('is a full document on black with dash-runtime.js before revtile-logic.js and the params in it', async () => {
    const res = await app.request('/dashboard/', { headers: auth() })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    const html = await res.text()
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true)
    expect(html).toContain('background: #000')
    expect(html).toContain('<title>RevTile</title>')
    const runtime = html.indexOf('<script src="dash-runtime.js"')
    expect(runtime).toBeGreaterThan(0)
    expect(runtime).toBeLessThan(html.indexOf('<script src="revtile-logic.js">'))
    expect(html.indexOf('<script')).toBe(runtime)
    expect(html).toContain('data-params="{&quot;window&quot;:28}"')
    expect(html).toContain('<div class="rt"')
  })
  it('/dashboard redirects to /dashboard/ so the scripts resolve under it', async () => {
    const res = await app.request('/dashboard', { headers: auth() })
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe('/dashboard/')
  })
  it('serves the page scripts and the runtime as JavaScript', async () => {
    for (const f of ['revtile-logic.js', 'revtile-art.js', 'revtile.js', 'dash-runtime.js']) {
      const res = await app.request('/dashboard/' + f, { headers: auth() })
      expect(res.status, f).toBe(200)
      expect(res.headers.get('content-type')).toContain('javascript')
      expect(await res.text()).toBe(readFileSync(join(DASHBOARD, f), 'utf8'))
    }
  })
  it('refuses any other file and any way out of the folder', async () => {
    for (const path of [
      '/dashboard/datasets.template.json', '/dashboard/build-docs.ts', '/dashboard/package.json',
      '/dashboard/..%2Fpackage.json', '/dashboard/%2e%2e%2fworker%2fwrangler.jsonc', '/dashboard/..%5Cpackage.json',
      '/dashboard/test/logic.test.ts', '/dashboard/%2Fetc%2Fpasswd', '/dashboard/../package.json',
    ]) {
      const res = await app.request(path, { headers: auth() })
      expect(res.status, path).toBe(404)
      expect(await res.text(), path).not.toContain('"workspaces"')
    }
  })
})

describe('D1 datasets from SQLite', () => {
  const db = freshDb()
  const app = dashboardRoutes({ db, password: PASSWORD, dashboardDir: DASHBOARD })
  it('subscriptions returns the production rows with their columns', async () => {
    const res = await app.request('/dashboard/api/datasets/subscriptions', { headers: auth() })
    expect(res.status).toBe(200)
    const body: unknown = await res.json()
    expect(body).toMatchObject({ status: 'ok' })
    const b = body as { columns: string[]; rows: { id: string; environment: string }[] }
    expect(b.columns).toContain('price_micros')
    expect(b.rows.map((r) => r.id).sort()).toEqual(['sub_fake_1', 'sub_fake_2'])
  })
  it('live returns its one row: the hero numbers', async () => {
    const body = (await (await app.request('/dashboard/api/datasets/live', { headers: auth() })).json()) as { status: string; rows: Record<string, unknown>[] }
    expect(body.status).toBe('ok')
    expect(body.rows.length).toBe(1)
    expect(body.rows[0]).toMatchObject({ new_5h: 1, new_24h: 1, paying: 2, paying_stripe: 1, paying_apple: 1, unattributed: 1 })
  })
  it('an unknown dataset is missing', async () => {
    const res = await app.request('/dashboard/api/datasets/nope', { headers: auth() })
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ status: 'missing' })
  })
  it('refuses a write, a second statement and a WITH that writes, and the rows stay', () => {
    for (const sql of [
      'DELETE FROM subscriptions',
      'SELECT 1; DELETE FROM subscriptions',
      'WITH x AS (SELECT 1) DELETE FROM subscriptions',
      'UPDATE subscriptions SET status = \'expired\'',
      'PRAGMA query_only = 0',
      "ATTACH DATABASE '/tmp/x.sqlite' AS x",
    ]) {
      expect(readOnlyProblem(sql), sql).not.toBeNull()
      expect(runRead(db, sql).status, sql).toBe('error')
    }
    expect(readOnlyProblem("SELECT 'a; DELETE' AS words")).toBeNull()
    expect(db.query('SELECT count(*) AS n FROM subscriptions').get()).toEqual({ n: 3 })
    expect(db.query('PRAGMA query_only').get()).toEqual({ query_only: 0 })
  })
  it('a dataset whose SQL writes answers an error through the API and writes nothing', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'revtile-dash-'))
    try {
      const dash = join(dir, 'dashboard')
      const sqlFile = join(dir, 'worker', 'src', 'datasets-sql.json')
      cpSync(DASHBOARD, dash, { recursive: true, filter: (src) => !src.includes('node_modules') })
      cpSync(join(DASHBOARD, '..', 'worker', 'src', 'datasets-sql.json'), sqlFile)
      const t = JSON.parse(readFileSync(join(dash, 'datasets.template.json'), 'utf8')) as { datasets: Record<string, unknown> }
      t.datasets.evil = { title: 'x', description: 'x', connector: 'Cloudflare' }
      writeFileSync(join(dash, 'datasets.template.json'), JSON.stringify(t))
      const q = JSON.parse(readFileSync(sqlFile, 'utf8')) as { datasets: Record<string, string> }
      q.datasets.evil = 'DELETE FROM events'
      writeFileSync(sqlFile, JSON.stringify(q))
      const evil = dashboardRoutes({ db, password: PASSWORD, dashboardDir: dash })
      const res = await evil.request('/dashboard/api/datasets/evil', { headers: auth() })
      expect(res.status).toBe(500)
      expect(await res.json()).toMatchObject({ status: 'error', message: 'the query must start with SELECT or WITH' })
      expect(db.query('SELECT count(*) AS n FROM events').get()).toEqual({ n: 3 })
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})

describe('PostHog datasets', () => {
  it('without PostHog configured, answer missing, not zero', async () => {
    const app = dashboardRoutes({ db: freshDb(), password: PASSWORD, dashboardDir: DASHBOARD })
    for (const id of ['apple_proceeds', 'stripe_proceeds']) {
      const res = await app.request('/dashboard/api/datasets/' + id, { headers: auth() })
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ status: 'missing', message: 'PostHog is not configured' })
    }
  })
  describe('with PostHog configured', () => {
    const calls: { url: string; init: RequestInit | undefined }[] = []
    let reply: () => Response = () => Response.json({ columns: ['day', 'type', 'currency', 'gross_minor', 'fee_minor', 'net_minor'], results: [['2026-12-10', 'charge', 'usd', 999, 0, 999], ['2026-12-11', 'fee', 'usd', -59, 0, -59]], types: [] })
    const fetcher = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      calls.push({ url: String(input), init })
      return reply()
    }) as typeof fetch
    const app = dashboardRoutes({ db: freshDb(), password: PASSWORD, dashboardDir: DASHBOARD, fetcher, posthog: { host: 'https://eu.posthog.example/', projectId: '4242', key: 'phx_fake_key', stripePrefix: 'stripe' } })
    beforeAll(() => { calls.length = 0 })
    afterAll(() => { calls.length = 0 })
    it('sends the HogQL to the project query API with the personal key and answers rows', async () => {
      const res = await app.request('/dashboard/api/datasets/stripe_proceeds', { headers: auth() })
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({
        status: 'ok', columns: ['day', 'type', 'currency', 'gross_minor', 'fee_minor', 'net_minor'],
        rows: [
          { day: '2026-12-10', type: 'charge', currency: 'usd', gross_minor: 999, fee_minor: 0, net_minor: 999 },
          { day: '2026-12-11', type: 'fee', currency: 'usd', gross_minor: -59, fee_minor: 0, net_minor: -59 },
        ],
      })
      const call = calls.at(-1)
      expect(call?.url).toBe('https://eu.posthog.example/api/projects/4242/query/')
      expect(call?.init?.method).toBe('POST')
      expect(new Headers(call?.init?.headers).get('authorization')).toBe('Bearer phx_fake_key')
      const sent = JSON.parse(String(call?.init?.body)) as { query: { kind: string; query: string } }
      expect(sent.query.kind).toBe('HogQLQuery')
      expect(sent.query.query).toContain('FROM stripestripe_charge AS c')
      expect(sent.query.query).toMatch(/LIMIT 50000$/)
      expect(sent.query.query).not.toContain('{{')
    })
    it("a PostHog refusal answers an error in PostHog's words", async () => {
      reply = () => Response.json({ type: 'validation_error', detail: 'Unknown table stripestripe_charge' }, { status: 400 })
      const res = await app.request('/dashboard/api/datasets/stripe_proceeds', { headers: auth() })
      expect(res.status).toBe(502)
      expect(await res.json()).toEqual({ status: 'error', message: 'PostHog answered 400: Unknown table stripestripe_charge' })
    })
  })
})
