/**
 * Triceratops Mode's dashboard: the same page the Claude Dashboard type shows, served by the
 * server itself behind a password, with dash-runtime.js standing in for the type's `dash`.
 *
 *   GET /dashboard/                 the page, wrapped in a full document, dash-runtime.js first
 *   GET /dashboard/<file>           the page's own scripts and dash-runtime.js, nothing else
 *   GET /dashboard/api/datasets/:id { status: 'ok', columns, rows } | { status: 'missing' | 'error', message }
 *
 * Datasets come from dashboard/datasets.template.json, the D1 ones' SQL from
 * worker/src/datasets-sql.json (the copy the Worker's admin API runs too). A D1 one runs its SQL against the
 * SQLite file, read-only: one SELECT or WITH, no statement separator, no write keyword, and
 * PRAGMA query_only on while it runs. A PostHog one sends its HogQL to PostHog's query API
 * when the server has a personal API key and a project id, and answers `missing` when not, so
 * the page says the source is not connected instead of showing zero.
 *
 * Every route asks for HTTP Basic auth with the dashboard password (any user name). With no
 * password set, every route answers 503.
 */
import type { Database } from 'bun:sqlite'
import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { wrapPage } from '../../dashboard/page'
import { readOnlyProblem } from '../../worker/src/read-only'

export { readOnlyProblem }

export interface PosthogConfig {
  host: string
  projectId: string
  key: string
  /** The prefix PostHog gave the Stripe source's tables (`<prefix>stripe_charge`); default none. */
  stripePrefix?: string
  /** The prefix of the App Store Connect source's tables; default none. */
  applePrefix?: string
}

export interface DashboardOptions {
  db: Database
  password: string
  posthog?: PosthogConfig
  fetcher?: typeof fetch
  dashboardDir: string
}

type Cell = string | number | bigint | boolean | null | Uint8Array
type Row = Record<string, Cell>
type Answer =
  | { status: 'ok'; columns: string[]; rows: Row[] }
  | { status: 'missing' | 'error'; message: string }

interface D1Dataset { kind: 'd1'; sql: string }
interface PosthogDataset { kind: 'posthog'; query: string }
type Dataset = D1Dataset | PosthogDataset

/** The page's own files, by name; nothing else under the folder is ever served. */
const FILES: Record<string, string> = {
  'revtile-logic.js': 'text/javascript; charset=utf-8',
  'revtile-art.js': 'text/javascript; charset=utf-8',
  'revtile.js': 'text/javascript; charset=utf-8',
  'dash-runtime.js': 'text/javascript; charset=utf-8',
}
/** PostHog answers 100 rows to a HogQL query with no LIMIT; the page reads up to this many. */
const POSTHOG_LIMIT = 50000

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Runs one read against the SQLite file with PRAGMA query_only on, so SQLite itself refuses a write. */
export function runRead(db: Database, sql: string): Answer {
  const problem = readOnlyProblem(sql)
  if (problem) return { status: 'error', message: problem }
  const before = db.query('PRAGMA query_only').get()
  const was = isRecord(before) && before.query_only === 1
  db.exec('PRAGMA query_only = 1')
  try {
    const stmt = db.query<Row, []>(sql)
    const rows = stmt.all()
    return { status: 'ok', columns: [...stmt.columnNames], rows }
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : String(err) }
  } finally {
    if (!was) db.exec('PRAGMA query_only = 0')
  }
}

/** A PostHog cell as JSON gives it; a nested value stays JSON text, as the page expects. */
function cellOf(v: unknown): Cell {
  if (v === undefined || v === null) return null
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v
  return JSON.stringify(v)
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (whole, name: string) => values[name] ?? whole)
}

export function readDatasets(dashboardDir: string): Map<string, Dataset> {
  const raw: unknown = JSON.parse(readFileSync(join(dashboardDir, 'datasets.template.json'), 'utf8'))
  if (!isRecord(raw) || !isRecord(raw.datasets)) throw new Error('datasets.template.json needs datasets')
  const shared: unknown = JSON.parse(readFileSync(join(dashboardDir, '..', 'worker', 'src', 'datasets-sql.json'), 'utf8'))
  if (!isRecord(shared) || !isRecord(shared.datasets)) throw new Error('datasets-sql.json needs datasets')
  const sqlById = shared.datasets
  const out = new Map<string, Dataset>()
  for (const [id, d] of Object.entries(raw.datasets)) {
    if (!isRecord(d)) continue
    const sql = sqlById[id]
    if (d.connector === 'Cloudflare' && typeof sql === 'string') out.set(id, { kind: 'd1', sql })
    else if (d.connector === 'PostHog' && typeof d.query === 'string') out.set(id, { kind: 'posthog', query: d.query })
  }
  return out
}

