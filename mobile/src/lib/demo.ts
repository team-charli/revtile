/**
 * "See the demo": a RevTile that lives on this phone. Sample customers are drawn from a fixed
 * seed, one chance every three hours, so the book keeps moving (new sales, renewals, trials ending)
 * and the past never changes as time passes. It answers like a server (DemoApi has DeviceApi's
 * calls) but calls none: no address, no token, nothing leaves the phone. Its test notification is
 * a local one.
 */
import { type Booked, type Environment, EVENT_TYPES, type EventType, type FeedEvent, type Status, type UserAnswer } from './api'
import { EVENT_NAMES, STORE_NAMES } from './format'

export const DEMO_SERVER = { name: 'RevTile demo (sample data)', url: 'revtile-demo:', token: '' }

const H = 3_600_000
const DAY = 24 * H
const SLOT = 3 * H
/** A sample subscription lasts at most 379 days (a 14-day trial, then a year), so 420 days back keeps the
 *  last 41 days fixed as time passes; only the far end of the feed ages out. */
const HORIZON_SLOTS = Math.ceil((420 * DAY) / SLOT)
const CHANCE: Record<Environment, number> = { production: 0.5, sandbox: 0.12 }

type Store = 'apple' | 'google_play' | 'stripe'
type Plan = 'pro_monthly' | 'pro_yearly' | 'starter_monthly'
const PLANS: Record<Plan, { name: string; days: number; price: Record<string, number> }> = {
  pro_monthly: { name: 'Pro (monthly)', days: 30, price: { USD: 9.99, EUR: 9.99, GBP: 8.99, JPY: 1500 } },
  pro_yearly: { name: 'Pro (yearly)', days: 365, price: { USD: 59.99, EUR: 59.99, GBP: 54.99, JPY: 9000 } },
  starter_monthly: { name: 'Starter (monthly)', days: 30, price: { USD: 4.99, EUR: 4.99, GBP: 4.49, JPY: 750 } },
}
const NAMES = ['maya', 'leo', 'ana', 'ben', 'cho', 'dev', 'eli', 'fay', 'gus', 'hana', 'ivo', 'jun', 'kai', 'lia', 'mo', 'nia', 'omar', 'pia', 'raj', 'sol', 'tess', 'uma', 'vik', 'wen', 'yara', 'zoe']

