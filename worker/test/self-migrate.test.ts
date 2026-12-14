import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS } from '../src/migrations.generated'
import { ensureMigrated } from '../src/self-migrate'

const tables = async (db: D1Database) => (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all<{ name: string }>()).results.map((r) => r.name)

describe('the Worker migrates its own database on first start', () => {
  it('a fresh database gets every migration, recorded where wrangler records them', async () => {
    const db = env.FRESH_DB
    expect(await tables(db)).not.toContain('subscriptions')
    await ensureMigrated(db)
    const t = await tables(db)
    for (const name of ['subscriptions', 'events', 'devices', 'products', 'account_tokens', 'd1_migrations']) expect(t).toContain(name)
    const applied = (await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all<{ name: string }>()).results.map((r) => r.name)
    expect(applied).toEqual(MIGRATIONS.map((m) => m.name))
  })

  it('does nothing to a database wrangler already migrated, and is safe to run again', async () => {
    await ensureMigrated(env.DB)
    await ensureMigrated(env.DB)
    const applied = (await env.DB.prepare('SELECT COUNT(*) AS n FROM d1_migrations').first<{ n: number }>())?.n
    expect(applied).toBe(MIGRATIONS.length)
  })
})

describe('the migrations the Worker carries', () => {
  // src/migrations.generated.ts is written by scripts/sync-migrations.ts; this fails when a migration
  // was added or changed without running it.
  const squash = (sql: readonly string[]) => sql.map((q) => q.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n')).join(';').replace(/[\s;]+/g, '')
  it('are the files in migrations/, statement for statement', () => {
    expect(MIGRATIONS.map((m) => m.name)).toEqual(env.TEST_MIGRATIONS.map((m) => m.name))
    for (const [i, m] of MIGRATIONS.entries()) expect(squash(m.statements)).toBe(squash(env.TEST_MIGRATIONS[i]!.queries))
  })
})
