import type { Database } from 'bun:sqlite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Applies the Worker's migrations (`worker/migrations/*.sql`, the files D1
 *  takes in Raptor Mode) in name order, each in its own transaction, and
 *  records each in `_revtile_migrations` so a restart applies nothing twice.
 *  Returns the names it applied this time. A failing file rolls back whole
 *  and stops the start-up. */
export function migrate(db: Database, dir: string): string[] {
  db.run('CREATE TABLE IF NOT EXISTS _revtile_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)')
  const done = new Set(db.query<{ name: string }, []>('SELECT name FROM _revtile_migrations').all().map((r) => r.name))
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  const applied: string[] = []
  for (const name of files) {
    if (done.has(name)) continue
    const sql = readFileSync(join(dir, name), 'utf8')
    db.transaction(() => {
      db.run(sql)
      db.query('INSERT INTO _revtile_migrations (name, applied_at) VALUES (?, ?)').run(name, new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'))
    })()
    applied.push(name)
  }
  return applied
}
