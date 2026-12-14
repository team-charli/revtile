/**
 * RevTile's dashboard: the counting rules (revtile-logic.js, window.revtileLogic) on fixtures —
 * windows, rates and cuts, periods, the ledger rule for paying on a past day, new and left,
 * churn, trials, money at the sticker price and at the bank, recurring revenue, the weekly and
 * per-store figures, the subscribers list, sandbox and unattributed rows — then the loaders
 * (revtile.js) on the answers the connectors give, the page's structure, the datasets
 * template, the document builder, and one full drawing of the page in happy-dom.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Script, createContext, runInContext, runInNewContext } from 'node:vm'
import { Window } from 'happy-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assertRead, buildDocs, fileNameOf, parseArgs, readDatasetSql } from '../build-docs'

type Win = { days: number; start: string; end: string; prevStart: string; prevEnd: string }
type Row = Record<string, string | number | null>
type Sub = {
  id: string; user_id: string | null; store: string; product_id: string; status: string
  period_start: string | null; period_end: string | null; grace_until: string | null; auto_renew: number
  price_micros: number | null; currency: string | null; environment: string; created_at: string; updated_at: string
}
type Ev = {
  subscription_id: string; store: string; type: string; occurred_at: string; price_micros: number | null
  currency: string | null; user_id: string | null; product_id: string; environment: string
}
type Count = { count: number; by_store: Record<string, number>; unattributed: number }
type AppleBank = { usd: number; by_currency: { currency: string; proceeds: number; usd: number | null }[]; unconverted: string[]; reports_through: string | null; units: number }
type StripeBank = { usd: number; gross: number; fees: number; refunds: number; unconverted: string }
type Recurring = { sticker: number; bank: number; share: number | null; estimated: boolean; count: number; unknown_period: number; unconverted: string[]; by_store: Record<string, { sticker: number; bank: number; count: number }> }
type Logic = {
  DEFAULT_WINDOW: number
  RATES: Record<string, { usd: number; asOf: string }>
  todayKey: (now?: string | number) => string
  addDays: (key: string, n: number) => string
  endOfDayMs: (key: string) => number
  fmtUsd: (n: number) => string
  fmtPct: (s: number | null) => string
  fmtDelta: (n: number) => string
  fmtMoney: (micros: number | null, currency: string | null) => string
  weekStart: (key: string) => string
  storeName: (s: string) => string
  publishedNet: (store: string, usd: number) => number
  toUsd: (amount: number, currency: string) => number | null
  fromMinor: (amount: number, currency: string) => number
  windowDays: (v: unknown) => number
  windowWords: (d: number) => { days: number; label: string; name: string; prev: string }
  windowOf: (days: number, today: string) => Win
  inWindow: (k: string, w: Win) => boolean
  inPrev: (k: string, w: Win) => boolean
  isProduction: (row: { environment?: string | null }) => boolean
  subscriberKey: (row: Partial<Sub> & Partial<Ev>) => string
  periodOf: (row: Partial<Sub>) => { days: number; months: number; name: string; snapped: boolean } | null
  stateAt: (sub: Sub, evs: Ev[], T: number) => string
  payingAt: (subs: Sub[], events: Ev[], T: number) => Count
  trialsAt: (subs: Sub[], events: Ev[], T: number) => Count
  payingSeries: (subs: Sub[], events: Ev[], days: number, today: string, nowMs?: number) => { day: string; paying: number; trials: number; mrr: number }[]
  mrrChange: (subs: Sub[], events: Ev[], w: Win, nowMs?: number) => { start: number; end: number; share: number | null }
  newIn: (events: Ev[], w: Win) => { count: number; before: number; delta: number; by_store: Record<string, number>; unattributed: number }
  leftIn: (events: Ev[], w: Win) => { count: number; expired: number; refunded: number; by_store: Record<string, number> }
  churn: (subs: Sub[], events: Ev[], w: Win, nowMs?: number) => { lost: number; paying_at_start: number; share: number | null }
  cancelsIn: (events: Ev[], w: Win) => { canceled: number; uncanceled: number; refunds: number; refund_usd: number; billing_issues: number }
  trialsIn: (subs: Sub[], events: Ev[], w: Win, today: string, nowMs?: number) => {
    started: number; converted: number; expired: number; ended: number; in_flight: number; wont_renew: number
    conversion_share: number | null; median_trial_to_paid_days: number | null
    ending_7d: { id: string; user_id: string | null; store: string; product_id: string; ends_at: string; day: string; renews: string }[]
  }
  stickerIn: (events: Ev[], w: Win) => { usd: number; by_store: Record<string, number>; charges: number; unpriced: number; unconverted: string[]; by_currency: { currency: string; amount: number }[] }
  recurring: (subs: Sub[], nowMs: number, shares: Record<string, number | null>) => Recurring
  appleBankIn: (rows: Row[], w: Win) => AppleBank
  stripeBankIn: (rows: Row[], w: Win) => StripeBank
  bankIn: (apple: AppleBank | null, stripe: StripeBank | null) => { usd: number; covers: string[]; through: string | null; stripe_connected: boolean }
  measuredShare: (sticker: Record<string, number>, bank: Record<string, number | null>) => Record<string, number | null>
  appleShare: (events: Ev[], apple: Row[], today: string) => number | null
  weeklySticker: (events: Ev[], weeks: number, today: string) => { week: string; usd: number }[]
  weeklyApple: (apple: Row[], weeks: number, today: string) => { week: string; usd: number; reported: boolean }[]
  weeklyStripe: (stripe: Row[], weeks: number, today: string) => { week: string; usd: number }[]
  joinedLeft: (events: Ev[], w: Win) => { week: string; new_subs: number; renewed: number; canceled: number; billing_issues: number; refunded: number; expired: number; net: number }[]
  subscribersTable: (subs: Sub[], events: Ev[], nowMs: number) => { id: string; user: string | null; store: string; product_id: string; price: string; monthly_usd: number | null; period: string | null; since: string; renews: string; status_word: string }[]
  byStore: (live: Row, subs: Sub[], events: Ev[], w: Win, nowMs: number) => { store_id: string; store: string; paying: number; new_in: number; left_in: number; sticker: number; mrr: number }[]
  heroWords: (live: Row) => { new_24h_delta: number; stores_5h: string; stores_12h: string; stores_24h: string; conversion_28d: number | null; paying_delta_28d: number }
}

const here = (name: string): string => fileURLToPath(new URL('../' + name, import.meta.url))
const source = (name: string): string => readFileSync(here(name), 'utf8')

function loadLogic(): Logic {
  const sandbox: { window: { revtileLogic?: Logic } } = { window: {} }
  runInNewContext(source('revtile-logic.js'), sandbox)
  if (!sandbox.window.revtileLogic) throw new Error('revtile-logic.js does not define window.revtileLogic')
  return sandbox.window.revtileLogic
}

const L = loadLogic()
const TODAY = '2026-12-13'
const NOW = Date.parse('2026-12-13T12:00:00Z')
const W28 = L.windowOf(28, TODAY)
const at = (iso: string): number => Date.parse(iso)
const USD = (n: number): number => Math.round(n * 1e6)

function sub(id: string, user_id: string | null, store: string, status: string, start: string, end: string, extra: Partial<Sub> = {}): Sub {
  return {
    id, user_id, store, product_id: 'pro_month', status, period_start: start, period_end: end, grace_until: null, auto_renew: 1,
    price_micros: USD(9.99), currency: 'USD', environment: 'production', created_at: start, updated_at: start, ...extra,
  }
}
function ev(s: Sub, type: string, occurred_at: string, price: number | null = null, currency: string | null = null): Ev {
  return {
    subscription_id: s.id, store: s.store, type, occurred_at, price_micros: price === null ? null : USD(price),
    currency: price === null ? null : currency ?? s.currency, user_id: s.user_id, product_id: s.product_id, environment: s.environment,
  }
}

// A: Stripe, monthly $9.99, since Oct 14, renewed Nov 13 and this morning.
const A = sub('A', 'a', 'stripe', 'active', '2026-12-13T08:00:00Z', '2027-01-13T08:00:00Z', { created_at: '2026-10-14T08:00:00Z' })
// B: App Store, annual $599.99, since Dec 1.
const B = sub('B', 'b', 'apple', 'active', '2026-12-01T10:00:00Z', '2027-12-01T10:00:00Z', { product_id: 'pro_year', price_micros: USD(599.99) })
// C: Play, €9.99 a month, no user id (unattributed), renewal turned off Dec 11.
const C = sub('C', null, 'google_play', 'active', '2026-12-10T09:00:00Z', '2027-01-10T09:00:00Z', { currency: 'EUR', auto_renew: 0, updated_at: '2026-12-11T09:00:00Z' })
// R: Stripe, started Dec 1, refunded yesterday afternoon: access ended then.
const R = sub('R', 'r', 'stripe', 'refunded', '2026-12-01T10:00:00Z', '2027-01-01T10:00:00Z', { updated_at: '2026-12-12T15:00:00Z' })
// T: App Store trial since Dec 9, ends Dec 16, set not to renew.
const T = sub('T', 't', 'apple', 'trialing', '2026-12-09T10:00:00Z', '2026-12-16T10:00:00Z', { auto_renew: 0 })
// X: App Store trial Nov 20 that ended unpaid Nov 27.
const X = sub('X', 'x', 'apple', 'expired', '2026-11-20T10:00:00Z', '2026-11-27T10:00:00Z', { auto_renew: 0, updated_at: '2026-11-27T10:00:00Z' })
// V: App Store trial Nov 25, converted Dec 2 at £9.99.
const V = sub('V', 'v', 'apple', 'active', '2026-12-02T10:00:00Z', '2027-01-02T10:00:00Z', { currency: 'GBP', created_at: '2026-11-25T10:00:00Z' })
// P: Play, since Nov 5, billing failed Dec 5: past due.
const P = sub('P', 'p', 'google_play', 'past_due', '2026-11-05T10:00:00Z', '2026-12-05T10:00:00Z', { updated_at: '2026-12-05T10:05:00Z' })
// S: a sandbox purchase yesterday: stored, never counted.
const S = sub('S', 's', 'apple', 'active', '2026-12-12T10:00:00Z', '2027-01-12T10:00:00Z', { environment: 'sandbox' })

const SUBS: Sub[] = [A, B, C, R, T, X, V, P, S]
const EVENTS: Ev[] = [
  ev(A, 'started', '2026-10-14T08:00:00Z', 9.99), ev(A, 'renewed', '2026-11-13T08:00:00Z', 9.99), ev(A, 'renewed', '2026-12-13T08:00:00Z', 9.99),
  ev(B, 'started', '2026-12-01T10:00:00Z', 599.99),
  ev(C, 'started', '2026-12-10T09:00:00Z', 9.99), ev(C, 'canceled', '2026-12-11T09:00:00Z'),
  ev(R, 'started', '2026-12-01T10:00:00Z', 9.99), ev(R, 'refunded', '2026-12-12T15:00:00Z', 9.99),
  ev(T, 'trial_started', '2026-12-09T10:00:00Z', 0),
  ev(X, 'trial_started', '2026-11-20T10:00:00Z', 0), ev(X, 'expired', '2026-11-27T10:00:00Z'),
  ev(V, 'trial_started', '2026-11-25T10:00:00Z', 0), ev(V, 'converted', '2026-12-02T10:00:00Z', 9.99),
  ev(P, 'started', '2026-11-05T10:00:00Z', 9.99), ev(P, 'billing_issue', '2026-12-05T10:00:00Z'),
  ev(S, 'started', '2026-12-12T10:00:00Z', 9.99),
].reverse() // newest first, as the query orders them
const evsOf = (s: Sub): Ev[] => EVENTS.filter((e) => e.subscription_id === s.id).sort((x, y) => at(x.occurred_at) - at(y.occurred_at))
const EUR = 9.99 * 1.082
const GBP = 9.99 * 1.295731
const cents = (n: number): number => Math.round(n * 100) / 100

const LIVE: Row = {
  now_utc: '2026-12-13T12:00:00Z',
  new_5h: 1, new_5h_apple: 1, new_5h_play: 0, new_5h_stripe: 0,
  new_12h: 2, new_12h_apple: 1, new_12h_play: 0, new_12h_stripe: 1,
  new_24h: 3, new_24h_apple: 2, new_24h_play: 0, new_24h_stripe: 1,
  new_prev_24h: 1, new_prev_24h_apple: 0, new_prev_24h_play: 1, new_prev_24h_stripe: 0,
  paying: 4, paying_apple: 2, paying_play: 1, paying_stripe: 1, unattributed: 1, wont_renew: 1, grace: 0, past_due: 1,
  new_28d: 4, ended_28d: 1,
  trials_active: 1, trials_started_today: 0, trials_end_7d: 1, trials_wont_renew: 1, trials_converted_28d: 1, trials_ended_28d: 2,
}

describe('windows', () => {
  it('takes only the four windows and falls back to 28 days', () => {
    expect(L.windowDays(90)).toBe(90)
    expect(L.windowDays('7')).toBe(7)
    expect(L.windowDays(30)).toBe(28)
    expect(L.windowDays(undefined)).toBe(28)
  })
  it('a 28-day window ends today; the window before ends the day before it starts', () => {
    expect([W28.start, W28.end, W28.prevStart, W28.prevEnd]).toEqual(['2026-11-16', '2026-12-13', '2026-10-19', '2026-11-15'])
  })
  it('a one-day window is today alone', () => {
    const w = L.windowOf(1, TODAY)
    expect([w.start, w.end, w.prevStart, w.prevEnd]).toEqual(['2026-12-13', '2026-12-13', '2026-12-12', '2026-12-12'])
    expect(L.inWindow('2026-12-13', w)).toBe(true)
    expect(L.inWindow('2026-12-12', w)).toBe(false)
    expect(L.inPrev('2026-12-12', w)).toBe(true)
  })
  it('names the window and the window before; weeks start on Monday', () => {
    expect(L.windowWords(28)).toEqual({ days: 28, label: '28 d', name: '28 days', prev: 'the 28 days before' })
    expect(L.windowWords(1).prev).toBe('the day before')
    expect(L.weekStart('2026-12-13')).toBe('2026-12-07')
  })
})

describe('money constants', () => {
  it('published cuts', () => {
    expect(L.publishedNet('apple', 60)).toBeCloseTo(51)
    expect(L.publishedNet('google_play', 60)).toBeCloseTo(51)
    expect(L.publishedNet('stripe', 60)).toBeCloseTo(57.96)
    expect(L.publishedNet('other', 60)).toBe(60)
  })
  it('rates convert, take any case, and refuse an unknown currency', () => {
    expect(L.toUsd(10, 'USD')).toBe(10)
    expect(L.toUsd(10, 'eur')).toBeCloseTo(10.82)
    expect(L.toUsd(10, 'XXX')).toBeNull()
    for (const r of Object.values(L.RATES)) expect(r.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it("Stripe's minor units, zero-decimal currencies included", () => {
    expect(L.fromMinor(999, 'usd')).toBe(9.99)
    expect(L.fromMinor(1200, 'JPY')).toBe(1200)
  })
  it('formats', () => {
    expect(L.fmtUsd(2220)).toBe('$2,220')
    expect(L.fmtUsd(-60)).toBe('−$60')
    expect(L.fmtPct(0.823)).toBe('82%')
    expect(L.fmtPct(null)).toBe('—')
    expect(L.fmtDelta(-3)).toBe('−3')
    expect(L.fmtMoney(USD(599.99), 'usd')).toBe('599.99 USD')
    expect(L.storeName('google_play')).toBe('Play')
    expect(L.storeName('stripe')).toBe('Stripe')
  })
})

describe('periods', () => {
  it('the period comes from the gap between period start and end, snapped to the store periods', () => {
    expect(L.periodOf(A)?.months).toBe(1) // 31 days
    expect(L.periodOf(B)?.months).toBe(12)
    expect(L.periodOf(T)?.name).toBe('week')
    expect(L.periodOf({ period_start: '2026-01-01T00:00:00Z', period_end: '2026-04-01T00:00:00Z' })?.months).toBe(3)
    expect(L.periodOf({ period_start: '2026-01-01T00:00:00Z', period_end: '2026-07-01T00:00:00Z' })?.months).toBe(6)
    expect(L.periodOf({ period_start: '2026-01-01T00:00:00Z', period_end: '2026-01-15T00:00:00Z' })).toMatchObject({ days: 14, snapped: false })
    expect(L.periodOf({ period_start: null, period_end: '2026-01-15T00:00:00Z' })).toBeNull()
  })
  it('an annual $599.99 plan contributes about $50 to monthly recurring revenue', () => {
    const r = L.recurring([B], NOW, {})
    expect(r.sticker).toBeCloseTo(50, 1)
    expect(r.count).toBe(1)
    expect(r.bank).toBeCloseTo((599.99 * 0.85) / 12, 2)
    expect(r.estimated).toBe(true)
  })
})

describe('the ledger: paying on a day', () => {
  it('a subscription refunded yesterday was paying the day before, and not since', () => {
    expect(L.stateAt(R, evsOf(R), L.endOfDayMs('2026-12-11'))).toBe('paying')
    expect(L.stateAt(R, evsOf(R), L.endOfDayMs('2026-12-12'))).toBe('ended')
    expect(L.stateAt(R, evsOf(R), NOW)).toBe('ended')
  })
  it('a past period reads the ledger: a renewal carries it, a trial start is a trial, a later start did not exist yet', () => {
    expect(L.stateAt(A, evsOf(A), at('2026-11-01T00:00:00Z'))).toBe('paying')
    expect(L.stateAt(V, evsOf(V), at('2026-11-28T00:00:00Z'))).toBe('trial')
    expect(L.stateAt(V, evsOf(V), NOW)).toBe('paying')
    expect(L.stateAt(C, evsOf(C), at('2026-12-05T00:00:00Z'))).toBe('none')
    expect(L.stateAt(X, evsOf(X), at('2026-11-22T00:00:00Z'))).toBe('trial')
    expect(L.stateAt(X, evsOf(X), NOW)).toBe('ended')
  })
  it('past due pays until its billing issue, then is not paying', () => {
    expect(L.stateAt(P, evsOf(P), at('2026-11-20T00:00:00Z'))).toBe('paying')
    expect(L.stateAt(P, evsOf(P), NOW)).toBe('billing')
  })
  it('a canceled renewal still pays until the period ends', () => {
    expect(L.stateAt(C, evsOf(C), NOW)).toBe('paying')
    expect(L.stateAt(C, evsOf(C), at('2027-01-11T00:00:00Z'))).toBe('ended')
  })
  it('a period that the ledger never renewed ends after its length plus two days', () => {
    const old = sub('O', 'o', 'stripe', 'active', '2026-12-01T00:00:00Z', '2027-01-01T00:00:00Z')
    const evs = [ev(old, 'started', '2026-09-01T00:00:00Z', 9.99), ev(old, 'renewed', '2026-12-01T00:00:00Z', 9.99)]
    expect(L.stateAt(old, evs, at('2026-09-20T00:00:00Z'))).toBe('paying')
    expect(L.stateAt(old, evs, at('2026-11-15T00:00:00Z'))).toBe('ended')
  })
  it('before the earliest event the page holds, a renewal implies a paid period', () => {
    const early = sub('E', 'e', 'apple', 'active', '2026-12-01T00:00:00Z', '2027-01-01T00:00:00Z', { created_at: '2026-01-01T00:00:00Z' })
    expect(L.stateAt(early, [ev(early, 'renewed', '2026-12-01T00:00:00Z', 9.99)], at('2026-11-20T00:00:00Z'))).toBe('paying')
    expect(L.stateAt(early, [ev(early, 'converted', '2026-12-01T00:00:00Z', 9.99)], at('2026-11-20T00:00:00Z'))).toBe('trial')
  })
  it('a row whose status says access ended, with no such event, ended when it last changed', () => {
    const gone = sub('G', 'g', 'stripe', 'canceled', '2026-12-01T00:00:00Z', '2027-01-01T00:00:00Z', { updated_at: '2026-12-10T00:00:00Z' })
    const evs = [ev(gone, 'started', '2026-12-01T00:00:00Z', 9.99)]
    expect(L.stateAt(gone, evs, at('2026-12-05T00:00:00Z'))).toBe('paying')
    expect(L.stateAt(gone, evs, at('2026-12-11T00:00:00Z'))).toBe('ended')
  })
  it('paying now counts subscribers by store with the unattributed apart; sandbox never counts', () => {
    expect(L.payingAt(SUBS, EVENTS, NOW)).toEqual({ count: 4, by_store: { stripe: 1, apple: 2, google_play: 1 }, unattributed: 1 })
    expect(L.trialsAt(SUBS, EVENTS, NOW).count).toBe(1)
  })
  it('one user is one subscriber however many subscriptions; each unattributed purchase is its own', () => {
    const A2 = sub('A2', 'a', 'apple', 'active', '2026-12-05T00:00:00Z', '2027-01-05T00:00:00Z')
    const N1 = sub('N1', null, 'apple', 'active', '2026-12-05T00:00:00Z', '2027-01-05T00:00:00Z')
    const N2 = sub('N2', null, 'apple', 'active', '2026-12-06T00:00:00Z', '2027-01-06T00:00:00Z')
    const evs = [ev(A, 'started', '2026-12-13T08:00:00Z', 9.99), ev(A2, 'started', '2026-12-05T00:00:00Z', 9.99), ev(N1, 'started', '2026-12-05T00:00:00Z', 9.99), ev(N2, 'started', '2026-12-06T00:00:00Z', 9.99)]
    expect(L.payingAt([A, A2, N1, N2], evs, NOW)).toEqual({ count: 3, by_store: { stripe: 1, apple: 2 }, unattributed: 2 }) // user a's store is the subscription that ends last
    expect(L.subscriberKey(N1)).toBe('s:N1')
    expect(L.subscriberKey(evs[2]!)).toBe('s:N1')
  })
  it('the paying series reads each day at its end and today at now', () => {
    const s = L.payingSeries(SUBS, EVENTS, 90, TODAY, NOW)
    expect(s.length).toBe(90)
    expect(s[s.length - 1]).toEqual({ day: TODAY, paying: 4, trials: 1, mrr: cents(9.99 + 599.99 / 12 + EUR + GBP) })
    expect(s.find((d) => d.day === '2026-12-11')?.paying).toBe(5) // R was still paying
    expect(s.find((d) => d.day === '2026-12-12')?.paying).toBe(4)
    expect(s.find((d) => d.day === '2026-11-28')).toEqual({ day: '2026-11-28', paying: 2, trials: 1, mrr: cents(9.99 + 9.99) }) // A, P; V in its trial
    expect(s.find((d) => d.day === '2026-12-11')?.mrr).toBe(cents(9.99 + 599.99 / 12 + EUR + GBP + 9.99)) // R still paying
  })
})

describe('sandbox rows', () => {
  const sandbox = [S]
  const sEvents = EVENTS.filter((e) => e.subscription_id === 'S')
  it('are never counted, even when a query lets one through', () => {
    expect(L.isProduction(S)).toBe(false)
    expect(L.stateAt(S, sEvents, NOW)).toBe('none')
    expect(L.payingAt(sandbox, sEvents, NOW).count).toBe(0)
    expect(L.newIn(sEvents, W28).count).toBe(0)
    expect(L.stickerIn(sEvents, W28).charges).toBe(0)
    expect(L.recurring(sandbox, NOW, {}).count).toBe(0)
    expect(L.subscribersTable(sandbox, sEvents, NOW)).toEqual([])
  })
})

describe('new, left, churn', () => {
  it('new subscribers: the first paid start per subscriber, by store, a converted trial counting on conversion', () => {
    expect(L.newIn(EVENTS, W28)).toEqual({ count: 4, before: 1, delta: 3, by_store: { apple: 2, google_play: 1, stripe: 1 }, unattributed: 1 })
  })
  it('left: expired or refunded after a paid period; a trial that ended is not a subscriber who left', () => {
    expect(L.leftIn(EVENTS, W28)).toEqual({ count: 1, expired: 0, refunded: 1, by_store: { stripe: 1 } })
  })
  it('recurring revenue now against the window start, read from the ledger', () => {
    const now = cents(9.99 + 599.99 / 12 + EUR + GBP)
    expect(L.mrrChange(SUBS, EVENTS, W28, NOW)).toEqual({ start: cents(9.99 + 9.99), end: now, share: (now - cents(19.98)) / cents(19.98) })
    expect(L.mrrChange([], [], W28, NOW).share).toBeNull()
  })
  it('churn: of those paying at the window start, the share not paying now', () => {
    expect(L.churn(SUBS, EVENTS, W28, NOW)).toEqual({ lost: 1, paying_at_start: 2, share: 0.5 }) // A and P on Nov 16; P is past due
  })
  it('renewals turned off, refunds and billing issues', () => {
    expect(L.cancelsIn(EVENTS, W28)).toEqual({ canceled: 1, uncanceled: 0, refunds: 1, refund_usd: 9.99, billing_issues: 1 })
  })
})

describe('trials', () => {
  it('started, converted, ended unpaid, in flight and ending this week', () => {
    const t = L.trialsIn(SUBS, EVENTS, W28, TODAY, NOW)
    expect([t.started, t.converted, t.expired, t.ended, t.conversion_share, t.in_flight, t.wont_renew]).toEqual([3, 1, 1, 2, 0.5, 1, 1])
    expect(t.median_trial_to_paid_days).toBe(7)
    expect(t.ending_7d.map((r) => [r.id, r.day, r.renews])).toEqual([['T', '2026-12-16', 'no']])
  })
  it('a trialing row whose period ran out with no event counts as ended unpaid', () => {
    const lapsed = sub('Z', 'z', 'google_play', 'trialing', '2026-12-01T00:00:00Z', '2026-12-08T00:00:00Z')
    const t = L.trialsIn([lapsed], [ev(lapsed, 'trial_started', '2026-12-01T00:00:00Z', 0)], W28, TODAY, NOW)
    expect([t.started, t.expired, t.in_flight]).toEqual([1, 1, 0])
  })
})

describe('money', () => {
  it('the sticker price sums each event’s own price across currencies', () => {
    const st = L.stickerIn(EVENTS, W28)
    expect(st.charges).toBe(5) // A this morning, B, C, R, V; R's refund is not a charge
    expect(st.usd).toBe(cents(9.99 + 599.99 + EUR + 9.99 + GBP))
    expect(st.by_store).toEqual({ stripe: 19.98, apple: cents(599.99 + GBP), google_play: cents(EUR) })
    expect(st.by_currency.find((c) => c.currency === 'EUR')?.amount).toBe(9.99)
    expect(st.unconverted).toEqual([])
  })
  it('a currency the table lacks is named and adds nothing; an event with no price is unpriced', () => {
    const n = sub('N', 'n', 'apple', 'active', '2026-12-03T00:00:00Z', '2027-01-03T00:00:00Z', { currency: 'NGN' })
    const st = L.stickerIn([ev(n, 'started', '2026-12-03T00:00:00Z', 5000), ev(n, 'renewed', '2026-12-04T00:00:00Z')], W28)
    expect(st).toMatchObject({ usd: 0, charges: 2, unpriced: 1, unconverted: ['NGN'] })
  })
  it('recurring revenue: every paying subscription by its own price and period, cuts estimated until reports exist', () => {
    const r = L.recurring(SUBS, NOW, {})
    expect(r.count).toBe(4) // A, B, C, V
    expect(r.sticker).toBe(cents(9.99 + 599.99 / 12 + EUR + GBP))
    expect(r.estimated).toBe(true)
    expect(r.by_store.stripe?.bank).toBe(cents(9.99 * 0.971 - 0.3))
  })
  it("recurring revenue uses Apple's measured share where it exists and stays estimated for the others", () => {
    const r = L.recurring(SUBS, NOW, { apple: 0.8 })
    expect(r.by_store.apple?.bank).toBe(cents((599.99 / 12 + GBP) * 0.8))
    expect(r.estimated).toBe(true)
    expect(L.recurring([B], NOW, { apple: 0.8 }).estimated).toBe(false)
    expect(L.measuredShare({ apple: 120, stripe: 0 }, { apple: 96, stripe: 0 })).toEqual({ apple: 0.8, stripe: null })
    expect(L.measuredShare({ apple: 120 }, { apple: null })).toEqual({ apple: null })
  })
  it('a paying row with no period is counted apart and adds nothing', () => {
    const r = L.recurring([sub('Q', 'q', 'stripe', 'active', '', '2027-01-01T00:00:00Z', { period_start: null })], NOW, {})
    expect(r).toMatchObject({ count: 1, unknown_period: 1, sticker: 0 })
  })

  const ap = (day: string, currency: string, proceeds: number): Row =>
    ({ day, country: 'US', currency, product_type: 'IAY', subscription: 'New', units: 1, proceeds, customer_paid: proceeds, customer_currency: currency, reports_through: '' })
  const APPLE: Row[] = [ap('2026-12-02', 'USD', 51), ap('2026-12-03', 'EUR', 44), ap('2026-12-04', 'XXX', 9),
    { day: null, country: null, currency: null, product_type: 'reports', subscription: null, units: 0, proceeds: 0, customer_paid: 0, customer_currency: null, reports_through: '2026-12-11' }]
  const STRIPE: Row[] = [
    { day: '2026-12-05', type: 'charge', currency: 'usd', gross_minor: 6000, fee_minor: 0, net_minor: 6000 },
    { day: '2026-12-06', type: 'fee', currency: 'usd', gross_minor: -204, fee_minor: 0, net_minor: -204 },
    { day: '2026-12-11', type: 'refund', currency: 'usd', gross_minor: -6000, fee_minor: 0, net_minor: -6000 },
    { day: '2026-12-11', type: 'charge', currency: 'jpy', gross_minor: 1000, fee_minor: 0, net_minor: 1000 },
    { day: '2026-12-12', type: 'charge', currency: 'ngn', gross_minor: 50000, fee_minor: 0, net_minor: 50000 },
  ]
  it('apple proceeds convert per currency, name an unknown one, and the summary row carries the report day', () => {
    const a = L.appleBankIn(APPLE, W28)
    expect(a.usd).toBe(cents(51 + 44 * 1.082))
    expect(a.unconverted).toEqual(['XXX'])
    expect(a.reports_through).toBe('2026-12-11')
    expect(a.units).toBe(3)
    expect(a.by_currency.find((c) => c.currency === 'EUR')?.proceeds).toBe(44)
  })
  it("Stripe: charges, refunds and separate fee rows, from minor units, in USD (gross nets the refund rows)", () => {
    expect(L.stripeBankIn(STRIPE, W28)).toEqual({ usd: cents(-2.04 + 1000 * 0.006203), gross: cents(60 - 60 + 1000 * 0.006203), fees: 2.04, refunds: 60, unconverted: 'NGN' })
  })
  it('the bank line names what it covers', () => {
    const a = L.appleBankIn(APPLE, W28)
    expect(L.bankIn(a, null)).toEqual({ usd: a.usd, covers: ['App Store'], through: '2026-12-11', stripe_connected: false })
    const s = L.stripeBankIn(STRIPE, W28)
    expect(L.bankIn(a, s).covers).toEqual(['App Store', 'Stripe'])
  })
  it("Apple's measured share is its bank over its sticker over 90 days, only once a sale is reported", () => {
    expect(L.appleShare(EVENTS, APPLE, TODAY)).toBeCloseTo(cents(51 + 44 * 1.082) / cents(599.99 + GBP), 6)
    expect(L.appleShare(EVENTS, [], TODAY)).toBeNull()
  })
  it('the weeks: the sticker by week, Apple marked where its reports have not reached', () => {
    const st = L.weeklySticker(EVENTS, 13, TODAY)
    expect(st.length).toBe(13)
    expect(st[12]).toEqual({ week: '2026-12-07', usd: cents(EUR + 9.99) }) // C on Dec 10, A this morning
    expect(st.find((w) => w.week === '2026-11-30')?.usd).toBe(cents(599.99 + 9.99 + GBP))
    const wa = L.weeklyApple(APPLE, 13, TODAY)
    expect(wa[12]?.reported).toBe(false)
    expect(wa.find((w) => w.week === '2026-11-30')).toEqual({ week: '2026-11-30', usd: cents(51 + 44 * 1.082), reported: true })
    expect(L.weeklyStripe(STRIPE, 13, TODAY).find((w) => w.week === '2026-11-30')?.usd).toBe(cents(60 - 2.04))
  })
})

describe('the page’s tables', () => {
  it('who joined and who left, by week', () => {
    const j = L.joinedLeft(EVENTS, W28)
    expect(j.map((r) => r.week)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'])
    expect(j[2]).toEqual({ week: '2026-11-30', new_subs: 3, renewed: 0, canceled: 0, billing_issues: 1, refunded: 0, expired: 0, net: 3 })
    expect(j[3]).toEqual({ week: '2026-12-07', new_subs: 1, renewed: 1, canceled: 1, billing_issues: 0, refunded: 1, expired: 0, net: 0 })
    expect(j[1]?.expired).toBe(0) // X's trial ended unpaid
  })
  it('the subscribers: paying newest first, then past due; unattributed shown as such; own price and month', () => {
    const t = L.subscribersTable(SUBS, EVENTS, NOW)
    expect(t.map((r) => [r.id, r.status_word])).toEqual([['C', "won't renew"], ['B', 'paying'], ['V', 'paying'], ['A', 'paying'], ['P', 'past due']])
    expect(t[0]?.user).toBeNull()
    expect(t[1]).toMatchObject({ store: 'App Store', price: '599.99 USD', monthly_usd: 50, period: 'year', since: '2026-12-01' })
    expect(t[2]?.since).toBe('2026-11-25')
  })
  it('by store', () => {
    const rows = L.byStore(LIVE, SUBS, EVENTS, W28, NOW)
    expect(rows.map((r) => [r.store_id, r.paying, r.new_in, r.left_in])).toEqual([['apple', 2, 2, 0], ['google_play', 1, 1, 0], ['stripe', 1, 1, 1]])
    expect(rows[0]?.mrr).toBe(cents(599.99 / 12 + GBP))
  })
  it('hero words', () => {
    expect(L.heroWords(LIVE)).toEqual({ new_24h_delta: 2, stores_5h: 'App Store', stores_12h: 'App Store · Stripe', stores_24h: 'App Store · Stripe', conversion_28d: 0.5, paying_delta_28d: 3 })
  })
})

/* revtile.js against a stand-in for the Dashboard type: it records loaders, calcs and drawings. */
type LoaderFn = (a: { answer: unknown }) => unknown
type Calc = { inputs: string[]; fn: (...rows: unknown[]) => unknown }
type DrawFn = (el: Element) => void
type DrawObj = { mount: (el: Element) => unknown; update: (el: Element, made: unknown) => void; unmount?: (el: Element, made: unknown) => void }
type Status = { status: string; data: unknown; truncated?: boolean }
type PageWindow = { matchMedia: (q: string) => { matches: boolean }; localStorage: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } }
type PageOpts = { osReduce?: boolean; storage?: Map<string, string> }
type Page = { loaders: Map<string, { description: string; fn: LoaderFn }>; calcs: Map<string, Calc>; draws: Map<string, DrawFn | DrawObj>; reruns: string[]; win: PageWindow; storage: Map<string, string> }
/* The page in a stand-in for the Dashboard type. `osReduce` makes matchMedia report the
   operating system's reduced-motion setting as on, which the page must ignore. */
