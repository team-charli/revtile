/** revtile events [--follow]: the ledger as it lands, by received_at. --follow polls
 *  /admin/events?since=<lastReceivedAt> and prints only what it has not printed yet. */
import { bool, int, str } from '../args'
import type { Admin } from '../client'
import { adminFor, type Command } from '../command'
import { dim, fg, money, pad, relTime, STORE_HUES, storeName, type Style } from '../format'
import { CliError } from '../io'
import { eventKey, isRecord, items, text, toEvent, type Ev } from '../records'

export interface Landed {
  raw: unknown
  ev: Ev
}

/** Remembers which events were already handed out, keyed by id, forgetting those older than
 *  the moving `since` (they can never come back). */
export class Seen {
  private readonly keys = new Map<string, string>()
  add(key: string, receivedAt: string | null): boolean {
    if (this.keys.has(key)) return false
    this.keys.set(key, receivedAt ?? '')
    return true
  }
  forgetBefore(since: string): void {
    for (const [k, at] of this.keys) if (at && at < since) this.keys.delete(k)
  }
}

/** One second before an ISO time. The admin API reads `since` as strictly after, at one-second
 *  precision, so asking from a second earlier (and dropping repeats by id) misses nothing that
 *  landed in the same second as the last event seen. */
export function secondBefore(iso: string): string {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t - 1000).toISOString().replace(/\.\d{3}Z$/, 'Z') : iso
}

/** Every event received after `since` (and in its own second) that `seen` has not had, oldest
 *  first, paging on lastReceivedAt until a page brings nothing new. */
export async function readSince(admin: Admin, since: string, seen: Seen, pageSize = 500): Promise<{ landed: Landed[]; last: string }> {
  const landed: Landed[] = []
  let cursor = since
  for (;;) {
    const body = await admin.get('/admin/events', { since: secondBefore(cursor), limit: pageSize })
    const page = items(body)
    let fresh = 0
    for (const raw of page) {
      const ev = toEvent(raw)
      if (seen.add(eventKey(ev, raw), ev.receivedAt)) { landed.push({ raw, ev }); fresh++ }
    }
    const lastOnPage = page.length ? toEvent(page[page.length - 1]).receivedAt : null
    const next = (isRecord(body) ? text(body.lastReceivedAt) : null) ?? lastOnPage ?? cursor
    if (!fresh || next === cursor && page.length < pageSize) { cursor = next > cursor ? next : cursor; break }
    cursor = next
  }
  seen.forgetBefore(secondBefore(cursor))
  return { landed, last: cursor }
}

/** `30m`, `12h`, `7d` back from now, or an ISO time. */
export function sinceArg(v: string | undefined, nowMs: number, dflt: string): string {
  const raw = v ?? dflt
  const m = /^(\d+)\s*(m|min|h|d)$/.exec(raw)
  if (m) {
    const unit = m[2] === 'd' ? 86_400_000 : m[2] === 'h' ? 3_600_000 : 60_000
    return new Date(nowMs - Number(m[1]) * unit).toISOString().replace(/\.\d{3}Z$/, 'Z')
  }
  const t = Date.parse(raw)
  if (!Number.isFinite(t)) throw new CliError(`--since is an ISO time or a span like 30m, 12h or 7d, not ${raw}.`)
  return new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

/** One event on one line, fixed widths, so a followed stream lines up. */
export function eventLine(style: Style, e: Ev, nowMs: number): string {
  const store = e.store ?? ''
  return [
    e.receivedAt ?? e.occurredAt ?? '—',
    pad(relTime(e.receivedAt ?? e.occurredAt, nowMs), 12),
    pad(fg(style, STORE_HUES[store] ?? 'grey', storeName(e.store)), 11),
    pad(e.type, 14),
    pad(e.productId ?? '', 14),
    pad(money(e.priceMicros, e.currency), 10, true),
    e.userId ?? dim(style, '(no user id)'),
    e.environment && e.environment !== 'production' ? dim(style, e.environment) : '',
  ].join('  ').replace(/\s+$/, '')
}

export const events: Command = {
  name: 'events',
  summary: 'recent events; --follow prints new ones as they land',
  usage: 'revtile events [--since 24h] [--limit n] [--follow] [--json]',
  details: [
    'Reads GET /admin/events by received time, oldest first, production and sandbox alike.',
    '  --since t      an ISO time or a span back from now: 30m, 12h, 7d (default 24h)',
    '  --limit n      show the last n of them (default 50)',
    '  --follow       keep polling every 5 s and print each new event once; Ctrl-C stops',
    '  --interval s   seconds between polls with --follow (default 5)',
    '  --json         the events as read (one JSON object a line with --follow)',
  ].join('\n'),
  flags: { strings: ['since', 'limit', 'interval'], booleans: ['follow', 'json'] },
  async run(ctx) {
    const { io, args, style } = ctx
    const follow = bool(args, 'follow')
    const limit = int(args, 'limit', 50, 1, 100_000)
    const intervalMs = int(args, 'interval', 5, 1, 3600) * 1000
    const admin = adminFor(ctx)
    const seen = new Seen()
    const print = (list: Landed[]): void => {
      if (ctx.json && follow) { for (const l of list) io.write(JSON.stringify(l.raw) + '\n'); return }
      const now = io.now()
      for (const l of list) io.write(eventLine(style, l.ev, now) + '\n')
    }

    const first = await readSince(admin, sinceArg(str(args, 'since'), io.now(), '24h'), seen)
    const recent = first.landed.slice(-limit)
    if (ctx.json && !follow) { io.write(JSON.stringify(recent.map((l) => l.raw), null, 2) + '\n'); return 0 }
    if (!recent.length && !follow) io.write(dim(style, 'No events in that window.') + '\n')
    print(recent)
    if (!follow) return 0

    const signal = io.interrupt()
    if (!ctx.json) io.error(dim(style, `Following ${admin.target.url} every ${intervalMs / 1000} s. Ctrl-C stops.`) + '\n')
    let since = first.last
    while (!signal.aborted) {
      await io.sleep(intervalMs, signal)
      if (signal.aborted) break
      try {
        const next = await readSince(admin, since, seen)
        since = next.last
        print(next.landed)
      } catch (err) {
        if (!(err instanceof CliError && err.transient)) throw err
        io.error(dim(style, `${err.message} (trying again in ${intervalMs / 1000} s)`) + '\n')
      }
    }
    return 0
  },
}
