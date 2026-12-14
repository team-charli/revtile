/** revtile phone: pair a phone with this RevTile (a QR code to scan with the RevTile app), then
 *  list, revoke or test paired phones. The pair URL carries the device's token: it is printed to
 *  your own terminal only, and `phone list` never shows one. */
import { bool, int, str } from '../args'
import { adminFor, printJson, type Command, type Ctx } from '../command'
import { bold, dim, fg, relTime, table } from '../format'
import { CliError } from '../io'
import { qrLines } from '../qr'
import { isRecord, text } from '../records'

const POLL_MS = 2000

export interface Phone {
  id: string
  name: string
  hasPush: boolean
  demo: boolean
  lastSeenAt: string | null
  lastPushAt: string | null
  lastPushError: string | null
}

export function toPhone(v: unknown): Phone | null {
  if (!isRecord(v)) return null
  const id = text(v.id)
  if (!id) return null
  return {
    id,
    name: text(v.name) ?? id,
    hasPush: v.hasPush === true,
    demo: v.demo === true,
    lastSeenAt: text(v.lastSeenAt),
    lastPushAt: text(v.lastPushAt),
    lastPushError: text(v.lastPushError),
  }
}

export async function readPhones(ctx: Ctx): Promise<Phone[]> {
  const body = await adminFor(ctx).get('/admin/devices')
  const items = isRecord(body) && Array.isArray(body.items) ? body.items : []
  return items.map(toPhone).filter((p): p is Phone => p !== null)
}

function pick(phones: Phone[], ref: string): Phone {
  const byId = phones.find((p) => p.id === ref)
  if (byId) return byId
  const byName = phones.filter((p) => p.name === ref)
  if (byName.length === 1 && byName[0]) return byName[0]
  if (byName.length > 1) throw new CliError(`${byName.length} phones are named "${ref}": use the id from \`revtile phone list\`.`)
  throw new CliError(`No paired phone has the id or name "${ref}". \`revtile phone list\` shows them.`)
}

function testLine(ctx: Ctx, name: string, answer: unknown): boolean {
  const ok = isRecord(answer) && answer.ok === true
  const error = isRecord(answer) ? text(answer.error) : null
  ctx.io.write(ok
    ? `${fg(ctx.style, 'green', '✓')} ${name}: test notification sent\n`
    : `${fg(ctx.style, 'bad', '✗')} ${name}: ${error ?? 'the test notification was not sent'}\n`)
  return ok
}

async function pair(ctx: Ctx): Promise<number> {
  const { io, style, args } = ctx
  const name = str(args, 'name')?.trim() || 'phone'
  const waitS = int(args, 'wait', 120, 0, 3600)
  const admin = adminFor(ctx)
  const made = await admin.post('/admin/devices', { name })
  const id = isRecord(made) ? text(made.id) : null
  const pairUrl = isRecord(made) ? text(made.pairUrl) : null
  if (!id || !pairUrl) throw new CliError(`${admin.target.url} answered the pairing without an id and a pair URL.`)
  if (ctx.json) { printJson(ctx, { id, pairUrl }); return 0 }
  // For an agent: just the link, which the user taps on the phone that has the RevTile app.
  if (bool(args, 'link')) { io.write(`${pairUrl}\n`); return 0 }

  io.write(`${bold(style, `Pair "${name}"`)}: open the RevTile app and scan this, or paste the link below.\n\n`)
  for (const line of qrLines(pairUrl)) io.write(`  ${line}\n`)
  io.write(`\n${pairUrl}\n${dim(style, 'This link holds the phone\'s key: share it with no one. `revtile phone revoke` takes it back.')}\n`)
  if (waitS === 0) return 0

  io.write(dim(style, `\nWaiting up to ${waitS} s for the phone to register for notifications. Ctrl-C stops.`) + '\n')
  const signal = io.interrupt()
  const polls = Math.max(1, Math.ceil((waitS * 1000) / POLL_MS))
  for (let i = 0; i < polls && !signal.aborted; i++) {
    await io.sleep(POLL_MS, signal)
    if (signal.aborted) break
    const me = (await readPhones(ctx)).find((p) => p.id === id)
    if (!me) throw new CliError(`"${name}" was unpaired while waiting.`)
    if (me.hasPush) {
      io.write(`${fg(style, 'green', '✓')} ${name} registered for notifications\n`)
      return testLine(ctx, name, await admin.post(`/admin/devices/${encodeURIComponent(id)}/test`, {})) ? 0 : 1
    }
  }
  io.write(`${fg(style, 'orange', '…')} ${name} has not registered for notifications yet. Open the app and allow notifications, then \`revtile phone test\`.\n`)
  return 1
}