function loadPage(doc: Document | null, data: Map<string, Status> = new Map(), opts: PageOpts = {}): Page {
  const loaders = new Map<string, { description: string; fn: LoaderFn }>()
  const calcs = new Map<string, Calc>()
  const draws = new Map<string, DrawFn | DrawObj>()
  const reruns: string[] = []
  const storage = opts.storage ?? new Map<string, string>()
  const win: PageWindow = {
    matchMedia: (q: string) => ({ matches: !!opts.osReduce && q.includes('reduce') }),
    localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v) } },
  }
  const dash = {
    loader: (id: string, l: { description: string; fn: LoaderFn }) => { loaders.set(id, l) },
    calc: (id: string, c: Calc) => { calcs.set(id, c) },
    draw: (id: string, d?: DrawFn | DrawObj) => { if (d === undefined) reruns.push(id); else draws.set(id, d) },
    onData: () => undefined,
    params: () => ({ window: 28 }),
    setParams: () => undefined,
    data: (id: string): Status => data.get(id) ?? { status: 'loading', data: [] },
    setLink: () => undefined,
  }
  const stubDoc = { querySelectorAll: () => [] }
  const ctx = createContext({
    window: win,
    dash, document: doc ?? stubDoc, location: { hash: '' },
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
  })
  runInContext(source('revtile-logic.js'), ctx)
  runInContext(source('revtile-art.js'), ctx)
  runInContext(source('revtile.js'), ctx)
  return { loaders, calcs, draws, reruns, win, storage }
}
const page = loadPage(null)
const d1 = page.loaders.get('events')?.fn
const ph = page.loaders.get('stripe_proceeds')?.fn
function rowsOf(out: unknown): unknown[] {
  if (typeof out === 'object' && out !== null && 'rows' in out && Array.isArray(out.rows)) return out.rows
  throw new Error('the loader did not return rows')
}

