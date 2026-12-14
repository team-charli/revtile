/**
 * The Worker's admin API through the Bun server (Triceratops Mode): the same
 * createApp, over SQLite, answering /admin/status with mode `triceratops`.
 */
import { afterEach, describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startServer, type RunningServer, type Schedule } from '../src/main'

const ADMIN = 'admin-test-token'
const idle: Schedule = { after: () => () => {}, every: () => () => {} }
const noNetwork: typeof fetch = Object.assign(
  async (input: RequestInfo | URL): Promise<Response> => {
    throw new Error(`unexpected outbound fetch: ${input instanceof Request ? input.url : String(input)}`)
  },
  { preconnect: fetch.preconnect },
)

let running: RunningServer | null = null
let dir: string | null = null
afterEach(async () => {
  await running?.stop()
  running = null
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = null
})

async function boot(env: Record<string, string>): Promise<RunningServer> {
  dir = mkdtempSync(join(tmpdir(), 'revtile-admin-'))
  running = await startServer({
    env: { ENTITLEMENT_TOKEN: 'entitlement-token', REVTILE_DB: join(dir, 'revtile.sqlite'), ...env },
    port: 0,
    appOptions: { fetcher: noNetwork },
    reconcileDeps: { fetcher: noNetwork },
    schedule: idle,
    log: () => {},
  })
  return running
}

describe('the admin API on the Bun server', () => {
  it('answers /admin/status with the live row, the version and mode triceratops', async () => {
    const s = await boot({ ADMIN_TOKEN: ADMIN })
    const iso = (msAgo: number): string => new Date(Date.now() - msAgo).toISOString().replace(/\.\d{3}Z$/, 'Z')
    s.db.run(
      "INSERT INTO subscriptions (id, user_id, store, store_ref, product_id, status, period_start, period_end, auto_renew, environment, created_at, updated_at) VALUES ('s1', 'u1', 'stripe', 'sub_1', 'pro', 'active', ?, ?, 1, 'production', ?, ?)",
      [iso(3_600_000), iso(-30 * 86_400_000), iso(3_600_000), iso(3_600_000)],
    )
    s.db.run(
      "INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, received_at, payload_hash) VALUES ('e1', 's1', 'stripe', 'started', 'customer.subscription.created', ?, ?, 'h1')",
      [iso(3_600_000), iso(3_600_000)],
    )

    const res = await fetch(`${s.url}/admin/status`, { headers: { Authorization: `Bearer ${ADMIN}` } })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ version: '1.2.0', mode: 'triceratops', paying: 1, paying_stripe: 1, new_5h: 1 })

    expect((await fetch(`${s.url}/admin/status`, { headers: { Authorization: 'Bearer wrong' } })).status).toBe(401)
  })

  it('answers 404 while ADMIN_TOKEN is unset', async () => {
    const s = await boot({})
    expect((await fetch(`${s.url}/admin/status`, { headers: { Authorization: `Bearer ${ADMIN}` } })).status).toBe(404)
  })
})
