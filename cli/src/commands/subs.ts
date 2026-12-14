/** revtile subs: the subscriptions table, newest change first, paged through the cursor. */
import { int, bool, str } from '../args'
import { adminFor, printJson, type Command } from '../command'
import { dim, money, relTime, storeName, table } from '../format'
import { CliError } from '../io'
import { endsAt, isRecord, items, text, toSub } from '../records'

const STORES: Record<string, string> = {
  apple: 'apple', 'app-store': 'apple', appstore: 'apple', ios: 'apple',
  google_play: 'google_play', 'google-play': 'google_play', play: 'google_play', google: 'google_play', android: 'google_play',
  stripe: 'stripe', web: 'stripe',
}
const STATUSES = ['active', 'trialing', 'grace', 'past_due', 'canceled', 'expired', 'refunded']

export function storeArg(v: string | undefined): string | undefined {
  if (v === undefined) return undefined
  const s = STORES[v.toLowerCase()]
  if (!s) throw new CliError(`--store is apple, google_play (or play) or stripe (or web), not ${v}.`)
  return s
}

export const subs: Command = {
  name: 'subs',
  summary: 'subscriptions, newest change first',
  usage: 'revtile subs [--store s] [--status s] [--sandbox] [--limit n | --all] [--json]',
  details: [
    'Reads GET /admin/subscriptions page by page.',
    '  --store s     apple, google_play (play) or stripe (web)',
    `  --status s    ${STATUSES.join(', ')}`,
    '  --sandbox     sandbox rows instead of production',
    '  --limit n     show up to n rows (default 50)',
    '  --all         every row',
    '  --cursor c    start from a cursor a previous page printed',
    '  --json        { items, nextCursor } as read',
  ].join('\n'),
  flags: { strings: ['store', 'status', 'limit', 'cursor'], booleans: ['sandbox', 'all', 'json'] },
  async run(ctx) {
    const { args, io, style } = ctx
    const store = storeArg(str(args, 'store'))
    const status = str(args, 'status')
    if (status !== undefined && !STATUSES.includes(status)) throw new CliError(`--status is one of ${STATUSES.join(', ')}.`)
    const all = bool(args, 'all')
    const limit = all ? Number.POSITIVE_INFINITY : int(args, 'limit', 50, 1, 100_000)
    const environment = bool(args, 'sandbox') ? 'sandbox' : 'production'
    const admin = adminFor(ctx)

    const rows: unknown[] = []
    let cursor = str(args, 'cursor') ?? null
    do {
      const want = Math.min(500, limit - rows.length)
      const body = await admin.get('/admin/subscriptions', { store, status, environment, limit: want, cursor: cursor ?? undefined })
      const page = items(body)
      rows.push(...page)
      const next = isRecord(body) ? text(body.nextCursor) : null
      if (next !== null && next === cursor) throw new CliError('The admin API handed back the same cursor twice; stopping.')
      cursor = next
      if (!page.length) break
    } while (cursor !== null && rows.length < limit)

    if (ctx.json) { printJson(ctx, { items: rows, nextCursor: cursor }); return 0 }
    const now = io.now()
    const list = rows.map(toSub)
    if (!list.length) { io.write(`No ${environment} subscriptions${store ? ` from ${storeName(store)}` : ''}${status ? ` with status ${status}` : ''}.\n`); return 0 }
    io.write(table(style, ['UPDATED', '', 'USER', 'STORE', 'PRODUCT', 'STATUS', 'PRICE', 'RENEWS', 'ENDS', ''], list.map((s) => [
      s.updatedAt ?? '—', relTime(s.updatedAt, now), s.userId ?? dim(style, '(no user id)'), storeName(s.store), s.productId ?? '—', s.status,
      money(s.priceMicros, s.currency), s.autoRenew === null ? '—' : s.autoRenew ? 'yes' : 'no', endsAt(s) ?? '—', relTime(endsAt(s), now),
    ]), [6]))
    io.write(cursor
      ? dim(style, `${list.length} shown; more with --cursor ${cursor} (or --all).`) + '\n'
      : dim(style, `${list.length} ${environment} subscription${list.length === 1 ? '' : 's'}.`) + '\n')
    return 0
  },
}