async function runPosthog(cfg: PosthogConfig, fetcher: typeof fetch, template: string): Promise<{ answer: Answer; http: number }> {
  const query = `SELECT * FROM (${fill(template, { STRIPE_PREFIX: cfg.stripePrefix ?? '', APPLE_PREFIX: cfg.applePrefix ?? '' })}) LIMIT ${POSTHOG_LIMIT}`
  const problem = readOnlyProblem(query)
  if (problem) return { answer: { status: 'error', message: problem }, http: 500 }
  const url = `${cfg.host.replace(/\/+$/, '')}/api/projects/${encodeURIComponent(cfg.projectId)}/query/`
  let res: Response
  try {
    res = await fetcher(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
    })
  } catch (err) {
    return { answer: { status: 'error', message: `PostHog did not answer: ${err instanceof Error ? err.message : String(err)}` }, http: 502 }
  }
  const text = await res.text()
  let body: unknown = null
  try { body = JSON.parse(text) } catch { /* not JSON */ }
  if (!res.ok || !isRecord(body)) {
    const detail = isRecord(body) && typeof body.detail === 'string' ? body.detail : text.slice(0, 300)
    return { answer: { status: 'error', message: `PostHog answered ${res.status}: ${detail}` }, http: 502 }
  }
  if (typeof body.error === 'string' && body.error) return { answer: { status: 'error', message: body.error }, http: 502 }
  const columns = Array.isArray(body.columns) ? body.columns.map(String) : []
  const results = Array.isArray(body.results) ? body.results : []
  const rows: Row[] = results.map((r: unknown) => {
    const row: Row = {}
    if (Array.isArray(r)) columns.forEach((c, i) => { row[c] = cellOf(r[i]) })
    else if (isRecord(r)) for (const [k, v] of Object.entries(r)) row[k] = cellOf(v)
    return row
  })
  return { answer: { status: 'ok', columns, rows }, http: 200 }
}

function sha(s: string): Buffer {
  return createHash('sha256').update(s).digest()
}

/** True when the request carries Basic credentials whose password matches (any user name). */
export function passwordMatches(header: string | undefined, password: string): boolean {
  if (!header || !/^Basic\s+/i.test(header)) return false
  let decoded: string
  try { decoded = Buffer.from(header.replace(/^Basic\s+/i, '').trim(), 'base64').toString('utf8') } catch { return false }
  const colon = decoded.indexOf(':')
  if (colon < 0) return false
  return timingSafeEqual(sha(decoded.slice(colon + 1)), sha(password))
}

/** The page as the Claude host would mount it: a full document, a black ground, the runtime first
 *  (the wrapping itself lives in dashboard/page.ts, shared with `revtile dashboard`). */
export function pageDocument(dashboardDir: string): string {
  const read = (name: string): string | null => { try { return readFileSync(join(dashboardDir, name), 'utf8') } catch { return null } }
  return wrapPage({ page: readFileSync(join(dashboardDir, 'index.html'), 'utf8'), meta: read('meta.json'), params: read('params.json') })
}

export function dashboardRoutes(opts: DashboardOptions): Hono {
  const app = new Hono()
  const fetcher = opts.fetcher ?? fetch
  const datasets = readDatasets(opts.dashboardDir)

  app.use('/dashboard', guard)
  app.use('/dashboard/*', guard)
  async function guard(c: Context, next: () => Promise<void>): Promise<Response | void> {
    if (!opts.password) return c.text('The dashboard is off: set DASHBOARD_PASSWORD to turn it on.\n', 503)
    if (!passwordMatches(c.req.header('authorization'), opts.password)) {
      return c.text('Unauthorized\n', 401, { 'WWW-Authenticate': 'Basic realm="RevTile dashboard", charset="UTF-8"' })
    }
    await next()
  }

  app.get('/dashboard', (c) => c.redirect('/dashboard/', 301))
  const page = (c: Context): Response => c.html(pageDocument(opts.dashboardDir), 200, { 'cache-control': 'no-store' })
  app.get('/dashboard/', page)
  app.get('/dashboard/index.html', page)

  app.get('/dashboard/api/datasets/:id', async (c) => {
    c.header('cache-control', 'no-store')
    const id = c.req.param('id')
    const d = datasets.get(id)
    if (!d) return c.json<Answer>({ status: 'missing', message: `There is no dataset ${id}` }, 404)
    if (d.kind === 'd1') {
      const answer = runRead(opts.db, d.sql)
      return c.json(answer, answer.status === 'ok' ? 200 : 500)
    }
    if (!opts.posthog) return c.json<Answer>({ status: 'missing', message: 'PostHog is not configured' }, 200)
    const { answer, http } = await runPosthog(opts.posthog, fetcher, d.query)
    return c.json(answer, http === 200 ? 200 : http === 500 ? 500 : 502)
  })

  app.get('/dashboard/:file', (c) => {
    const name = c.req.param('file')
    const type = Object.prototype.hasOwnProperty.call(FILES, name) ? FILES[name] : undefined
    if (!type) return c.text('Not found\n', 404)
    return c.body(readFileSync(join(opts.dashboardDir, name), 'utf8'), 200, { 'content-type': type, 'cache-control': 'no-cache' })
  })

  return app
}
