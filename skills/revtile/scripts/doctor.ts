#!/usr/bin/env bun
/** `/revtile doctor`: is every pipe alive? The Worker answers, and the last
 *  verified notification from each store, and how long ago.
 *  bun doctor.ts --worker-url <url> --worker-dir <path> [--database revtile] */
import { need, parseArgs } from './lib/args'
import { d1Query } from './d1'

export const LAST_SQL = `SELECT store, max(received_at) AS last_received, count(*) AS events_7d
  FROM events WHERE received_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days') GROUP BY store`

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
  const rows = await d1Query<{ store: string; last_received: string; events_7d: number }>(need(args, 'worker-dir'), args.database ?? 'revtile', LAST_SQL)
  for (const store of ['apple', 'google_play', 'stripe']) {
    const r = rows.find((x) => x.store === store)
    console.log(`   ${store.padEnd(11)} last notification ${ago(r?.last_received ?? null, Date.now())}${r ? ` · ${r.events_7d} in 7 days` : ''}`)
  }
}
