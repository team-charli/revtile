/**
 * The Worker migrates its own D1 database on first start, recording each migration in the same
 * `d1_migrations` table wrangler uses, so `wrangler d1 migrations apply` later sees them as done.
 * Needed for an agent's `wrangler deploy --temporary` (temporary credentials can deploy but not run
 * migrations) and harmless everywhere else. Migrations come from src/migrations.generated.ts.
 */
import { MIGRATIONS } from './migrations.generated'

let done: Promise<void> | null = null

export async function ensureMigrated(db: D1Database): Promise<void> {
  await db.prepare('CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)').run()
  const { results } = await db.prepare('SELECT name FROM d1_migrations').all<{ name: string }>()
  const applied = new Set(results.map((r) => r.name))
  for (const m of MIGRATIONS) {
    if (applied.has(m.name)) continue
    await db.batch([...m.statements.map((s) => db.prepare(s)), db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(m.name)])
  }
}

/** Once per isolate: the first request (or reconcile run) waits for it; a failure is retried next time. */
export function migratedOnce(db: D1Database): Promise<void> {
  done ??= ensureMigrated(db).catch((err) => { done = null; throw err })
  return done
}
