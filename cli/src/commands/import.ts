/** revtile import stripe | apple [--days 30]: loops the admin API's import pages to the end with
 *  one updating progress line, then the totals. Both are safe to run again: every record is keyed
 *  by its payload hash, so a second run counts what is already there as skipped. */
import { bool, int } from '../args'
import { adminFor, printJson, type Command, type Ctx } from '../command'
import { dim, fg } from '../format'
import { CliError } from '../io'
import { isRecord, num, text } from '../records'

const MAX_PAGES = 100_000

function progress(ctx: Ctx): { show(line: string): void; done(): void } {
  const live = ctx.io.stderrIsTTY && !ctx.json
  let shown = false
  return {
    show: (line) => { if (live) { ctx.io.error(`\r\x1b[2K${line}`); shown = true } },
    done: () => { if (shown) ctx.io.error('\r\x1b[2K') },
  }
}

function isoUtc(ms: number): string {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

export const importCmd: Command = {
  name: 'import',
  summary: 'bring in what the stores already know: Stripe subscriptions, or App Store notification history',
  usage: 'revtile import stripe | revtile import apple [--days 30] [--sandbox]',
  details: [
    'import stripe   every subscription in your Stripe account, 100 at a time, each recorded once as',
    '                its start event with its current state (POST /admin/import/stripe)',
    'import apple    replays the App Store Server API\'s notification history through the same path as',
    '                live notifications (POST /admin/import/apple)',
    '  --days n      how far back for apple, 1 to 180 (Apple keeps 180 days; default 30)',
    '  --sandbox     apple: the sandbox history instead of production',
    '  --json        the totals as JSON',
    'Both are safe to run again: what is already recorded is counted as skipped.',
  ].join('\n'),
  flags: { strings: ['days'], booleans: ['sandbox', 'json'] },
  async run(ctx) {
    const source = ctx.args.positionals[0]
    if (ctx.args.positionals.length !== 1 || (source !== 'stripe' && source !== 'apple')) {
      throw new CliError('Usage: revtile import stripe, or revtile import apple [--days 30]')
    }
    const admin = adminFor(ctx)
    const line = progress(ctx)
    const { io, style } = ctx
    let pages = 0
    let done = 0
    let skipped = 0

    try {
      if (source === 'stripe') {
        if (ctx.args.flags.has('days') || bool(ctx.args, 'sandbox')) throw new CliError('--days and --sandbox are for import apple.')
        let cursor: string | null = null
        do {
          line.show(`Stripe: page ${pages + 1} · ${done} imported · ${skipped} already recorded`)
          const body: unknown = await admin.post('/admin/import/stripe', cursor ? { cursor } : {})
          const o = isRecord(body) ? body : {}
          done += num(o.imported) ?? 0
          skipped += num(o.skipped) ?? 0
          pages++
          const next = text(o.nextCursor)
          if (next !== null && next === cursor) throw new CliError('The admin API handed back the same cursor twice; stopping.')
          cursor = next
        } while (cursor && pages < MAX_PAGES)
        line.done()
        if (ctx.json) { printJson(ctx, { source, imported: done, skipped, pages }); return 0 }
        io.write(`${fg(style, 'green', 'Stripe:')} ${done} imported, ${skipped} already recorded, ${pages} page${pages === 1 ? '' : 's'}.\n`)
        return 0
      }

      const days = int(ctx.args, 'days', 30, 1, 180)
      const sandbox = bool(ctx.args, 'sandbox')
      const end = io.now()
      const window = { startDate: isoUtc(end - days * 86_400_000), endDate: isoUtc(end), ...(sandbox ? { sandbox: true } : {}) }
      let token: string | null = null
      do {
        line.show(`App Store: page ${pages + 1} · ${done} replayed · ${skipped} already recorded`)
        const body: unknown = await admin.post('/admin/import/apple', token ? { ...window, paginationToken: token } : window)
        const o = isRecord(body) ? body : {}
        done += num(o.replayed) ?? 0
        skipped += num(o.skipped) ?? 0
        pages++
        const next = text(o.paginationToken)
        if (next !== null && next === token) throw new CliError('The admin API handed back the same pagination token twice; stopping.')
        token = next
      } while (token && pages < MAX_PAGES)
      line.done()
      if (ctx.json) { printJson(ctx, { source, replayed: done, skipped, pages, days, sandbox }); return 0 }
      io.write(`${fg(style, 'teal', 'App Store:')} ${done} replayed, ${skipped} already recorded, ${pages} page${pages === 1 ? '' : 's'}` +
        ` ${dim(style, `(last ${days} days${sandbox ? ', sandbox' : ''})`)}.\n`)
      return 0
    } catch (err) {
      line.done()
      if (pages) io.error(`Stopped after ${pages} page${pages === 1 ? '' : 's'} (${done} in, ${skipped} skipped); running it again picks up safely.\n`)
      throw err
    }
  },
}
