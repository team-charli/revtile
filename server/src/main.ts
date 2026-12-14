/**
 * Triceratops Mode: the RevTile Worker on Bun with one SQLite file.
 *
 * The same `createApp()`, routes, store and reconcile as on Cloudflare, over
 * `bun:sqlite` through the D1 adapter, with the dashboard page served at
 * /dashboard/ behind DASHBOARD_PASSWORD. The Worker's cron becomes a timer:
 * once a minute after start, then every six hours.
 *
 *   bun server/src/main.ts      (or: docker compose up)
 */
import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from '../../worker/src/index'
import { CLIENT_ADDRESS_HEADER } from '../../worker/src/limit'
import type { AppOptions } from '../../worker/src/options'
import { reconcile, type ReconcileDeps, type ReconcileResult } from '../../worker/src/reconcile'
import { d1Store } from '../../worker/src/store'
import { dashboardRoutes, type PosthogConfig } from './dashboard'
import { d1FromSqlite } from './d1-sqlite'
import { asD1Database, envFromProcess } from './env'
import { migrate } from './migrate'

export const DEFAULT_DB_PATH = '/data/revtile.sqlite'
export const DEFAULT_PORT = 8787
export const FIRST_RECONCILE_MS = 60_000
export const RECONCILE_EVERY_MS = 6 * 3_600_000

const MIGRATIONS_DIR = fileURLToPath(new URL('../../worker/migrations/', import.meta.url))
const DASHBOARD_DIR = fileURLToPath(new URL('../../dashboard/', import.meta.url))

/** How the server waits: real timers by default, a fake in tests. Each
 *  returns its own cancel. */
export interface Schedule {
  after(ms: number, fn: () => void): () => void
  every(ms: number, fn: () => void): () => void
}

export const realSchedule: Schedule = {
  after(ms, fn) {
    const t = setTimeout(fn, ms)
    return () => clearTimeout(t)
  },
  every(ms, fn) {
    const t = setInterval(fn, ms)
    return () => clearInterval(t)
  },
}

export interface ServerOptions {
  /** Where the variables come from. Default: process.env. */
  env?: Record<string, string | undefined>
  /** Overrides PORT; 0 picks a free port. */
  port?: number
  /** Passed to the Worker's createApp (tests stub the network here). */
  appOptions?: AppOptions
  /** Passed to every reconcile run (tests stub the network and the clock here). */
  reconcileDeps?: Omit<ReconcileDeps, 'ctx'>
  schedule?: Schedule
  log?: (line: string) => void
}

export interface RunningServer {
  url: string
  port: number
  dbPath: string
  db: Database
  /** Runs the reconcile now, as the timer does. */
  reconcileNow(): Promise<ReconcileResult | null>
  reconcileRuns(): number
  lastReconcile(): ReconcileResult | null
  /** Resolves when every background task (PostHog mirrors, a reconcile run) has finished. */
  settled(): Promise<void>
  stop(): Promise<void>
}

/** The query API host for a PostHog capture host: `us.i.posthog.com` takes
 *  events, `us.posthog.com` answers queries. A self-hosted PostHog serves both
 *  from one host and is left as it is. */
export function posthogApiHost(captureHost: string | undefined): string {
  if (!captureHost) return 'https://us.posthog.com'
  return captureHost.replace(/\/+$/, '').replace(/^(https?:\/\/(?:us|eu))\.i\.posthog\.com$/, '$1.posthog.com')
}

function posthogConfig(p: Record<string, string | undefined>): PosthogConfig | undefined {
  const key = p.POSTHOG_PERSONAL_API_KEY?.trim()
  const projectId = p.POSTHOG_PROJECT_ID?.trim()
  if (!key || !projectId) return undefined
  const cfg: PosthogConfig = { host: posthogApiHost(p.POSTHOG_HOST?.trim()), projectId, key }
  if (p.POSTHOG_STRIPE_PREFIX?.trim()) cfg.stripePrefix = p.POSTHOG_STRIPE_PREFIX.trim()
  if (p.POSTHOG_APPLE_PREFIX?.trim()) cfg.applePrefix = p.POSTHOG_APPLE_PREFIX.trim()
  return cfg
}

