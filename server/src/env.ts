import type { Env } from '../../worker/src/env'
import type { SqliteD1 } from './d1-sqlite'

/**
 * The one place the SQLite adapter becomes the Worker's `D1Database`. The
 * adapter implements only what the Worker calls (`prepare`/`bind`/`first`/
 * `all`/`run`, `batch`, `exec`), not D1's sessions, `raw` or `dump`, so the
 * types do not line up and the cast goes through `unknown`. The adapter's
 * conformance tests (test/d1-sqlite.test.ts) run the Worker's own store
 * through it, which is what makes this cast honest.
 */
export function asD1Database(db: SqliteD1): D1Database {
  return db as unknown as D1Database
}

type ProcessEnv = Record<string, string | undefined>

/** Every string the Worker reads from its bindings, by name. */
const WORKER_VARS = [
  'ADMIN_TOKEN',
  'REVTILE_URL',
  'RENEWAL_LAG_HOURS',
  'POSTHOG_HOST',
  'POSTHOG_PROJECT_API_KEY',
  'APPLE_BUNDLE_ID',
  'APPLE_ISSUER_ID',
  'APPLE_KEY_ID',
  'APPLE_PRIVATE_KEY',
  'GOOGLE_PLAY_PACKAGE_NAME',
  'GOOGLE_SERVICE_ACCOUNT_JSON',
  'GOOGLE_PUBSUB_AUDIENCE',
  'GOOGLE_PUBSUB_SERVICE_ACCOUNT',
  'GOOGLE_PUBSUB_SUBSCRIPTION',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
] as const satisfies readonly Exclude<keyof Env, 'DB' | 'ENTITLEMENT_TOKEN' | 'REVTILE_MODE'>[]

/** The Worker's `Env` from process environment variables: what Wrangler's
 *  bindings and secrets are in Raptor Mode. An empty variable counts as unset,
 *  so a blank line in `.env` never half-enables a store. REVTILE_MODE is always
 *  `triceratops` here: this is the Bun server, whatever the environment says. */
export function envFromProcess(db: D1Database, p: ProcessEnv = process.env): Env {
  const env: Env = { DB: db, ENTITLEMENT_TOKEN: p.ENTITLEMENT_TOKEN?.trim() ?? '', REVTILE_MODE: 'triceratops' }
  for (const name of WORKER_VARS) {
    const value = p[name]
    if (value !== undefined && value.trim() !== '') env[name] = value
  }
  return env
}