describe('loaders', () => {
  const ROWS = [{ subscription_id: 'A', type: 'renewed', occurred_at: '2026-12-13T08:00:00Z' }]
  it('every dataset has a loader', () => {
    expect([...page.loaders.keys()].sort()).toEqual(['apple_proceeds', 'events', 'live', 'stripe_proceeds', 'subscriptions'])
  })
  it("D1 rows come out of every shape the Cloudflare connector may answer with", () => {
    if (!d1) throw new Error('no D1 loader')
    const shapes: unknown[] = [
      ROWS,
      JSON.stringify(ROWS),
      { content: [{ type: 'text', text: JSON.stringify(ROWS) }] },
      [{ type: 'text', text: JSON.stringify(ROWS) }],
      { result: [{ results: ROWS, success: true, meta: {} }], success: true, errors: [] },
      { result: JSON.stringify(ROWS) },
      '<untrusted-data-abc>\n' + JSON.stringify(ROWS) + '\n</untrusted-data-abc>',
    ]
    for (const s of shapes) expect(rowsOf(d1({ answer: s }))).toEqual(ROWS)
    expect(d1({ answer: [] })).toMatchObject({ rows: [], truncated: false })
  })
  it("a D1 failure fails the source in D1's words", () => {
    if (!d1) throw new Error('no D1 loader')
    expect(() => d1({ answer: { success: false, errors: [{ code: 7500, message: 'no such column: foo' }] } })).toThrow('no such column: foo')
    expect(() => d1({ answer: 'Error: account not authorized' })).toThrow('account not authorized')
  })
  it('5,000 rows marks the list cut', () => {
    if (!d1) throw new Error('no D1 loader')
    expect(d1({ answer: Array.from({ length: 5000 }, (_, i) => ({ i })) })).toMatchObject({ truncated: true })
  })
  it("PostHog's pipe table becomes typed rows, the text columns kept as text", () => {
    if (!ph) throw new Error('no PostHog loader')
    const answer = { query: 'x', results: '<taxonomy_warnings>w</taxonomy_warnings>\nday|type|currency|gross_minor|fee_minor|net_minor\n2026-12-05|charge|usd|6000|0|6000\n2026-12-06|fee|usd|-204|0|-204' }
    expect(rowsOf(ph({ answer }))).toEqual([
      { day: '2026-12-05', type: 'charge', currency: 'usd', gross_minor: 6000, fee_minor: 0, net_minor: 6000 },
      { day: '2026-12-06', type: 'fee', currency: 'usd', gross_minor: -204, fee_minor: 0, net_minor: -204 },
    ])
    expect(() => ph({ answer: 'Error: table stripestripe_charge does not exist' })).toThrow('does not exist')
  })
  it('each loader uses nothing from outside itself', () => {
    for (const [id, l] of page.loaders) {
      const fresh: unknown = new Script('(' + l.fn.toString() + ')').runInNewContext({})
      if (typeof fresh !== 'function') throw new Error(id)
      const answer = id === 'stripe_proceeds' || id === 'apple_proceeds' ? 'day|units\n2026-12-01|3' : '[{"a":1}]'
      expect(() => (fresh as LoaderFn)({ answer }), id).not.toThrow()
    }
  })
})