/** mulberry32 over a seed mixed from the slot and the environment. */
function rngFor(slot: number, env: Environment): () => number {
  let a = (Math.imul(slot, 2654435761) ^ (env === 'sandbox' ? 0x5bd1e995 : 0x1b873593)) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Customer {
  id: string
  userId: string
  env: Environment
  store: Store
  plan: Plan
  currency: string
  price: number
  start: number
  trialEnd: number | null
  /** When paid time starts (null: a trial that never converted). */
  paidStart: number | null
  /** When it stops (expires or is refunded). */
  end: number
  events: { type: EventType; at: number; charge: boolean }[]
}

const cache = new Map<string, Customer | null>()

function customer(slot: number, env: Environment): Customer | null {
  const key = `${env}:${slot}`
  if (cache.has(key)) return cache.get(key) ?? null
  const r = rngFor(slot, env)
  let c: Customer | null = null
  if (r() < CHANCE[env]) {
    const start = Math.round((slot * SLOT + r() * SLOT) / 1000) * 1000
    const s = r()
    const store: Store = s < 0.45 ? 'apple' : s < 0.75 ? 'google_play' : 'stripe'
    const p = r()
    const plan: Plan = p < 0.55 ? 'pro_monthly' : p < 0.8 ? 'pro_yearly' : 'starter_monthly'
    const m = r()
    const currency = m < 0.7 ? 'USD' : m < 0.85 ? 'EUR' : m < 0.95 ? 'GBP' : 'JPY'
    const price = Math.round((PLANS[plan].price[currency] ?? 0) * 1_000_000)
    const period = PLANS[plan].days * DAY
    const events: Customer['events'] = []
    let trialEnd: number | null = null
    let paidStart: number | null = start
    let end: number
    if (r() < 0.35) {
      trialEnd = start + (r() < 0.5 ? 7 : 14) * DAY
      events.push({ type: 'trial_started', at: start, charge: false })
      if (r() < 0.6) {
        paidStart = trialEnd
        events.push({ type: 'converted', at: trialEnd, charge: true })
      } else {
        paidStart = null
        events.push({ type: 'expired', at: trialEnd, charge: false })
      }
    } else {
      events.push({ type: 'started', at: start, charge: true })
    }
    end = trialEnd ?? start
    if (paidStart !== null) {
      const periods = PLANS[plan].days === 30 ? 1 + Math.floor(r() * 7) : 1
      const refund = r() < 0.04
      const cancelAt = r()
      if (refund) {
        end = paidStart + 2 * DAY
        events.push({ type: 'refunded', at: end, charge: true }, { type: 'expired', at: end + 1000, charge: false })
      } else {
        for (let i = 1; i < periods; i++) events.push({ type: 'renewed', at: paidStart + i * period, charge: true })
        end = paidStart + periods * period
        events.push({ type: 'canceled', at: Math.round(end - period * (1 - cancelAt) * 0.9), charge: false }, { type: 'expired', at: end, charge: false })
      }
    }
    const name = NAMES[slot % NAMES.length] ?? 'sam'
    c = { id: `${env === 'sandbox' ? 's' : 'p'}${slot}`, userId: `${name}-${env === 'sandbox' ? 's' : ''}${(slot * 7919) % 10000}`, env, store, plan, currency, price, start, trialEnd, paidStart, end, events }
  }
  cache.set(key, c)
  return c
}

function customers(now: number, env: Environment): Customer[] {
  const last = Math.floor(now / SLOT)
  const out: Customer[] = []
  for (let slot = last - HORIZON_SLOTS; slot <= last; slot++) {
    const c = customer(slot, env)
    if (c && c.start <= now) out.push(c)
  }
  return out
}

const iso = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z')

function feedOf(c: Customer, now: number): FeedEvent[] {
  return c.events.filter((e) => e.at <= now).map((e, i) => ({
    id: `${c.id}-${i}`,
    store: c.store,
    type: e.type,
    productId: c.plan,
    productName: PLANS[c.plan].name,
    userId: c.userId,
    environment: c.env,
    occurredAt: iso(e.at),
    receivedAt: iso(e.at),
    priceMicros: e.charge ? c.price : null,
    currency: e.charge ? c.currency : null,
  }))
}

const newestFirst = (a: FeedEvent, b: FeedEvent) => (a.occurredAt === b.occurredAt ? (a.id < b.id ? 1 : -1) : a.occurredAt < b.occurredAt ? 1 : -1)

function booked(events: FeedEvent[], since: number): Booked[] {
  const by = new Map<string, Booked>()
  for (const e of events) {
    if (Date.parse(e.occurredAt) < since || !e.currency || e.priceMicros === null) continue
    if (!['started', 'converted', 'renewed', 'refunded'].includes(e.type)) continue
    const b = by.get(e.currency) ?? { currency: e.currency, micros: 0, sales: 0 }
    b.micros += e.type === 'refunded' ? -e.priceMicros : e.priceMicros
    b.sales = (b.sales ?? 0) + (e.type === 'refunded' ? 0 : 1)
    by.set(e.currency, b)
  }
  return [...by.values()]
}

const paidNow = (c: Customer, now: number) => c.paidStart !== null && c.paidStart <= now && now < c.end
const trialNow = (c: Customer, now: number) => c.trialEnd !== null && c.start <= now && now < c.trialEnd

function money(micros: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(micros / 1_000_000)
}

/** Each kind's notification text, in the server's words (worker/src/copy.ts). */
function bodyFor(type: EventType, product: string, store: string, price: string): string {
  const bodies: Record<EventType, string> = {
    started: `Someone just started ${product} (${store}) for ${price}.`,
    trial_started: `Someone just started a ${product} trial (${store}).`,
    converted: `A trial just turned into ${product} (${store}) for ${price}.`,
    renewed: `${product} (${store}) just renewed for ${price}.`,
    canceled: `Someone turned off auto-renew on ${product} (${store}).`,
    uncanceled: `Someone turned auto-renew back on for ${product} (${store}).`,
    billing_issue: `A ${product} payment failed (${store}).`,
    recovered: `A failed ${product} payment went through (${store}).`,
    expired: `A ${product} subscription ended (${store}).`,
    refunded: `${store} refunded ${price} of ${product}.`,
  }
  return bodies[type]
}

export interface DemoOptions {
  /** The kinds switched on for this demo (Settings). */
  types?: () => readonly EventType[]
  /** Whether iOS or Android lets RevTile show notifications. */
  allowed?: () => Promise<boolean>
}

export class DemoApi {
  constructor(
    private readonly now: () => number = Date.now,
    private readonly notify: (title: string, body: string) => Promise<void> = async () => {},
    private readonly opts: DemoOptions = {},
  ) {}

  private all(): FeedEvent[] {
    const t = this.now()
    return [...customers(t, 'production'), ...customers(t, 'sandbox')].flatMap((c) => feedOf(c, t)).sort(newestFirst)
  }

  async status(environment: Environment): Promise<Status> {
    const t = this.now()
    const cs = customers(t, environment)
    const paying = cs.filter((c) => paidNow(c, t))
    const trials = cs.filter((c) => trialNow(c, t))
    const newSince = (h: number) => cs.filter((c) => c.start >= t - h * H).length
    const events = cs.flatMap((c) => feedOf(c, t))
    return {
      environment,
      version: 'demo',
      mode: 'demo',
      paying: paying.length,
      paying_apple: paying.filter((c) => c.store === 'apple').length,
      paying_play: paying.filter((c) => c.store === 'google_play').length,
      paying_stripe: paying.filter((c) => c.store === 'stripe').length,
      new_5h: newSince(5),
      new_12h: newSince(12),
      new_24h: newSince(24),
      trials_active: trials.length,
      trials_end_7d: trials.filter((c) => (c.trialEnd ?? 0) <= t + 7 * DAY).length,
      booked: { h24: booked(events, t - DAY), d30: booked(events, t - 30 * DAY) },
    }
  }

  async events(before?: string, limit = 50): Promise<{ items: FeedEvent[]; nextBefore: string | null }> {
    let list = this.all()
    if (before) {
      const cut = before.lastIndexOf('|')
      const at = before.slice(0, cut)
      const id = before.slice(cut + 1)
      list = list.filter((e) => e.occurredAt < at || (e.occurredAt === at && e.id < id))
    }
    const items = list.slice(0, limit)
    const last = items.at(-1)
    return { items, nextBefore: list.length > limit && last ? `${last.occurredAt}|${last.id}` : null }
  }

  async user(userId: string): Promise<UserAnswer> {
    const t = this.now()
    const c = [...customers(t, 'production'), ...customers(t, 'sandbox')].find((x) => x.userId === userId)
    if (!c) return { entitlement: { paying: false, store: null, productId: null, until: null }, subscriptions: [], events: [] }
    const paying = paidNow(c, t)
    const status = paying ? 'active' : trialNow(c, t) ? 'trialing' : 'expired'
    return {
      entitlement: { paying, store: paying ? c.store : null, productId: paying ? c.plan : null, until: paying ? iso(c.end) : null },
      subscriptions: [{ id: c.id, store: c.store, productId: c.plan, status, environment: c.env, periodEnd: iso(c.trialEnd && !c.paidStart ? c.trialEnd : c.end) }],
      events: feedOf(c, t).sort(newestFirst),
    }
  }

  async setPush(_p: { pushToken: string | null; notifyTypes: readonly EventType[]; includeSandbox: boolean }): Promise<void> {}

  /** The demo has no server to tell. */
  async delivered(_device: string): Promise<boolean> {
    return false
  }

  /** A local notification, in the server's words, for the first kind switched on. Says so plainly when
   *  the phone has notifications off or no kind is on, and sends nothing then. */
  async test(): Promise<{ ok: boolean; error: string | null }> {
    if (this.opts.allowed && !(await this.opts.allowed())) {
      return { ok: false, error: 'Notifications are off for RevTile. Turn them on in Settings, then try again.' }
    }
    const types = this.opts.types ? this.opts.types() : ['started' as const]
    const type = EVENT_TYPES.find((t) => types.includes(t))
    if (!type) return { ok: false, error: 'Turn on at least one kind of notification first.' }
    const sample = this.all().find((e) => e.environment === 'production' && e.currency !== null) ?? null
    const product = sample?.productName ?? PLANS.pro_monthly.name
    const store = STORE_NAMES[sample?.store ?? 'apple'] ?? 'App Store'
    const price = money(sample?.priceMicros ?? 9_990_000, sample?.currency ?? 'USD')
    await this.notify(`${EVENT_NAMES[type]} 🦖`, bodyFor(type, product, store, price))
    return { ok: true, error: null }
  }

  async unpair(): Promise<void> {}
}
