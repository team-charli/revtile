/** revtile dashboard: the browser dashboard without Claude. Serves the page (embedded in the CLI)
 *  on 127.0.0.1 only, under a random path segment so no other site or local page can find it,
 *  wrapped as Triceratops Mode wraps it (dashboard/page.ts). The page's datasets come from here:
 *  D1 ones from the admin API with the admin token added on this side (the browser never sees
 *  it), PostHog ones from POSTHOG_PERSONAL_API_KEY / POSTHOG_PROJECT_ID in this shell, else
 *  `missing`, so the page says the source is not connected instead of showing zero. */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { wrapPage } from '../../../dashboard/page'
import { bool, int } from '../args'
import { Admin } from '../client'
import type { Command } from '../command'
import { resolveTarget, type Target } from '../config'
import { bold, dim, fg } from '../format'
import { CliError, type Io } from '../io'
import { PAGE, SCRIPTS } from '../embedded'
import { isRecord } from '../records'

type Cell = string | number | boolean | null
type Answer =
  | { status: 'ok'; columns: string[]; rows: Record<string, Cell>[] }
  | { status: 'missing' | 'error'; message: string }

interface PosthogConfig { host: string; projectId: string; key: string; stripePrefix: string; applePrefix: string }
type Dataset = { kind: 'd1' } | { kind: 'posthog'; query: string }

/** PostHog answers 100 rows to a HogQL query with no LIMIT; the page reads up to this many. */
const POSTHOG_LIMIT = 50000

/** The query API host for a PostHog capture host (`us.i.posthog.com` → `us.posthog.com`). */
export function posthogApiHost(captureHost: string | undefined): string {
  if (!captureHost) return 'https://us.posthog.com'
  return captureHost.replace(/\/+$/, '').replace(/^(https?:\/\/(?:us|eu))\.i\.posthog\.com$/, '$1.posthog.com')
}

function posthogFromEnv(env: Record<string, string | undefined>): PosthogConfig | null {
  const key = env.POSTHOG_PERSONAL_API_KEY?.trim()
  const projectId = env.POSTHOG_PROJECT_ID?.trim()
  if (!key || !projectId) return null
  return {
    host: posthogApiHost(env.POSTHOG_HOST?.trim()), projectId, key,
    stripePrefix: env.POSTHOG_STRIPE_PREFIX?.trim() ?? '', applePrefix: env.POSTHOG_APPLE_PREFIX?.trim() ?? '',
  }
}

export function readDatasets(template: string): Map<string, Dataset> {
  const raw: unknown = JSON.parse(template)
  const out = new Map<string, Dataset>()
  if (!isRecord(raw) || !isRecord(raw.datasets)) return out
  for (const [id, d] of Object.entries(raw.datasets)) {
    if (!isRecord(d)) continue
    if (d.connector === 'Cloudflare') out.set(id, { kind: 'd1' })
    else if (d.connector === 'PostHog' && typeof d.query === 'string') out.set(id, { kind: 'posthog', query: d.query })
  }
  return out
}

function cellOf(v: unknown): Cell {
  if (v === undefined || v === null) return null
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v
  return JSON.stringify(v)
}

async function runPosthog(io: Io, cfg: PosthogConfig, template: string): Promise<Answer> {
  const filled = template.replace(/\{\{([A-Z_]+)\}\}/g, (whole, name: string) =>
    name === 'STRIPE_PREFIX' ? cfg.stripePrefix : name === 'APPLE_PREFIX' ? cfg.applePrefix : whole)
  const query = `SELECT * FROM (${filled}) LIMIT ${POSTHOG_LIMIT}`
  let res: Response
  try {
    res = await io.fetch(`${cfg.host.replace(/\/+$/, '')}/api/projects/${encodeURIComponent(cfg.projectId)}/query/`, {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
    })
  } catch (err) {
    return { status: 'error', message: `PostHog did not answer: ${err instanceof Error ? err.message : String(err)}` }
  }
  const text = await res.text()
  let body: unknown = null
  try { body = JSON.parse(text) } catch { /* not JSON */ }
  if (!res.ok || !isRecord(body)) {
    const detail = isRecord(body) && typeof body.detail === 'string' ? body.detail : text.slice(0, 300)
    return { status: 'error', message: `PostHog answered ${res.status}: ${detail}` }
  }
  if (typeof body.error === 'string' && body.error) return { status: 'error', message: body.error }
  const columns = Array.isArray(body.columns) ? body.columns.map(String) : []
  const results: unknown[] = Array.isArray(body.results) ? body.results : []
  const rows = results.map((r) => {
    const row: Record<string, Cell> = {}
    if (Array.isArray(r)) columns.forEach((c, i) => { row[c] = cellOf(r[i]) })
    else if (isRecord(r)) for (const [k, v] of Object.entries(r)) row[k] = cellOf(v)
    return row
  })
  return { status: 'ok', columns, rows }
}

async function readD1(admin: Admin, id: string): Promise<Answer> {
  try {
    const body = await admin.get(`/admin/datasets/${encodeURIComponent(id)}`)
    if (isRecord(body) && (body.status === 'ok' || body.status === 'missing' || body.status === 'error')) {
      if (body.status === 'ok') {
        return { status: 'ok', columns: Array.isArray(body.columns) ? body.columns.map(String) : [], rows: Array.isArray(body.rows) ? body.rows.filter(isRecord).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, cellOf(v)]))) : [] }
      }
      return { status: body.status, message: typeof body.message === 'string' ? body.message : body.status }
    }
    return { status: 'error', message: 'The admin API answered without a dataset' }
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : String(err) }
  }
}

