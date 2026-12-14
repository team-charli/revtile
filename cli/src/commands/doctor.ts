/** revtile doctor: is every pipe alive? /health (no token), then each store's last verified
 *  notification and changes in 7 days from /admin/pipes, and one line on how to fix a silent one. */
import { MissingRoute } from '../client'
import { adminFor, printJson, type Command } from '../command'
import { checklist, checklistLines } from './checklist'
import { readPhones, type Phone } from './phone'
import { fg, relTime, type Style } from '../format'
import { field, isRecord, num, text } from '../records'

export interface Pipe {
  store: string
  enabled: boolean | null
  lastSeenAt: string | null
  lastKind: string | null
  events7d: number | null
}

export const STORE_ORDER = ['apple', 'google_play', 'stripe']
const SILENT_MS = 7 * 86_400_000

/** The one step that most often brings a silent store back (the skill's doctor wording). */
export function fixFor(store: string, url: string): string {
  if (store === 'apple') {
    return `fix: in App Store Connect → the app → App Information → App Store Server Notifications, set ${url}/apple/notifications as the Production and Sandbox URL (Version 2), then send a test notification`
  }
  if (store === 'google_play') {
    return 'fix: in Play Console → Monetize with Play → Monetization setup → Real-time developer notifications, check the topic is yours and its push subscription is alive, then press "Send test notification"'
  }
  if (store === 'stripe') {
    return `fix: in Stripe → Developers → Webhooks, check the endpoint ${url}/stripe/webhook is enabled (Stripe disables one that keeps failing), then \`stripe trigger customer.subscription.created\``
  }
  return `fix: check ${store}'s notification URL points at ${url}`
}

function flag(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v
  if (v === 1 || v === '1' || v === 'enabled' || v === 'on') return true
  if (v === 0 || v === '0' || v === 'disabled' || v === 'off') return false
  return null
}

/** /admin/pipes read generously: a list (bare, `items`, `stores` or `pipes`) or a map by store,
 *  fields in either case, rows for the same store from several keys merged. */
export function readPipes(body: unknown): Pipe[] {
  const byStore = new Map<string, Pipe>()
  const take = (o: Record<string, unknown>, storeKey?: string): void => {
    const store = text(field(o, 'store')) ?? storeKey
    if (!store) return
    const p = byStore.get(store) ?? { store, enabled: null, lastSeenAt: null, lastKind: null, events7d: null }
    const enabled = flag(field(o, 'enabled') ?? field(o, 'configured') ?? field(o, 'status'))
    if (enabled !== null) p.enabled = enabled
    const seen = text(field(o, 'lastSeenAt') ?? field(o, 'lastReceived') ?? field(o, 'lastSeen'))
    if (seen) p.lastSeenAt = seen
    const kind = text(field(o, 'lastKind'))
    if (kind) p.lastKind = kind
    const ev = num(field(o, 'events7d') ?? o.events_7d ?? field(o, 'eventsIn7Days') ?? field(o, 'changes7d'))
    if (ev !== null) p.events7d = ev
    byStore.set(store, p)
  }
  const walk = (v: unknown, storeKey?: string): void => {
    if (Array.isArray(v)) { for (const x of v) if (isRecord(x)) take(x, storeKey); return }
    if (!isRecord(v)) return
    if ('store' in v || (storeKey && !STORE_ORDER.some((s) => s in v))) { take(v, storeKey); return }
    for (const [k, x] of Object.entries(v)) {
      if (STORE_ORDER.includes(k)) { if (isRecord(x)) take(x, k); else { const e = flag(x); if (e !== null) take({ enabled: e }, k) } }
      else if (Array.isArray(x) || isRecord(x)) walk(x)
    }
  }
  walk(body)
  return [...byStore.values()].sort((a, b) => STORE_ORDER.indexOf(a.store) - STORE_ORDER.indexOf(b.store))
}

export function isSilent(p: Pipe, nowMs: number): boolean {
  if (p.enabled === false) return false
  if (!p.lastSeenAt) return true
  const t = Date.parse(p.lastSeenAt)
  return !Number.isFinite(t) || nowMs - t > SILENT_MS
}

