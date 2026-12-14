#!/usr/bin/env bun
/** `/revtile doctor`: is every pipe alive? The Worker answers, and the last
 *  verified notification from each store, and how long ago.
 *  bun doctor.ts --worker-url <url> --worker-dir <path> [--database revtile] */
import { need, parseArgs } from './lib/args'
import { d1Query } from './d1'

/** The last time each store's pipe delivered a verified message (any kind,
 *  test notifications included), and how many changes it brought in 7 days. */
export const LAST_SQL = `SELECT p.store AS store, p.last_seen_at AS last_received, p.last_kind AS last_kind,
    (SELECT count(*) FROM events e WHERE e.store = p.store AND e.received_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')) AS events_7d
  FROM pipe_seen p`

export function ago(iso: string | null, nowMs: number): string {
  if (!iso) return 'never'
  const h = Math.round((nowMs - Date.parse(iso)) / 3_600_000)
  return h < 1 ? 'within the hour' : h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const url = need(args, 'worker-url').replace(/\/$/, '')
  const health = await fetch(`${url}/health`).then((r) => r.status).catch(() => 0)
  console.log(`${health === 200 ? '🦖' : '💀'} Worker ${url}: ${health === 200 ? 'answering' : `not answering (${health || 'no connection'})`}`)
  const rows = await d1Query<{ store: string; last_received: string; last_kind: string; events_7d: number }>(need(args, 'worker-dir'), args.database ?? 'revtile', LAST_SQL)
  for (const store of ['apple', 'google_play', 'stripe']) {
    const r = rows.find((x) => x.store === store)
    console.log(`   ${store.padEnd(11)} pipe last seen ${ago(r?.last_received ?? null, Date.now())}${r ? ` (${r.last_kind}) · ${r.events_7d} changes in 7 days` : ''}`)
  }
}