function sameSegment(given: string, secret: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

export interface Dashboard {
  /** http://127.0.0.1:<port>/<segment>/ */
  url: string
  address: string
  port: number
  stop(): void
}

export interface DashboardOptions {
  io: Io
  target: Target
  port?: number
}

export async function startDashboard(opts: DashboardOptions): Promise<Dashboard> {
  const { io } = opts
  const admin = new Admin(io, opts.target)
  const posthog = posthogFromEnv(io.env)
  const datasets = readDatasets(PAGE.datasets)
  const html = wrapPage({ page: PAGE.index, meta: PAGE.meta, params: PAGE.params })
  const segment = randomBytes(16).toString('hex')
  let port = 0

  const send = (res: ServerResponse, status: number, type: string, body: string): void => {
    res.writeHead(status, {
      'content-type': type,
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
    })
    res.end(body)
  }
  const notFound = (res: ServerResponse): void => send(res, 404, 'text/plain; charset=utf-8', 'Not found\n')
  const json = (res: ServerResponse, status: number, a: Answer): void => send(res, status, 'application/json; charset=utf-8', JSON.stringify(a))

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const host = (req.headers.host ?? '').toLowerCase()
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return notFound(res)
    if (req.method !== 'GET' && req.method !== 'HEAD') return notFound(res)
    const path = (req.url ?? '/').split('?')[0] ?? '/'
    const parts = path.split('/')
    // ['', segment, ...rest]
    if (parts.length < 2 || !sameSegment(parts[1] ?? '', segment)) return notFound(res)
    const rest = parts.slice(2).join('/')
    if (parts.length === 2) { res.writeHead(301, { location: `/${segment}/`, 'referrer-policy': 'no-referrer' }); res.end(); return }
    if (rest === '' || rest === 'index.html') return send(res, 200, 'text/html; charset=utf-8', html)
    const script = Object.prototype.hasOwnProperty.call(SCRIPTS, rest) ? SCRIPTS[rest] : undefined
    if (script !== undefined) return send(res, 200, 'text/javascript; charset=utf-8', script)
    const m = /^api\/datasets\/([A-Za-z0-9_-]+)$/.exec(rest)
    if (!m || !m[1]) return notFound(res)
    const d = datasets.get(m[1])
    if (!d) return json(res, 404, { status: 'missing', message: `There is no dataset ${m[1]}` })
    if (d.kind === 'posthog') {
      if (!posthog) return json(res, 200, { status: 'missing', message: 'PostHog is not configured: set POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID in the shell that runs revtile dashboard' })
      const a = await runPosthog(io, posthog, d.query)
      return json(res, a.status === 'ok' ? 200 : 502, a)
    }
    const a = await readD1(admin, m[1])
    return json(res, a.status === 'error' ? 502 : 200, a)
  }

  const server = createServer((req, res) => {
    handle(req, res).catch((err: unknown) => {
      if (!res.headersSent) json(res, 500, { status: 'error', message: err instanceof Error ? err.message : String(err) })
      else res.end()
    })
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(opts.port ?? 0, '127.0.0.1', () => { server.off('error', reject); resolve() })
  })
  const addr: AddressInfo | string | null = server.address()
  if (!addr || typeof addr === 'string') throw new CliError('The dashboard server has no address.')
  port = addr.port
  return {
    url: `http://127.0.0.1:${port}/${segment}/`,
    address: addr.address,
    port,
    stop: () => { server.close(); server.closeAllConnections() },
  }
}

export const dashboard: Command = {
  name: 'dashboard',
  summary: 'open the RevTile dashboard in your browser, served from this machine',
  usage: 'revtile dashboard [--port n] [--no-open]',
  details: [
    'Serves the dashboard on 127.0.0.1 only, at a random path that changes every run, and opens it.',
    'Its D1 figures come from your RevTile\'s admin API (the token stays here; the page never gets',
    'it). Its "reached the bank" figures come from PostHog when this shell has',
    'POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID (and POSTHOG_HOST for EU or self-hosted,',
    'POSTHOG_STRIPE_PREFIX / POSTHOG_APPLE_PREFIX for prefixed sources); otherwise those cards say',
    'PostHog is not connected. Ctrl-C stops it.',
    '  --port n     listen on this port (default: any free one)',
    '  --no-open    print the URL, don\'t open a browser',
  ].join('\n'),
  flags: { strings: ['port'], booleans: ['no-open'] },
  async run(ctx) {
    const { io, style } = ctx
    const target = resolveTarget(io)
    let d: Dashboard
    try {
      d = await startDashboard({ io, target, port: int(ctx.args, 'port', 0, 0, 65535) })
    } catch (err) {
      if (err instanceof CliError) throw err
      throw new CliError(`Could not listen on 127.0.0.1: ${err instanceof Error ? err.message : String(err)}`)
    }
    io.write(`${bold(style, fg(style, 'green', 'RevTile dashboard'))} for ${target.url}\n  ${d.url}\n`)
    io.write(dim(style, '  Only this machine can open it. Ctrl-C stops it.') + '\n')
    if (!bool(ctx.args, 'no-open')) io.openUrl(d.url)
    const signal = io.interrupt()
    await new Promise<void>((resolve) => {
      if (signal.aborted) resolve()
      else signal.addEventListener('abort', () => resolve(), { once: true })
    })
    d.stop()
    io.write('\nStopped.\n')
    return 0
  },
}