function pipeLine(style: Style, p: Pipe, nowMs: number): string {
  const name = p.store.padEnd(11)
  if (p.enabled === false) return `   ${name} ${fg(style, 'soft', 'off (not set up on this RevTile)')}`
  const mark = isSilent(p, nowMs) ? fg(style, 'bad', '✗') : fg(style, 'green', '✓')
  const seen = relTime(p.lastSeenAt, nowMs)
  const kind = p.lastKind ? ` (${p.lastKind})` : ''
  const changes = p.events7d === null ? '' : ` · ${p.events7d} changes in 7 days`
  return ` ${mark} ${name} pipe last seen ${seen}${kind}${changes}`
}

export const doctor: Command = {
  name: 'doctor',
  summary: 'what is working: each store\'s notifications, your app\'s side, a purchase, the phone',
  usage: 'revtile doctor [--json]',
  details: [
    'Asks /health (no token), then /admin/pipes: when each store last delivered a verified',
    'notification (test notifications count) and how many changes it brought in 7 days. A store that',
    'is set up but has been silent for more than 7 days (or never spoke) gets the one step that most',
    'often fixes it. Then setup\'s checklist (/admin/setup), from what RevTile has itself seen: the server,',
    'the stores, your app\'s side (account tokens issued, access checked), a purchase that unlocked',
    'access (sandbox or real), and a phone that confirmed a notification. Each item is done, not yet',
    '(with its next step) or blocked. Exits 1 when something is broken; "not yet" is not broken.',
    '  --json   { health, pipes, setup, checklist } as read',
  ].join('\n'),
  flags: { booleans: ['json'] },
  async run(ctx) {
    const { io, style } = ctx
    const admin = adminFor(ctx)
    const url = admin.target.url
    let health = 0
    try { health = (await io.fetch(`${url}/health`)).status } catch { health = 0 }
    const body = await admin.get('/admin/pipes')
    const now = io.now()
    const pipes = readPipes(body)
    const silent = pipes.filter((p) => isSilent(p, now))
    if (ctx.json) {
      let setup: unknown = null
      try { setup = await admin.get('/admin/setup') } catch (err) { if (!(err instanceof MissingRoute)) throw err }
      printJson(ctx, { health, pipes: body, setup, checklist: setup === null ? null : checklist(setup, now) })
      return health === 200 && !silent.length ? 0 : 1
    }

    io.write(health === 200
      ? `${fg(style, 'green', '✓')} RevTile ${url}: answering\n`
      : `${fg(style, 'bad', '✗')} RevTile ${url}: not answering (${health || 'no connection'})\n`)
    for (const p of pipes) {
      io.write(pipeLine(style, p, now) + '\n')
      if (isSilent(p, now)) io.write(`               ${fg(style, 'orange', fixFor(p.store, url))}\n`)
    }
    if (pipes.length && pipes.every((p) => p.enabled === false)) io.write(fg(style, 'soft', '   No store is set up on this RevTile yet: see the README\'s setup for App Store, Google Play and Stripe.') + '\n')
    let phones: Phone[] | null = null
    try { phones = await readPhones(ctx) } catch (err) { if (!(err instanceof MissingRoute)) throw err }
    const failing = (phones ?? []).filter((p) => p.lastPushError)
    if (phones === null) io.write(fg(style, 'soft', '   phones: this RevTile predates 1.3.0 (no phone app)') + '\n')
    else if (!phones.length) io.write(fg(style, 'soft', '   phones: none paired (`revtile phone` pairs one)') + '\n')
    else {
      const unregistered = phones.filter((p) => !p.hasPush).length
      const mark = failing.length ? fg(style, 'bad', '✗') : fg(style, 'green', '✓')
      io.write(` ${mark} ${phones.length} phone${phones.length === 1 ? '' : 's'} paired${unregistered ? ` · ${unregistered} not registered for notifications` : ''}\n`)
      for (const p of failing) io.write(`               ${fg(style, 'orange', `${p.name}: ${p.lastPushError ?? ''}. Open the RevTile app on it to register again, or \`revtile phone revoke ${p.id}\`.`)}\n`)
    }
    // Setup's checklist: what RevTile has seen working, end to end.
    let blocked = false
    try {
      const items = checklist(await admin.get('/admin/setup'), now)
      blocked = items.some((i) => i.mark === 'blocked')
      io.write('\n' + checklistLines(style, items).join('\n') + '\n')
    } catch (err) {
      if (!(err instanceof MissingRoute)) throw err
      io.write('\n' + fg(style, 'soft', 'Setup\'s checklist needs RevTile 1.3.0 or later on the server: `revtile up` updates it.') + '\n')
    }
    return health === 200 && !silent.length && !failing.length && !blocked ? 0 : 1
  },
}
