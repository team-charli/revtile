/** Numbers and times as the app shows them. */
import type { Booked } from './api'

export function formatMoney(micros: number, currency: string): string {
  const amount = micros / 1e6
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

/** The currency sold in most on top, the others under it. There are no exchange rates here, so a
 *  raw amount never decides alone (one sale in won is a huge number); it only breaks a tie. */
export function formatBooked(list: readonly Booked[]): { main: string | null; others: string[] } {
  const sorted = [...list].sort((a, b) => (b.sales ?? 0) - (a.sales ?? 0) || b.micros - a.micros)
  const [first, ...rest] = sorted
  return { main: first ? formatMoney(first.micros, first.currency) : null, others: rest.map((b) => formatMoney(b.micros, b.currency)) }
}

export function formatCount(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? new Intl.NumberFormat('en-US').format(n) : '—'
}

export function relTime(iso: string | null | undefined, nowMs: number): string {
  if (!iso) return '—'
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return '—'
  const s = Math.max(0, Math.round((nowMs - t) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86_400)} d ago`
}

export const STORE_NAMES: Record<string, string> = { apple: 'App Store', google_play: 'Play', stripe: 'Stripe' }
