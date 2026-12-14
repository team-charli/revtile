/** What setup has proved (migration 0005): the first and last time a milestone happened. The
 *  entitlement route notes one on every call, so a write happens at most once an hour per
 *  milestone in each isolate, after the response (ctx.waitUntil). */
import { isoUtc } from './types'

export type Milestone = 'token_issued' | 'entitlement_checked' | `purchase_verified:${string}` | `access_granted:${string}`

const WRITE_EVERY_MS = 3_600_000
const written = new Map<string, number>()

/** Clears the once-an-hour memory, so a test sees every write. */
export function forgetMilestoneWrites(): void {
  written.clear()
}

export function noteMilestone(db: D1Database, name: Milestone, nowMs: number): Promise<void> {
  const last = written.get(name)
  if (last !== undefined && nowMs - last < WRITE_EVERY_MS) return Promise.resolve()
  written.set(name, nowMs)
  const at = isoUtc(nowMs)
  return db.prepare('INSERT INTO milestones (name, first_at, last_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET last_at = excluded.last_at')
    .bind(name, at, at).run()
    .then(() => undefined, (err: unknown) => { written.delete(name); console.warn(`revtile: could not note ${name}`, err) })
}

/** Runs `p` after the response when the request has a context, else waits for it. */
export function later(c: { executionCtx: { waitUntil(p: Promise<unknown>): void } }, p: Promise<void>): Promise<void> {
  try {
    c.executionCtx.waitUntil(p)
    return Promise.resolve()
  } catch {
    return p
  }
}

export async function readMilestones(db: D1Database): Promise<Map<string, { firstAt: string; lastAt: string }>> {
  const { results } = await db.prepare('SELECT name, first_at, last_at FROM milestones').all<{ name: string; first_at: string; last_at: string }>()
  return new Map(results.map((r) => [r.name, { firstAt: r.first_at, lastAt: r.last_at }]))
}
