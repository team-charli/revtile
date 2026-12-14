#!/usr/bin/env bun
/** `/revtile`: the hero in the terminal, read live from your D1.
 *  bun hero.ts --worker-dir <path> [--database revtile] [--dashboard <url>] */
import { need, parseArgs } from './lib/args'
import { d1Query } from './d1'

export const HERO_SQL = `WITH firsts AS (
  SELECT COALESCE(user_id, store || ':' || store_ref) AS who, store, min(created_at) AS first_at
  FROM subscriptions WHERE environment = 'production' GROUP BY who
), live AS (
  SELECT * FROM subscriptions WHERE environment = 'production' AND status IN ('active', 'trialing', 'grace')
    AND max(COALESCE(period_end, ''), COALESCE(grace_until, '')) > strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
)
SELECT
  (SELECT count(*) FROM firsts WHERE first_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 hours')) AS new_5h,
  (SELECT count(*) FROM firsts WHERE first_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-12 hours')) AS new_12h,
  (SELECT count(*) FROM firsts WHERE first_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-24 hours')) AS new_24h,
  (SELECT count(*) FROM live) AS paying,
  (SELECT count(*) FROM live WHERE store = 'apple') AS paying_apple,
  (SELECT count(*) FROM live WHERE store = 'google_play') AS paying_play,
  (SELECT count(*) FROM live WHERE store = 'stripe') AS paying_stripe,
  (SELECT count(*) FROM live WHERE status = 'trialing') AS trials,
  (SELECT count(*) FROM live WHERE user_id IS NULL) AS unattributed`

export interface Hero { new_5h: number; new_12h: number; new_24h: number; paying: number; paying_apple: number; paying_play: number; paying_stripe: number; trials: number; unattributed: number }

export function heroLines(h: Hero, dashboard?: string): string[] {
  const lines = [
    `🦖 RevTile: ${h.paying} paying (App Store ${h.paying_apple} · Play ${h.paying_play} · Web ${h.paying_stripe})`,
    `   New subscribers: ${h.new_5h} in 5 h · ${h.new_12h} in 12 h · ${h.new_24h} in 24 h`,
    `   Trials in flight: ${h.trials}${h.unattributed ? ` · ${h.unattributed} paying without a user id` : ''}`,
  ]
  if (dashboard) lines.push(`   Dashboard: ${dashboard}`)
  return lines
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const [h] = await d1Query<Hero>(need(args, 'worker-dir'), args.database ?? 'revtile', HERO_SQL)
  if (!h) throw new Error('the hero query returned no row')
  console.log(heroLines(h, args.dashboard).join('\n'))
}
