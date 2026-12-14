/** revtile who <user-id>: paying or not, until when, through which store, then the history. */
import { adminFor, printJson, type Command } from '../command'
import { bold, fg, money, relTime, storeName, table, when } from '../format'
import { CliError } from '../io'
import { endsAt, isRecord, toEntitlement, toEvent, toSub } from '../records'

export const who: Command = {
  name: 'who',
  summary: 'one user: paying or not, until when, through which store, and their history',
  usage: 'revtile who <user-id> [--json]',
  details: [
    'Reads GET /admin/users/<user-id>: the entitlement your app gets from /entitlement, every',
    'subscription the user holds (sandbox included, marked), and every event, newest first.',
    '  --json   the raw answer',
  ].join('\n'),
  flags: { booleans: ['json'] },
  async run(ctx) {
    const userId = ctx.args.positionals[0]
    if (!userId || ctx.args.positionals.length > 1) throw new CliError('Usage: revtile who <user-id>')
    const body = await adminFor(ctx).get(`/admin/users/${encodeURIComponent(userId)}`)
    if (ctx.json) { printJson(ctx, body); return 0 }
    const o = isRecord(body) ? body : {}
    const ent = toEntitlement(o.entitlement)
    const subs = (Array.isArray(o.subscriptions) ? o.subscriptions : []).map(toSub)
    const events = (Array.isArray(o.events) ? o.events : []).map(toEvent)
    const now = ctx.io.now()
    const { style, io } = ctx

    if (ent.paying) {
      io.write(`${bold(style, userId)}  ${bold(style, fg(style, 'green', 'PAYING'))} through ${storeName(ent.store)}` +
        `${ent.productId ? ` · ${ent.productId}` : ''} · until ${when(ent.until, now)}\n`)
    } else {
      io.write(`${bold(style, userId)}  ${fg(style, 'bad', 'not paying')}${subs.length ? '' : ' (RevTile has no subscription for this user id)'}\n`)
    }

    if (subs.length) {
      io.write(`\n${bold(style, `Subscriptions (${subs.length})`)}\n`)
      io.write(table(style, ['STORE', 'PRODUCT', 'STATUS', 'PRICE', 'RENEWS', 'ENDS', 'ENV'], subs.map((s) => [
        storeName(s.store), s.productId ?? '—', s.status, money(s.priceMicros, s.currency),
        s.autoRenew === null ? '—' : s.autoRenew ? 'yes' : 'no', when(endsAt(s), now), s.environment ?? '—',
      ]), [3]))
    }
    if (events.length) {
      const envOf = new Map(subs.map((s) => [s.id, s.environment]))
      io.write(`\n${bold(style, `History (${events.length}, newest first)`)}\n`)
      io.write(table(style, ['WHEN', '', 'STORE', 'EVENT', 'PRICE', 'STORE SAYS', 'ENV'], events.map((e) => [
        e.occurredAt ?? '—', relTime(e.occurredAt, now), storeName(e.store), e.type, money(e.priceMicros, e.currency),
        e.storeType ?? '—', e.environment ?? (e.subscriptionId ? envOf.get(e.subscriptionId) ?? '—' : '—'),
      ]), [4]))
    }
    return 0
  },
}
