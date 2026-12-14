/** Output: colour (off with NO_COLOR, off the terminal, or with --json), money from micros, times
 *  as relative and ISO, and aligned tables. */
import type { Io } from './io'

export interface Style {
  color: boolean
}

/** Colour is on for a terminal, unless NO_COLOR is set (any value) or the output is JSON.
 *  FORCE_COLOR (not 0) turns it on off the terminal too. */
export function styleFor(io: Io, json: boolean): Style {
  if (json) return { color: false }
  const no = io.env.NO_COLOR
  if (no !== undefined && no !== '') return { color: false }
  const force = io.env.FORCE_COLOR
  if (force !== undefined && force !== '' && force !== '0') return { color: true }
  return { color: io.stdoutIsTTY }
}

/** The brand colours, as the dashboard draws them. */
export const BRAND = {
  green: [0x2b, 0xff, 0x3c],
  greenDark: [0x0b, 0x4d, 0x12],
  teal: [0x19, 0xb8, 0xa0],
  purple: [0xb6, 0x5c, 0xff],
  orange: [0xff, 0x8a, 0x1f],
  grey: [0xc8, 0xc8, 0xc8],
  soft: [0xa9, 0xa9, 0xa9],
  bad: [0xff, 0x4d, 0x4d],
  white: [0xff, 0xff, 0xff],
} as const satisfies Record<string, readonly [number, number, number]>
export type Hue = keyof typeof BRAND

export function fg(style: Style, hue: Hue, s: string): string {
  if (!style.color) return s
  const [r, g, b] = BRAND[hue]
  return `\x1b[38;2;${r};${g};${b}m${s}\x1b[39m`
}
export function bold(style: Style, s: string): string {
  return style.color ? `\x1b[1m${s}\x1b[22m` : s
}
export function dim(style: Style, s: string): string {
  return style.color ? `\x1b[2m${s}\x1b[22m` : s
}

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g
export function visibleWidth(s: string): number {
  return [...s.replace(ANSI, '')].length
}
export function pad(s: string, width: number, right = false): string {
  const gap = Math.max(0, width - visibleWidth(s))
  return right ? ' '.repeat(gap) + s : s + ' '.repeat(gap)
}

/** `$59.99` from 59_990_000 micros of USD; the currency's own symbol where Intl knows it. */
export function money(micros: number | null, currency: string | null): string {
  if (micros === null || !Number.isFinite(micros)) return '—'
  const amount = micros / 1_000_000
  if (!currency) return amount.toFixed(2)
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export function count(n: number | null): string {
  return n === null ? '?' : n.toLocaleString('en-US')
}

/** "3 h ago", "in 7 days", "just now"; "never" for no time. */
export function relTime(iso: string | null, nowMs: number): string {
  if (!iso) return 'never'
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return iso
  const diff = t - nowMs
  const abs = Math.abs(diff)
  const min = Math.round(abs / 60_000)
  let span: string
  if (abs < 60_000) return 'just now'
  if (min < 60) span = `${min} min`
  else if (abs < 48 * 3_600_000) span = `${Math.round(abs / 3_600_000)} h`
  else span = `${Math.round(abs / 86_400_000)} days`
  return diff < 0 ? `${span} ago` : `in ${span}`
}

/** The ISO time and how far it is from now: `2026-12-13T09:00:00Z (3 h ago)`. */
export function when(iso: string | null, nowMs: number): string {
  if (!iso) return '—'
  return `${iso} (${relTime(iso, nowMs)})`
}

export const STORE_NAMES: Record<string, string> = { apple: 'App Store', google_play: 'Play', stripe: 'Stripe' }
export function storeName(store: string | null): string {
  return store ? STORE_NAMES[store] ?? store : '—'
}
export const STORE_HUES: Record<string, Hue> = { apple: 'teal', google_play: 'orange', stripe: 'purple' }

/** Rows under a header, columns padded to their widest cell; `right` columns align right. */
export function table(style: Style, headers: readonly string[], rows: readonly (readonly string[])[], right: readonly number[] = []): string {
  const widths = headers.map((h, i) => Math.max(visibleWidth(h), ...rows.map((r) => visibleWidth(r[i] ?? ''))))
  const line = (cells: readonly string[]): string =>
    cells.map((c, i) => pad(c, widths[i] ?? 0, right.includes(i))).join('  ').replace(/\s+$/, '')
  return [dim(style, line(headers)), ...rows.map(line)].join('\n') + '\n'
}