export async function startServer(options: ServerOptions = {}): Promise<RunningServer> {
  const p = options.env ?? process.env
  const log = options.log ?? ((line: string) => console.log(line))
  const schedule = options.schedule ?? realSchedule

  const dbPath = p.REVTILE_DB?.trim() || DEFAULT_DB_PATH
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })
  const db = new Database(dbPath, { create: true })
  db.run('PRAGMA journal_mode = WAL')
  db.run('PRAGMA busy_timeout = 5000')
  db.run('PRAGMA foreign_keys = ON')
  const applied = migrate(db, MIGRATIONS_DIR)
  if (applied.length) log(JSON.stringify({ revtile: 'migrated', applied }))

  const env = envFromProcess(asD1Database(d1FromSqlite(db)), p)
  if (!env.ENTITLEMENT_TOKEN) log('revtile: ENTITLEMENT_TOKEN is not set; /entitlement refuses every caller until it is')

  // Background work the Worker hands to ctx.waitUntil (the PostHog mirror),
  // kept so a failure is logged and stop() can wait for it.
  const pending = new Set<Promise<unknown>>()
  function track(promise: Promise<unknown>): void {
    const tracked = promise.then(
      () => {},
      (err: unknown) => log(`revtile: background task failed: ${err instanceof Error ? err.stack ?? err.message : String(err)}`),
    )
    pending.add(tracked)
    void tracked.finally(() => pending.delete(tracked))
  }
  const ctx = { waitUntil: track, passThroughOnException: () => {}, props: {} }

  const app = createApp(options.appOptions)
  const password = p.DASHBOARD_PASSWORD ?? ''
  if (!password) log('revtile: DASHBOARD_PASSWORD is not set; /dashboard answers 503 until it is')
  const posthog = posthogConfig(p)
  app.route('/', dashboardRoutes({ db, password, dashboardDir: DASHBOARD_DIR, ...(posthog ? { posthog } : {}) }))

  const server = Bun.serve({
    port: options.port ?? (p.PORT?.trim() ? Number(p.PORT) : DEFAULT_PORT),
    // The rate limit on /device/* keys on the client's address: this process sets the header
    // itself, from the socket, and overwrites any a client sent.
    fetch: (request, srv) => {
      const headers = new Headers(request.headers)
      headers.set(CLIENT_ADDRESS_HEADER, srv.requestIP(request)?.address ?? 'unknown')
      return app.fetch(new Request(request, { headers }), env, ctx)
    },
  })

  let runs = 0
  let last: ReconcileResult | null = null
  let running: Promise<ReconcileResult | null> | null = null
  function reconcileNow(): Promise<ReconcileResult | null> {
    // One run at a time: a slow store API never stacks runs on top of each other.
    if (running) return running
    running = reconcile(env, d1Store(env.DB), { ...options.reconcileDeps, ctx })
      .then((result) => {
        runs++
        last = result
        log(JSON.stringify({ revtile: 'reconcile', ...result }))
        return result
      })
      .catch((err: unknown) => {
        log(`revtile: reconcile failed: ${err instanceof Error ? err.stack ?? err.message : String(err)}`)
        return null
      })
      .finally(() => {
        running = null
      })
    track(running)
    return running
  }
  const cancels = [schedule.after(FIRST_RECONCILE_MS, () => void reconcileNow()), schedule.every(RECONCILE_EVERY_MS, () => void reconcileNow())]

  const url = `http://localhost:${server.port}`
  log(JSON.stringify({ revtile: 'listening', url, db: dbPath }))

  async function settled(): Promise<void> {
    while (pending.size) await Promise.all([...pending])
  }

  return {
    url,
    port: server.port ?? 0,
    dbPath,
    db,
    reconcileNow,
    reconcileRuns: () => runs,
    lastReconcile: () => last,
    settled,
    async stop() {
      for (const cancel of cancels) cancel()
      await server.stop(true)
      await settled()
      db.close()
    },
  }
}

if (import.meta.main) {
  const s = await startServer()
  const shutdown = () => {
    void s.stop().then(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
