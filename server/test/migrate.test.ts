import { describe, expect, it } from 'bun:test'
import { Database } from 'bun:sqlite'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate } from '../src/migrate'
import { MIGRATIONS_DIR } from './helpers'

function tables(db: Database): string[] {
  return db.query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((r) => r.name)
}

describe('migrate', () => {
  it("applies the Worker's migrations in name order and records them", () => {
    const db = new Database(':memory:')
    expect(migrate(db, MIGRATIONS_DIR)).toEqual(['0001_init.sql', '0002_pipe_seen.sql', '0003_phone.sql', '0004_accounts.sql'])
    expect(tables(db)).toEqual(['_revtile_migrations', 'account_tokens', 'devices', 'events', 'pipe_seen', 'products', 'subscriptions'])
    const recorded = db.query<{ name: string }, []>('SELECT name FROM _revtile_migrations ORDER BY name').all()
    expect(recorded.map((r) => r.name)).toEqual(['0001_init.sql', '0002_pipe_seen.sql', '0003_phone.sql', '0004_accounts.sql'])
  })

  it('is idempotent: a second run applies nothing and keeps the data', () => {
    const db = new Database(':memory:')
    migrate(db, MIGRATIONS_DIR)
    db.run("INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES ('apple', 'x', 'y')")
    expect(migrate(db, MIGRATIONS_DIR)).toEqual([])
    expect(db.query<{ n: number }, []>('SELECT count(*) AS n FROM pipe_seen').get()?.n).toBe(1)
  })

  it('applies only the new file when one is added, and ignores files that are not .sql', () => {
    const dir = mkdtempSync(join(tmpdir(), 'revtile-mig-'))
    writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE a (x INTEGER);')
    writeFileSync(join(dir, 'README.md'), 'not a migration')
    const db = new Database(':memory:')
    expect(migrate(db, dir)).toEqual(['0001_a.sql'])
    writeFileSync(join(dir, '0002_b.sql'), 'CREATE TABLE b (y INTEGER);\nINSERT INTO b VALUES (1);')
    expect(migrate(db, dir)).toEqual(['0002_b.sql'])
    expect(tables(db)).toEqual(['_revtile_migrations', 'a', 'b'])
  })

  it('a failing migration leaves no trace and is not recorded', () => {
    const dir = mkdtempSync(join(tmpdir(), 'revtile-mig-'))
    writeFileSync(join(dir, '0001_bad.sql'), 'CREATE TABLE ok (x INTEGER);\nTHIS IS NOT SQL;')
    const db = new Database(':memory:')
    expect(() => migrate(db, dir)).toThrow()
    expect(tables(db)).toEqual(['_revtile_migrations'])
  })
})

describe('the Worker\'s self-migration copy', () => {
  it('matches migrations/ exactly (run `bun worker/scripts/sync-migrations.ts` after adding one)', async () => {
    const { readMigrations } = await import('../../worker/scripts/sync-migrations')
    const { MIGRATIONS } = await import('../../worker/src/migrations.generated')
    expect(MIGRATIONS).toEqual(readMigrations(new URL('../../worker/migrations', import.meta.url).pathname))
  })
})