describe('calcs', () => {
  it('every calc runs on the fixtures', () => {
    const inputs: Record<string, unknown[]> = { live: [LIVE], subscriptions: SUBS, events: EVENTS, apple_proceeds: [], stripe_proceeds: [] }
    for (const [id, c] of page.calcs) {
      const out = c.fn(...c.inputs.map((i) => inputs[i]))
      expect(Array.isArray(out), id).toBe(true)
    }
  })
})

const html = source('index.html')
const js = source('revtile.js')
const template: unknown = JSON.parse(source('datasets.template.json'))
function datasetsOf(t: unknown): Record<string, Record<string, unknown>> {
  if (typeof t !== 'object' || t === null || !('datasets' in t) || typeof t.datasets !== 'object' || t.datasets === null) throw new Error('no datasets')
  const out: Record<string, Record<string, unknown>> = {}
  for (const [k, v] of Object.entries(t.datasets)) if (typeof v === 'object' && v !== null) out[k] = Object.fromEntries(Object.entries(v))
  return out
}
const DATASETS = datasetsOf(template)
const SQL = readDatasetSql()

describe('page structure', () => {
  const CALCS = [...page.calcs.keys()]
  it('is a one-writer page whose every data-draw kind has a drawing', () => {
    expect(html.startsWith('<meta name="dash-one-writer">')).toBe(true)
    const kinds = new Set([...html.matchAll(/data-draw="([a-z-]+)"/g)].map((m) => m[1]))
    expect(kinds.size).toBeGreaterThan(12)
    for (const k of kinds) expect(page.draws.has(k ?? ''), k).toBe(true)
  })
  it('reads only its datasets and calcs', () => {
    for (const m of js.matchAll(/dash\.data\('([a-z_]+)'\)/g)) expect([...Object.keys(DATASETS), ...CALCS], m[1]).toContain(m[1])
    for (const m of html.matchAll(/data-source="([a-z_ ]+)"/g)) for (const id of (m[1] ?? '').split(' ')) expect([...Object.keys(DATASETS), ...CALCS], id).toContain(id)
  })
  it('marks every number with a source and loads its two scripts', () => {
    for (const m of html.matchAll(/<[^>]*data-draw="(tile|delta|stores|as-of|bar|note)"[^>]*>/g)) expect(m[0]).toMatch(/data-source="/)
    for (const m of html.matchAll(/<[^>]*data-draw="(tile|delta)"[^>]*>/g)) expect(m[0]).toMatch(/data-row="0"/)
    expect(html).toContain('<script src="revtile-logic.js"></script>\n<script src="revtile-art.js"></script>\n<script src="revtile.js"></script>')
    expect(html.indexOf('id="truncated"')).toBeLessThan(html.indexOf('id="overview"'))
  })
  it('scopes every style under an rt class', () => {
    const css = (/<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '')
    let checked = 0
    for (const m of css.matchAll(/([^{};]+)\{/g)) {
      const sel = (m[1] ?? '').trim()
      if (sel.startsWith('@') || /^(\d+%|from|to)(\s*,\s*(\d+%|from|to))*$/.test(sel)) continue
      for (const part of sel.split(',')) { expect(part.trim(), sel).toMatch(/^\.rt\b/); checked++ }
    }
    expect(checked).toBeGreaterThan(50)
  })
  it('carries the 8-bit look: black, the palette, four tabs, the dinosaurs, the scenery and the tagline', () => {
    expect(html).toMatch(/\.rt \{[^}]*background: #000/)
    for (const c of ['#2bff3c', '#b65cff', '#19b8a0', '#ff8a1f']) expect(html).toContain(c)
    expect([...html.matchAll(/data-tab="([a-z]+)"/g)].map((m) => m[1])).toEqual(['overview', 'revenue', 'subscriptions', 'stores'])
    for (const id of ['overview', 'revenue', 'subscriptions', 'stores']) expect(html).toMatch(new RegExp('<section class="rt-page" id="' + id + '"'))
    expect((html.match(/<section class="rt-page"[^>]*hidden>/g) ?? []).length).toBe(3)
    for (const d of ['stego', 'raptor', 'bronto', 'trike']) expect(html).toContain('data-draw="dino" data-sprite="' + d + '"')
    for (const sp of ['slime', 'drip', 'palm', 'volcano', 'lava']) expect(html).toContain('data-sprite="' + sp + '"')
    expect(html).toContain('Only dinosaurs stand between you and your money.')
    expect(html).toMatch(/tabular-nums/)
    expect(html).not.toMatch(/<svg/) // every picture is drawn from the sprite table
    expect(html).not.toMatch(/https?:\/\//) // no external fonts or hosts
  })
  it('only revenue figures can be eaten, never a head-count', () => {
    const marks = [...html.matchAll(/<[^>]*data-chomp="[^"]*"[^>]*>/g)].map((m) => m[0])
    expect(marks.length).toBeGreaterThanOrEqual(4)
    for (const m of marks) expect(m, m).toMatch(/data-field="(mrr|revenue_sticker)"/)
    expect(js).toContain("'data-chomp': 'Reached the bank'")
    expect(js).toContain("'data-chomp': r.store + ' revenue'")
  })
  it('the same motion for every viewer: no prefers-reduced-motion, no motion setting, no switch', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? ''
    expect(css).not.toContain('prefers-reduced-motion')
    for (const text of [html, js, source('revtile-art.js'), source('revtile-logic.js'), source('dash-runtime.js')]) {
      expect(text).not.toMatch(/prefers-reduced-motion|matchMedia|revtile\.dinos|data-toggle="dinos"/)
    }
    expect(css).toMatch(/\.rt-dino\.rt-chomping \.rt-snout-open \{ animation:/)
  })
  it('names nothing of the app it was ported from', () => {
    for (const text of [html, js, source('revtile-logic.js'), source('revtile-art.js'), source('datasets.template.json'), source('../worker/src/datasets-sql.json')]) {
      expect(text).not.toMatch(/charli|supabase|learner|replay|crawler|beta_|account_type|ekwgod|artifact\//i)
    }
  })
})

describe('the datasets template', () => {
  it('holds the five datasets, D1 on Cloudflare and the money on PostHog', () => {
    expect(Object.keys(DATASETS)).toEqual(['live', 'subscriptions', 'events', 'apple_proceeds', 'stripe_proceeds'])
    for (const id of ['live', 'subscriptions', 'events']) expect(DATASETS[id]?.connector, id).toBe('Cloudflare')
    for (const id of ['apple_proceeds', 'stripe_proceeds']) expect(DATASETS[id]?.connector, id).toBe('PostHog')
  })
  it('every D1 query only reads, counts production only, and caps its lists at 5,000', () => {
    for (const id of ['live', 'subscriptions', 'events']) {
      const sql = String(SQL[id])
      expect(() => assertRead(sql, id)).not.toThrow()
      expect(sql, id).toContain("environment = 'production'")
    }
    expect(String(SQL.subscriptions)).toMatch(/LIMIT 5000$/)
    expect(String(SQL.events)).toMatch(/LIMIT 5000$/)
  })
  it('keeps the D1 SQL in one place: datasets-sql.json holds every D1 dataset and nothing else, the template none', () => {
    expect(Object.keys(SQL).sort()).toEqual(['events', 'live', 'subscriptions'])
    for (const id of ['live', 'subscriptions', 'events']) expect(DATASETS[id], id).not.toHaveProperty('sql')
  })
  it('the read check refuses a write', () => {
    expect(() => assertRead('DELETE FROM events', 'x')).toThrow('SELECT or WITH')
    expect(() => assertRead('SELECT 1; DROP TABLE events', 'x')).toThrow('one statement')
    expect(() => assertRead('WITH a AS (SELECT 1) INSERT INTO events SELECT * FROM a', 'x')).toThrow('only read')
    expect(() => assertRead("SELECT 'DELETE' AS word", 'x')).not.toThrow()
  })
})

describe('build-docs', () => {
  const docs = buildDocs({ account: 'acct123', database: 'db-456', stripePrefix: 'stripe', applePrefix: '' })
  const byPath = new Map(docs.map((d) => [d.path, d.data]))
  it('writes every document the dashboard needs', () => {
    expect(docs.map((d) => d.path)).toEqual([
      'dash/meta', 'dash/params', 'datasets/live', 'datasets/subscriptions', 'datasets/events', 'datasets/apple_proceeds', 'datasets/stripe_proceeds',
      'files/index.html', 'files/revtile-logic.js', 'files/revtile-art.js', 'files/revtile.js',
    ])
    expect(byPath.get('dash/meta')).toEqual({ title: 'RevTile' })
    expect(byPath.get('dash/params')).toEqual({ window: 28 })
    expect(fileNameOf('files/index.html')).toBe('files_index.html.json')
  })
  it('fills the ids, leaves no placeholder, and keeps each document under 64 KB', () => {
    for (const d of docs) {
      const body = JSON.stringify(d)
      expect(Buffer.byteLength(body), d.path).toBeLessThan(64 * 1024)
      if (!d.path.startsWith('files/')) expect(body, d.path).not.toContain('{{')
    }
  })
  it('a D1 dataset is a live call of the Cloudflare connector’s execute, whose code parses as JavaScript', () => {
    const live = JSON.parse(JSON.stringify(byPath.get('datasets/live'))) as { source: { kind: string; connector: string; tool: string; args: { account_id: string; code: string } }; langs: Record<string, string> }
    expect(live.source).toMatchObject({ kind: 'call', connector: 'Cloudflare', tool: 'execute', args: { account_id: 'acct123' } })
    expect(live.langs).toEqual({ code: 'javascript' })
    expect(live.source.args.code).toContain("path: '/accounts/acct123/d1/database/db-456/query'")
    expect(() => new Script('(' + live.source.args.code + ')')).not.toThrow()
  })
  it('a money dataset is a live call of PostHog’s exec on the prefixed tables', () => {
    const stripe = JSON.stringify(byPath.get('datasets/stripe_proceeds'))
    expect(stripe).toContain('"kind":"call"')
    expect(stripe).toContain('stripestripe_charge')
    expect(stripe).toContain('stripestripe_balancetransaction')
    expect(JSON.stringify(byPath.get('datasets/apple_proceeds'))).toContain(' appstoreconnect_sales_reports')
    const other = buildDocs({ account: 'a', database: 'b', stripePrefix: 'acme_', applePrefix: 'acme_' })
    expect(JSON.stringify(other.find((d) => d.path === 'datasets/apple_proceeds'))).toContain('acme_appstoreconnect_sales_reports')
  })
  it('refuses missing or malformed arguments', () => {
    expect(() => parseArgs(['--account', 'a', '--database', 'b', '--out', '/tmp/x'])).toThrow('usage')
    expect(() => parseArgs(['--account', 'a b', '--database', 'b', '--stripe-prefix', 's', '--out', '/tmp/x'])).toThrow('account')
    expect(() => parseArgs(['--account', 'a', '--database', 'b', '--stripe-prefix', 's;', '--out', '/tmp/x'])).toThrow('prefix')
    expect(parseArgs(['--account', 'a', '--database', 'b', '--stripe-prefix', 'stripe', '--out', '/tmp/x'])).toEqual({ account: 'a', database: 'b', stripePrefix: 'stripe', applePrefix: '', out: '/tmp/x' })
  })
})

describe('the page draws', () => {
  it('fills the cards, the charts, the store bars, the tables and the scenery from the fixtures', () => {
    const win = new Window()
    const doc = win.document
    doc.body.innerHTML = html.replace(/<script[^>]*><\/script>/g, '')
    const data = new Map<string, Status>([
      ['live', { status: 'ok', data: [LIVE] }],
      ['subscriptions', { status: 'ok', data: SUBS }],
      ['events', { status: 'ok', data: EVENTS }],
      ['apple_proceeds', { status: 'error', data: [] }],
      ['stripe_proceeds', { status: 'ok', data: [] }],
    ])
    const p = loadPage(doc as unknown as Document, data, { osReduce: true })
    const raw: Record<string, unknown[]> = { live: [LIVE], subscriptions: SUBS, events: EVENTS, apple_proceeds: [], stripe_proceeds: [] }
    for (const [id, c] of p.calcs) {
      if (c.inputs.includes('apple_proceeds')) { data.set(id, { status: 'error', data: null }); continue }
      data.set(id, { status: 'ok', data: c.fn(...c.inputs.map((i) => raw[i])) })
    }
    const made: [DrawObj, Element, unknown][] = []
    for (const [name, d] of p.draws) {
      for (const e of Array.from(doc.querySelectorAll(`[data-draw="${name}"]`)) as unknown as Element[]) {
        if (typeof d === 'function') d(e)
        else { const m = d.mount(e); d.update(e, m); made.push([d, e, m]) }
      }
    }
    const field = (f: string, src = 'live'): string => (doc.querySelector(`[data-source="${src}"][data-field="${f}"]`)?.textContent ?? '').trim()
    expect(field('new_5h')).toBe('1')
    expect(field('paying')).toBe('4')
    expect(field('unattributed')).toBe('1')
    expect(field('trials_active')).toBe('1')
    expect(field('mrr', 'window_tiles')).toBe(L.fmtUsd(cents(9.99 + 599.99 / 12 + EUR + GBP)))
    expect(field('mrr_change', 'window_tiles')).toMatch(/^\+\d+\.\d%$/)
    expect(field('paying_delta_28d', 'hero_words')).toBe('+3')
    expect(field('churn_share', 'window_tiles')).toBe('50%')
    expect(doc.querySelector('[data-kind="bank"]')?.textContent).toContain('App Store: connect the source')
    expect(doc.querySelectorAll('[data-draw="subscriber-rows"] tr').length).toBe(5)
    expect(doc.querySelector('[data-draw="subscriber-rows"] tr td')?.textContent).toBe('unattributed · Play')
    for (const c of ['mrr-chart', 'paying-chart', 'weekly-chart']) expect(doc.querySelectorAll(`[data-draw="${c}"] svg`).length, c).toBe(1)
    expect(doc.querySelector('[data-draw="mrr-chart"] path')?.getAttribute('d')).toMatch(/^M[\d.]+,[\d.]+(H[\d.]+V[\d.]+)+/) // a staircase
    expect(doc.querySelectorAll('[data-draw="store-bars"] .rt-sbar').length).toBe(6) // two cards, three stores
    expect(doc.querySelectorAll('[data-draw="store-rows"] tr').length).toBe(3)
    expect(doc.querySelectorAll('[data-draw="dino"] button.rt-dino').length).toBe(7) // four on Overview, one on each other tab
    for (const s of Array.from(doc.querySelectorAll('svg.rt-px'))) expect(s.getAttribute('shape-rendering')).toBe('crispEdges')
    for (const [d, e, m] of made) d.unmount?.(e, m)
    win.close()
  })
})

/* The dinosaurs, on one card, with fake timers and a laid-out geometry. */
type Rect = { left: number; right: number; top: number; bottom: number; width: number; height: number; x: number; y: number }
const rect = (left: number, top: number, width: number, height: number): Rect => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top })
function dinoCard(opts: PageOpts = {}): { doc: Document; card: Element; fig: HTMLElement; host: HTMLElement; btn: () => HTMLElement; end: () => void } {
  const win = new Window()
  const doc = win.document as unknown as Document
  doc.body.innerHTML = '<article class="rt-card" id="c"><h3>MRR</h3><span class="rt-big" data-chomp="Monthly recurring revenue">$1,234</span><div class="rt-dino-layer" data-draw="dino" data-sprite="stego" data-scale="3"></div></article>'
  const card = doc.querySelector('.rt-card')
  const fig = doc.querySelector('[data-chomp]')
  const host = doc.querySelector('[data-draw="dino"]')
  if (!card || !(fig instanceof win.HTMLElement) || !(host instanceof win.HTMLElement)) throw new Error('no card')
  const figEl = fig as unknown as HTMLElement
  const hostEl = host as unknown as HTMLElement
  figEl.getBoundingClientRect = () => rect(20, 40, 120, 40) as unknown as DOMRect
  hostEl.getBoundingClientRect = () => rect(0, 0, 400, 160) as unknown as DOMRect
  Object.defineProperty(hostEl, 'clientWidth', { value: 400 })
  Object.defineProperty(hostEl, 'clientHeight', { value: 160 })
  const p = loadPage(doc, new Map(), opts)
  const d = p.draws.get('dino')
  if (!d || typeof d === 'function') throw new Error('no dino drawing')
  const made = d.mount(hostEl)
  d.update(hostEl, made)
  return {
    doc, card, fig: figEl, host: hostEl,
    btn: () => { const b = hostEl.querySelector('button.rt-dino'); if (!b) throw new Error('no dino'); return b as unknown as HTMLElement },
    end: () => { d.unmount?.(hostEl, made); win.close() },
  }
}
const stateOf = (b: HTMLElement): string | null => b.getAttribute('data-state')
const S_ = 1000

describe('the dinosaurs', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  it('walk to a revenue figure and chomp it without changing its text', () => {
    const t = dinoCard()
    expect(stateOf(t.btn())).toBe('home')
    vi.advanceTimersByTime(14 * S_)
    expect(stateOf(t.btn())).toBe('chomping')
    expect(t.fig.classList.contains('rt-chomped')).toBe(true)
    vi.advanceTimersByTime(6 * S_)
    expect(t.fig.style.clipPath).toMatch(/^polygon\(/)
    expect(t.fig.textContent).toBe('$1,234')
    t.end()
  })
  it('a whole figure eaten leaves droppings, keeps its exact text, and tapping the droppings restores it', () => {
    const t = dinoCard()
    vi.advanceTimersByTime(14 * S_ + 125 * S_)
    expect(t.fig.classList.contains('rt-eaten')).toBe(true)
    expect(t.fig.style.clipPath).toBe('inset(0 100% 0 0)')
    expect(t.fig.textContent).toBe('$1,234')
    expect(t.card.getAttribute('aria-label')).toContain('$1,234')
    const poop = t.host.querySelector('.rt-poop')
    expect(poop?.getAttribute('aria-hidden')).toBe('true')
    expect(poop?.querySelectorAll('rect').length).toBeGreaterThan(3)
    expect(['fleeing', 'gone']).toContain(stateOf(t.btn()))
    ;(poop as unknown as HTMLElement).click()
    expect(t.host.querySelector('.rt-poop')).toBeNull()
    expect(t.fig.classList.contains('rt-eaten')).toBe(false)
    expect(t.fig.style.clipPath).toBe('')
    expect(t.card.getAttribute('aria-label')).toBeNull()
    t.end()
  })
  it('an eaten figure is eaten once; a tap on the card gives it back', () => {
    const t = dinoCard()
    vi.advanceTimersByTime(140 * S_ + 220 * S_) // eaten, gone, back again
    expect(t.fig.classList.contains('rt-eaten')).toBe(true)
    expect(t.host.querySelectorAll('.rt-poop').length).toBe(1)
    ;(t.card as unknown as HTMLElement).click()
    expect(t.fig.classList.contains('rt-eaten')).toBe(false)
    expect(t.host.querySelector('.rt-poop')).toBeNull()
    t.end()
  })
  it('a tapped dinosaur visibly runs off the card edge, gives a half-eaten figure back, and returns after 150 to 210 seconds', () => {
    const t = dinoCard()
    vi.advanceTimersByTime(20 * S_)
    expect(stateOf(t.btn())).toBe('chomping')
    const tappedAt = parseFloat(t.btn().style.left)
    t.btn().click()
    expect(t.fig.style.clipPath).toBe('')
    expect(t.fig.classList.contains('rt-chomped')).toBe(false)
    expect(t.btn().classList.contains('rt-face-right')).toBe(true)
    let last = tappedAt, moves = 0
    for (let i = 0; i < 10; i++) { vi.advanceTimersByTime(100); const x = parseFloat(t.btn().style.left); if (x > last) moves++; last = x }
    expect(stateOf(t.btn())).toBe('fleeing') // at 1 s, still running and in sight
    expect(t.btn().hidden).toBe(false)
    expect(t.btn().classList.contains('rt-fleeing')).toBe(true)
    expect(parseFloat(t.btn().style.left)).toBeGreaterThan(tappedAt)
    expect(parseFloat(t.btn().style.left)).toBeLessThan(400)
    expect(moves).toBeGreaterThanOrEqual(8) // small steps, not a few jumps
    vi.advanceTimersByTime(2 * S_)
    expect(stateOf(t.btn())).toBe('gone') // by 3 s, past the edge and hidden
    expect(t.btn().hidden).toBe(true)
    expect(parseFloat(t.btn().style.left)).toBeGreaterThanOrEqual(400)
    vi.advanceTimersByTime(146 * S_)
    expect(stateOf(t.btn())).toBe('gone')
    vi.advanceTimersByTime(63 * S_)
    expect(t.btn().hidden).toBe(false)
    expect(['returning', 'home', 'walking', 'chomping']).toContain(stateOf(t.btn()))
    t.end()
  })
  it('the operating system asking for reduced motion changes nothing: they still wander, eat, drop crumbs and run', () => {
    const t = dinoCard({ osReduce: true })
    vi.advanceTimersByTime(14 * S_)
    expect(stateOf(t.btn())).toBe('chomping')
    vi.advanceTimersByTime(3 * S_)
    expect(t.fig.style.clipPath).toMatch(/^polygon\(/)
    let crumbs = 0
    for (let i = 0; i < 20; i++) { vi.advanceTimersByTime(100); crumbs = Math.max(crumbs, t.host.querySelectorAll('.rt-crumb').length) }
    expect(crumbs).toBeGreaterThan(0)
    t.btn().click()
    vi.advanceTimersByTime(S_)
    expect(stateOf(t.btn())).toBe('fleeing')
    expect(t.btn().hidden).toBe(false)
    vi.advanceTimersByTime(2 * S_)
    expect(stateOf(t.btn())).toBe('gone')
    t.end()
  })
  it('the run takes 1.5 to 2.6 seconds, by distance', () => {
    const t = dinoCard()
    t.btn().click() // from home, near the right edge: the shortest run
    vi.advanceTimersByTime(1400)
    expect(stateOf(t.btn())).toBe('fleeing')
    vi.advanceTimersByTime(1300)
    expect(stateOf(t.btn())).toBe('gone')
    t.end()
  })
})

type Head = { x: number; y: number; closed: string[]; open: string[] }
type Sprite = { body: string[]; head?: Head; legs?: { x: number; rows: string[] } }
type Art = { COLORS: Record<string, string>; SPRITES: Record<string, Sprite>; DINOS: string[]; svgOf: (n: string, s?: number) => Element }
function loadArt(): Art {
  const ctx: { window: { revtileArt?: Art }; document: Document } = { window: {}, document: new Window().document as unknown as Document }
  runInNewContext(source('revtile-art.js'), ctx)
  if (!ctx.window.revtileArt) throw new Error('no revtileArt')
  return ctx.window.revtileArt
}
const ART = loadArt()
const pixels = (rows: string[], ch: string): number => rows.reduce((n, r) => n + [...r].filter((c) => c === ch).length, 0)

describe('the sprites', () => {
  it('use only the palette, and every one draws as crisp rect pixels', () => {
    for (const [name, sp] of Object.entries(ART.SPRITES)) {
      for (const row of [...sp.body, ...(sp.head?.closed ?? []), ...(sp.head?.open ?? []), ...(sp.legs?.rows ?? [])]) for (const ch of row) if (ch !== '.') expect(ART.COLORS, name + ' ' + ch).toHaveProperty(ch)
      const svgEl = ART.svgOf(name, 3)
      expect(svgEl.getAttribute('shape-rendering'), name).toBe('crispEdges')
      expect(svgEl.querySelectorAll('rect').length, name).toBeGreaterThan(2)
    }
  })
  it('every dinosaur has a big head in two frames of one size, closed and open, with an eye in both', () => {
    expect([...ART.DINOS]).toEqual(['stego', 'raptor', 'bronto', 'trike'])
    for (const d of ART.DINOS) {
      const h = ART.SPRITES[d]?.head
      if (!h) throw new Error(d + ' has no head')
      expect(h.open.length, d).toBe(h.closed.length)
      expect(Math.max(...h.open.map((r) => r.length)), d).toBe(Math.max(...h.closed.map((r) => r.length)))
      expect(h.closed.length, d).toBeGreaterThanOrEqual(9)
      for (const frame of [h.closed, h.open]) { expect(pixels(frame, 'K'), d).toBeGreaterThan(0); expect(pixels(frame, 'W'), d).toBeGreaterThan(0) }
      const svgEl = ART.svgOf(d, 3)
      expect(svgEl.querySelectorAll('g.rt-snout-closed rect').length, d).toBeGreaterThan(5)
      expect(svgEl.querySelectorAll('g.rt-snout-open rect').length, d).toBeGreaterThan(5)
    }
  })
  it('the open frame has teeth pointing down, a dark gape and teeth pointing up on the dropped jaw', () => {
    expect(ART.COLORS).toHaveProperty('M')
    for (const d of ART.DINOS) {
      const open = ART.SPRITES[d]?.head?.open ?? []
      const gapeRows = open.map((r, i) => (r.includes('M') ? i : -1)).filter((i) => i >= 0)
      expect(pixels(open, 'M'), d).toBeGreaterThanOrEqual(10)
      const first = Math.min(...gapeRows), last = Math.max(...gapeRows)
      expect(open[first - 1], d + ' upper teeth').toMatch(/^W/) // the row above the gape hangs teeth
      expect(pixels([open[first - 1] ?? ''], 'W'), d).toBeGreaterThanOrEqual(3)
      expect(pixels([open[last] ?? '', open[last + 1] ?? ''], 'W'), d + ' lower teeth').toBeGreaterThanOrEqual(3)
      expect(pixels(ART.SPRITES[d]?.head?.closed ?? [], 'M'), d + ' closed has no gape').toBe(0)
      expect(open.length - 1, d + ' the jaw drops below the gape').toBeGreaterThan(last)
    }
  })
  it("the stegosaurus' head is about a third of its length", () => {
    const sp = ART.SPRITES.stego
    if (!sp?.head) throw new Error('no stego head')
    const headW = Math.max(...sp.head.closed.map((r) => r.length))
    const bodyW = Math.max(...sp.body.map((r) => r.length))
    expect(headW / bodyW).toBeGreaterThanOrEqual(0.3)
  })
  it('chomping swaps the frames with steps(); running moves the legs twice as fast as walking', () => {
    const motion = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? ''
    const rate = (cls: string): number => Number(new RegExp('\\.rt-dino\\.' + cls + ' \\.rt-legs \\{ animation: rt-step ([.\\d]+)s').exec(motion)?.[1])
    expect(rate('rt-fleeing') * 2).toBeCloseTo(rate('rt-walking'))
    expect(motion).toMatch(/\.rt-chomping \.rt-snout-open \{ animation: [a-z-]+ [.\d]+s steps\(1\) infinite; \}/)
    expect(motion).toMatch(/\.rt-chomping \.rt-snout-closed \{ animation: [a-z-]+ [.\d]+s steps\(1\) infinite; \}/)
    expect(html).not.toMatch(/rt-jaw[^-]/)
  })
})

describe('crumbs', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  it('fall only while a dinosaur chomps, and go when it is chased off', () => {
    const t = dinoCard()
    expect(t.host.querySelectorAll('.rt-crumb').length).toBe(0)
    let seen = 0
    for (let i = 0; i < 140; i++) {
      vi.advanceTimersByTime(100)
      const n = t.host.querySelectorAll('.rt-crumb').length
      if (n) expect(stateOf(t.btn()), 'crumbs while ' + stateOf(t.btn())).toBe('chomping')
      seen = Math.max(seen, n)
    }
    expect(stateOf(t.btn())).toBe('chomping')
    expect(seen).toBeGreaterThanOrEqual(3)
    vi.advanceTimersByTime(3 * S_)
    const crumb = t.host.querySelector('.rt-crumb') as unknown as HTMLElement | null
    expect(crumb?.getAttribute('aria-hidden')).toBe('true')
    expect(t.fig.textContent).toBe('$1,234')
    t.btn().click()
    expect(t.host.querySelectorAll('.rt-crumb').length).toBe(0)
    vi.advanceTimersByTime(5 * S_)
    expect(t.host.querySelectorAll('.rt-crumb').length).toBe(0)
    t.end()
  })
  it('none fall when the whole figure is gone', () => {
    const t = dinoCard()
    vi.advanceTimersByTime(140 * S_)
    expect(t.fig.classList.contains('rt-eaten')).toBe(true)
    expect(t.host.querySelectorAll('.rt-crumb').length).toBe(0)
    t.end()
  })
})
