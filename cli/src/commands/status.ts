/** revtile status: the hero, from GET /admin/status (the dashboard's `live` row, its version and mode). */
import { adminFor, printJson, type Command } from '../command'
import { DINO_WIDTH, dinoLines } from '../dino'
import { bold, count, fg, pad, type Style } from '../format'
import { field, isRecord, num, text } from '../records'
import { modeName } from './login'

type Row = Record<string, unknown>

/** The hero as lines, mirroring the skill's `/revtile` hero. */
export function heroLines(style: Style, row: Row, head: { mode: string | null; version: string | null; url: string }): string[] {
  const n = (k: string): string => bold(style, fg(style, 'white', count(num(row[k]))))
  const label = (s: string): string => fg(style, 'soft', pad(s, 17))
  const store = (hue: 'teal' | 'orange' | 'purple', name: string, k: string): string => `${fg(style, hue, name)} ${n(k)}`
  const lines = [
    `${bold(style, fg(style, 'green', 'RevTile'))} · ${modeName(head.mode)} · ${head.version ?? '?'} · ${head.url}`,
    `${label('Paying')}${n('paying')}  (${store('teal', 'App Store', 'paying_apple')} · ${store('orange', 'Play', 'paying_play')} · ${store('purple', 'Stripe', 'paying_stripe')})`,
    `${label('New subscribers')}${n('new_5h')} in 5 h · ${n('new_12h')} in 12 h · ${n('new_24h')} in 24 h (${n('new_prev_24h')} in the 24 h before)`,
    `${label('Trials in flight')}${n('trials_active')} · ${n('trials_started_today')} started today · ${n('trials_end_7d')} ending within 7 days`,
  ]
  const unattributed = num(row.unattributed)
  lines.push(`${label('Unattributed')}${unattributed ? `${n('unattributed')} paying without a user id` : 'none: every paying row has a user id'}`)
  lines.push(`${label('At risk')}${n('wont_renew')} set not to renew · ${n('grace')} in grace · ${n('past_due')} past due`)
  lines.push(`${label('Last 28 days')}${n('new_28d')} new · ${n('ended_28d')} ended · ${n('trials_converted_28d')} trials converted · ${n('trials_ended_28d')} trials ended`)
  return lines
}

export const status: Command = {
  name: 'status',
  summary: 'the hero: new subscribers, paying by store, trials',
  usage: 'revtile status [--json]',
  details: [
    'New subscribers in the last 5, 12 and 24 hours, paying subscribers by store, trials in flight,',
    'paying rows without a user id, and the last 28 days: the dashboard\'s own `live` row, production',
    'only. On a colour terminal a small dinosaur keeps watch beside the numbers.',
    '  --json   the raw answer of /admin/status',
  ].join('\n'),
  flags: { booleans: ['json'] },
  async run(ctx) {
    const admin = adminFor(ctx)
    const body = await admin.get('/admin/status')
    if (ctx.json) { printJson(ctx, body); return 0 }
    const top: Row = isRecord(body) ? body : {}
    const row: Row = isRecord(top.live) ? top.live : top
    const lines = heroLines(ctx.style, row, { mode: text(field(top, 'mode')), version: text(field(top, 'version')), url: admin.target.url })
    if (ctx.style.color) {
      const art = dinoLines()
      const blank = ' '.repeat(DINO_WIDTH)
      ctx.io.write(lines.map((l, i) => `${art[i] ?? blank}  ${l}`).join('\n') + '\n')
    } else {
      ctx.io.write(lines.join('\n') + '\n')
    }
    return 0
  },
}
