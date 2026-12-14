/** revtile export [--format csv|json] [--out file]: every subscription and every event, both
 *  environments, paged through the admin API. */
import { writeFileSync } from 'node:fs'
import { str } from '../args'
import type { Admin } from '../client'
import { adminFor, type Command } from '../command'
import { CliError } from '../io'
import { isRecord, items, text, toEvent, toSub, type Ev, type Sub } from '../records'
import { readSince, Seen } from './events'

export const CSV_COLUMNS = [
  'record', 'id', 'subscription_id', 'user_id', 'store', 'store_ref', 'product_id', 'status', 'type', 'store_type',
  'period_start', 'period_end', 'grace_until', 'auto_renew', 'price', 'currency', 'price_micros', 'environment',
  'occurred_at', 'received_at', 'created_at', 'updated_at',
] as const
type Column = (typeof CSV_COLUMNS)[number]
type CsvRow = Partial<Record<Column, string | number | boolean | null>>

function csvCell(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return ''
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function decimal(micros: number | null): string | null {
  return micros === null ? null : (micros / 1_000_000).toFixed(2)
}

function subRow(s: Sub): CsvRow {
  return {
    record: 'subscription', id: s.id, user_id: s.userId, store: s.store, store_ref: s.storeRef, product_id: s.productId, status: s.status,
    period_start: s.periodStart, period_end: s.periodEnd, grace_until: s.graceUntil, auto_renew: s.autoRenew,
    price: decimal(s.priceMicros), currency: s.currency, price_micros: s.priceMicros, environment: s.environment,
    created_at: s.createdAt, updated_at: s.updatedAt,
  }
}

function eventRow(e: Ev, storeRef: string | null): CsvRow {
  return {
    record: 'event', id: e.id, subscription_id: e.subscriptionId, user_id: e.userId, store: e.store, store_ref: storeRef,
    product_id: e.productId, type: e.type, store_type: e.storeType, price: decimal(e.priceMicros), currency: e.currency,
    price_micros: e.priceMicros, environment: e.environment, occurred_at: e.occurredAt, received_at: e.receivedAt,
  }
}

export function toCsv(subs: unknown[], events: unknown[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  const emit = (r: CsvRow): void => { lines.push(CSV_COLUMNS.map((c) => csvCell(r[c])).join(',')) }
  for (const raw of subs) emit(subRow(toSub(raw)))
  for (const raw of events) emit(eventRow(toEvent(raw), isRecord(raw) ? text(raw.storeRef ?? raw.store_ref) : null))
  return lines.join('\r\n') + '\r\n'
}

async function allSubscriptions(admin: Admin): Promise<unknown[]> {
  const out: unknown[] = []
  let cursor: string | null = null
  do {
    const body: unknown = await admin.get('/admin/subscriptions', { limit: 500, cursor: cursor ?? undefined })
    const page = items(body)
    out.push(...page)
    const next = isRecord(body) ? text(body.nextCursor) : null
    if (next !== null && next === cursor) throw new CliError('The admin API handed back the same cursor twice; stopping.')
    cursor = page.length ? next : null
  } while (cursor)
  return out
}

export const exportCmd: Command = {
  name: 'export',
  summary: 'every subscription and event, as CSV or JSON',
  usage: 'revtile export [--format csv|json] [--out file]',
  details: [
    'Pages through /admin/subscriptions and /admin/events, production and sandbox alike.',
    '  --format f   csv (one header, a `record` column saying subscription or event) or json',
    '               ({ exportedAt, url, subscriptions, events } as read); default from --out\'s',
    '               extension, else json',
    '  --out file   write there instead of stdout',
  ].join('\n'),
  flags: { strings: ['format', 'out'] },
  async run(ctx) {
    const { io, args } = ctx
    const out = str(args, 'out')
    const format = str(args, 'format') ?? (out && /\.csv$/i.test(out) ? 'csv' : 'json')
    if (format !== 'csv' && format !== 'json') throw new CliError('--format is csv or json.')
    const admin = adminFor(ctx)
    if (out && io.stderrIsTTY) io.error('Reading subscriptions…')
    const subs = await allSubscriptions(admin)
    if (out && io.stderrIsTTY) io.error('\r\x1b[2KReading events…')
    const { landed } = await readSince(admin, '1970-01-01T00:00:00Z', new Seen())
    if (out && io.stderrIsTTY) io.error('\r\x1b[2K')
    const events = landed.map((l) => l.raw)
    const body = format === 'csv'
      ? toCsv(subs, events)
      : JSON.stringify({ exportedAt: new Date(io.now()).toISOString().replace(/\.\d{3}Z$/, 'Z'), url: admin.target.url, subscriptions: subs, events }, null, 2) + '\n'
    if (!out) { io.write(body); return 0 }
    writeFileSync(out, body)
    io.write(`Wrote ${subs.length} subscription${subs.length === 1 ? '' : 's'} and ${events.length} event${events.length === 1 ? '' : 's'} to ${out} (${format}).\n`)
    return 0
  },
}