async function list(ctx: Ctx): Promise<number> {
  const phones = await readPhones(ctx)
  if (ctx.json) { printJson(ctx, phones); return 0 }
  if (!phones.length) { ctx.io.write('No phones are paired yet: `revtile phone` pairs one.\n'); return 0 }
  const now = ctx.io.now()
  ctx.io.write(table(ctx.style, ['NAME', 'ID', 'NOTIFICATIONS', 'LAST SEEN', 'LAST PUSH', 'PROBLEM'], phones.map((p) => [
    p.demo ? `${p.name} (demo)` : p.name, p.id, p.hasPush ? 'on' : 'not registered', relTime(p.lastSeenAt, now),
    relTime(p.lastPushAt, now), p.lastPushError ? fg(ctx.style, 'bad', p.lastPushError) : '—',
  ])))
  return 0
}

async function revoke(ctx: Ctx, ref: string | undefined): Promise<number> {
  if (!ref) throw new CliError('Usage: revtile phone revoke <id|name>')
  const p = pick(await readPhones(ctx), ref)
  await adminFor(ctx).delete(`/admin/devices/${encodeURIComponent(p.id)}`)
  ctx.io.write(`${fg(ctx.style, 'green', '✓')} ${p.name} is unpaired: its key no longer works.\n`)
  return 0
}

async function test(ctx: Ctx, ref: string | undefined): Promise<number> {
  const phones = await readPhones(ctx)
  const targets = ref ? [pick(phones, ref)] : phones.filter((p) => p.hasPush)
  if (!targets.length) throw new CliError('No paired phone has registered for notifications yet.')
  let ok = true
  for (const p of targets) ok = testLine(ctx, p.name, await adminFor(ctx).post(`/admin/devices/${encodeURIComponent(p.id)}/test`, {})) && ok
  return ok ? 0 : 1
}

export const phone: Command = {
  name: 'phone',
  summary: 'pair a phone with the RevTile app (a QR code), then list, revoke or test paired phones',
  usage: 'revtile phone [--name <name>] [--wait <seconds>] [--json] [--link] | phone list | phone revoke <id|name> | phone test [<id|name>]',
  details: [
    'revtile phone            makes a pairing and prints it as a QR code and a link, then waits for the',
    '                         phone to register for notifications and sends it a test one.',
    '  --name <name>          what the phone is called in lists (default "phone")',
    '  --wait <seconds>       how long to wait for it to register (default 120; 0 does not wait)',
    '  --json                 { id, pairUrl } and nothing else',
    '  --link                 only the revtile://pair link (for an agent to hand you to tap on your phone)',
    'revtile phone list       paired phones: notifications on, last seen, last push, any problem',
    'revtile phone revoke X   unpairs a phone by id or name; its key stops working at once',
    'revtile phone test [X]   a test notification to one phone, or to every phone with notifications on',
    'Needs RevTile 1.3.0 or later.',
  ].join('\n'),
  flags: { strings: ['name', 'wait'], booleans: ['json', 'link'] },
  async run(ctx) {
    const [sub, ref, extra] = ctx.args.positionals
    if (extra !== undefined) throw new CliError(`Usage: ${phone.usage}`)
    if (sub === undefined) return pair(ctx)
    if (sub === 'list') return list(ctx)
    if (sub === 'revoke') return revoke(ctx, ref)
    if (sub === 'test') return test(ctx, ref)
    throw new CliError(`Unknown: revtile phone ${sub}. Usage: ${phone.usage}`)
  },
}
