/** Setup's checklist, from GET /admin/setup: what this RevTile has itself seen, never what it was
 *  told. Five lines, each ✓ done, … not yet (with the next step), ✗ blocked, or – off. Shared by
 *  `revtile doctor` and the skill, which reads it to resume a setup. */
import { fg, relTime, type Style } from '../format'
import { field, isRecord, num, text } from '../records'

export type Mark = 'done' | 'not yet' | 'blocked' | 'off'
export interface Item { name: string; mark: Mark; says: string }

const STORE_NAMES: Record<string, string> = { apple: 'App Store', google_play: 'Google Play', stripe: 'Stripe' }

function sub(o: unknown, key: string): Record<string, unknown> {
  const v = isRecord(o) ? field(o, key) : undefined
  return isRecord(v) ? v : {}
}

/** The checklist's items, in setup's order: server, stores, your app, purchase, phone. */
export function checklist(body: unknown, nowMs: number): Item[] {
  const ago = (iso: string | null): string => relTime(iso, nowMs)
  const server = sub(body, 'server')
  const mode = text(field(server, 'mode')) === 'triceratops' ? 'Triceratops Mode (self-hosted)' : 'Raptor Mode (Cloudflare)'
  const items: Item[] = [{ name: 'server', mark: 'done', says: `answering, RevTile ${text(field(server, 'version')) ?? '?'}, ${mode}` }]

  const stores = (isRecord(body) && Array.isArray(body.stores) ? body.stores : []).filter(isRecord)
  const on = stores.filter((s) => field(s, 'configured') === true)
  if (!on.length) items.push({ name: 'stores', mark: 'not yet', says: 'no store is set up: `revtile up --apple-key …` / `--google-service-account …`, or Stripe\'s keys (the skill\'s setup)' })
  else {
    const parts = on.map((s) => {
      const name = STORE_NAMES[text(field(s, 'store')) ?? ''] ?? text(field(s, 'store')) ?? '?'
      const seen = text(field(s, 'lastNotificationAt'))
      return seen ? `${name} delivers (${ago(seen)})` : `${name} set up, no notification yet: send its test notification`
    })
    const quiet = on.some((s) => !text(field(s, 'lastNotificationAt')))
    items.push({ name: 'stores', mark: quiet ? 'not yet' : 'done', says: parts.join('; ') })
  }

  const app = sub(body, 'app')
  const tokens = num(field(app, 'tokensIssued')) ?? 0
  const checked = text(field(app, 'lastEntitlementCheckAt'))
  if (!tokens && !checked) items.push({ name: 'your app', mark: 'not yet', says: 'not yet: your server has asked for no account token. It asks for one per signed-in user (POST /accounts/token), verifies purchases with it, and asks for access (GET /entitlement/<user>); see "Your app\'s side". No app yet? Skip this until there is one.' })
  else if (!checked) items.push({ name: 'your app', mark: 'not yet', says: `${tokens} user${tokens === 1 ? ' has an' : 's have'} account tokens; your server has not yet asked for anyone's access (GET /entitlement/<user>)` })
  else items.push({ name: 'your app', mark: 'done', says: `${tokens} user${tokens === 1 ? ' has an account token' : 's have account tokens'}; your server last checked access ${ago(checked)}` })

  const purchase = sub(body, 'purchase')
  const verified = sub(purchase, 'verifiedForUser')
  const granted = sub(purchase, 'accessGranted')
  const real = text(field(granted, 'production'))
  const sandbox = text(field(granted, 'sandbox'))
  const anyVerified = text(field(verified, 'production')) ?? text(field(verified, 'sandbox'))
  if (real) items.push({ name: 'purchase', mark: 'done', says: `a real customer's purchase unlocked access ${ago(real)}` })
  else if (sandbox) items.push({ name: 'purchase', mark: 'done', says: `a sandbox purchase unlocked access ${ago(sandbox)}. No real customer yet: that is normal until launch` })
  else if (anyVerified) items.push({ name: 'purchase', mark: 'not yet', says: `a purchase reached RevTile for one of your users (${ago(anyVerified)}), and your server has not asked about their access since: open what it unlocks in your app` })
  else items.push({ name: 'purchase', mark: 'not yet', says: 'not proven yet: no purchase has reached RevTile for one of your users. Buy with a sandbox tester (TestFlight, or a Play test track) while signed in to your app, then open what it unlocks' })

  const phone = sub(body, 'phone')
  const paired = num(field(phone, 'paired')) ?? 0
  const error = text(field(phone, 'lastPushError'))
  const delivered = text(field(phone, 'lastDeliveredAt'))
  if (!paired) items.push({ name: 'phone', mark: 'not yet', says: 'none paired: `revtile phone --link` (tap it on the phone) or `revtile phone` (scan its QR code)' })
  else if (error) items.push({ name: 'phone', mark: 'blocked', says: `the last notification failed: ${error}. Open the RevTile app on the phone to register again` })
  else if (delivered) items.push({ name: 'phone', mark: 'done', says: `a notification reached it ${ago(delivered)}` })
  else if (text(field(phone, 'lastPushAt'))) items.push({ name: 'phone', mark: 'not yet', says: 'paired; a test notification was sent, and no phone has said it arrived: open it from the notification, or `revtile phone test`' })
  else items.push({ name: 'phone', mark: 'not yet', says: 'paired; no notification sent yet: `revtile phone test`' })
  return items
}

export function checklistLines(style: Style, items: readonly Item[]): string[] {
  const glyph = (m: Mark): string => m === 'done' ? fg(style, 'green', '✓') : m === 'blocked' ? fg(style, 'bad', '✗') : m === 'off' ? fg(style, 'soft', '–') : fg(style, 'orange', '…')
  return ['Setup, from what RevTile has seen:', ...items.map((i) => ` ${glyph(i.mark)} ${i.name.padEnd(9)} ${i.says}`)]
}
