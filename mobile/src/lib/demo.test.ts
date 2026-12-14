import { describe, expect, it } from 'bun:test'
import type { EventType, FeedEvent } from './api'
import { DEMO_SERVER, DemoApi } from './demo'

const NOW = Date.parse('2026-12-14T18:00:00Z')
const H = 3_600_000
const api = (now = NOW, notify: (t: string, b: string) => Promise<void> = async () => {}, o: { types?: EventType[]; allowed?: boolean } = {}) =>
  new DemoApi(() => now, notify, { types: () => o.types ?? ['started', 'renewed'], allowed: async () => o.allowed ?? true })

async function all(a: DemoApi): Promise<FeedEvent[]> {
  const out: FeedEvent[] = []
  let before: string | undefined
  for (;;) {
    const page = await a.events(before, 50)
    out.push(...page.items)
    if (!page.nextBefore) return out
    before = page.nextBefore
  }
}

describe('the built-in demo (sample data on the phone; it calls no server)', () => {
  it('is a server entry with no URL anyone can reach and no token', () => {
    expect(DEMO_SERVER.url.startsWith('revtile-demo:')).toBe(true)
    expect(DEMO_SERVER.token).toBe('')
  })

  it('pages the feed newest first with no repeats, and nothing in the future', async () => {
    const items = await all(api())
    expect(items.length).toBeGreaterThan(200)
    expect(new Set(items.map((e) => e.id)).size).toBe(items.length)
    const times = items.map((e) => Date.parse(e.occurredAt))
    expect(times.every((t, i) => t <= NOW && (i === 0 || t <= (times[i - 1] ?? Infinity)))).toBe(true)
    expect(items.every((e) => e.productName && e.userId)).toBe(true)
  })

  it('the past never changes as time passes: a week later, the last month up to two days ago is the same', async () => {
    const window = (e: FeedEvent) => Date.parse(e.occurredAt) <= NOW - 48 * H && Date.parse(e.occurredAt) >= NOW - 30 * 24 * H
    const before = (await all(api())).filter(window)
    const later = (await all(api(NOW + 7 * 24 * H + 5 * H))).filter(window)
    expect(before.length).toBeGreaterThan(100)
    expect(later).toEqual(before)
  })

  it('booked money is the feed\'s own charges minus refunds, per currency, and the last 24 hours always has sales', async () => {
    for (const now of [NOW, NOW + 7 * H, NOW + 13 * H, NOW + 101 * H]) {
      const a = api(now)
      const s = await a.status('production')
      const feed = (await all(a)).filter((e) => e.environment === 'production' && Date.parse(e.occurredAt) >= now - 24 * H)
      const want = new Map<string, { micros: number; sales: number }>()
      for (const e of feed) {
        if (!['started', 'converted', 'renewed', 'refunded'].includes(e.type) || !e.currency || e.priceMicros === null) continue
        const w = want.get(e.currency) ?? { micros: 0, sales: 0 }
        w.micros += e.type === 'refunded' ? -e.priceMicros : e.priceMicros
        w.sales += e.type === 'refunded' ? 0 : 1
        want.set(e.currency, w)
      }
      expect(Object.fromEntries((s.booked?.h24 ?? []).map((b) => [b.currency, { micros: b.micros, sales: b.sales }]))).toEqual(Object.fromEntries(want))
      expect((s.booked?.h24 ?? []).reduce((n, b) => n + (b.sales ?? 0), 0)).toBeGreaterThan(0)
    }
  })

  it('the live row adds up: paying splits by store, new subscribers nest, trials ending within 7 days are among the trials', async () => {
    const s = await api().status('production')
    const n = (k: string) => (typeof s[k] === 'number' ? (s[k] as number) : -1)
    expect(n('paying')).toBeGreaterThan(0)
    expect(n('paying_apple') + n('paying_play') + n('paying_stripe')).toBe(n('paying'))
    expect(n('new_5h')).toBeLessThanOrEqual(n('new_12h'))
    expect(n('new_12h')).toBeLessThanOrEqual(n('new_24h'))
    expect(n('trials_end_7d')).toBeLessThanOrEqual(n('trials_active'))
    expect(n('trials_active')).toBeGreaterThan(0)
    expect(s.environment).toBe('production')
  })

  it('has a smaller sandbox side of its own', async () => {
    const prod = await api().status('production')
    const sand = await api().status('sandbox')
    expect(sand.environment).toBe('sandbox')
    expect(Number(sand.paying)).toBeLessThan(Number(prod.paying))
  })

  it('Who answers for a user from the feed with that user\'s own events', async () => {
    const someone = (await all(api())).find((e) => e.type === 'renewed')
    if (!someone?.userId) throw new Error('no renewal in the sample')
    const u = await api().user(someone.userId)
    expect(u.events.length).toBeGreaterThan(0)
    expect(u.events.every((e) => e.userId === someone.userId)).toBe(true)
    expect(u.subscriptions.length).toBe(1)
    expect((await api().user('nobody')).events).toEqual([])
  })

  it('the test notification is a local one, in the server\'s words, with the dinosaur', async () => {
    const sent: string[] = []
    const r = await api(NOW, async (t, b) => { sent.push(`${t}|${b}`) }).test()
    expect(r).toEqual({ ok: true, error: null })
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatch(/^New subscriber 🦖\|Someone just started .+ \((App Store|Play|Stripe)\) for .+\.$/)
  })

  it('push registration and unpairing touch nothing', async () => {
    await api().setPush({ pushToken: null, notifyTypes: [], includeSandbox: true })
    await api().unpair()
  })
})

describe('sample customers', () => {
  it('a user id belongs to one customer: production and sandbox never share one', async () => {
    const a = api()
    const owners = new Map<string, string>()
    for (const e of await all(a)) {
      if (!e.userId) continue
      const who = `${e.environment}:${e.id.split('-')[0]}`
      const seen = owners.get(e.userId)
      if (seen) expect(seen).toBe(who)
      else owners.set(e.userId, who)
    }
  })
})

describe('the demo test notification', () => {
  it('says plainly that notifications are off, and sends nothing, when iOS has them blocked', async () => {
    const sent: string[] = []
    const r = await api(NOW, async (t) => { sent.push(t) }, { allowed: false }).test()
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/Notifications are off for RevTile/)
    expect(sent).toEqual([])
  })
  it('uses the first kind that is switched on, titled as the server titles it', async () => {
    const sent: string[] = []
    await api(NOW, async (t, b) => { sent.push(`${t}|${b}`) }, { types: ['renewed'] }).test()
    expect(sent[0]).toMatch(/^Renewal 🦖\|.+ \((App Store|Play|Stripe)\) just renewed for .+\.$/)
  })
  it('asks for a kind to be switched on when none is', async () => {
    const r = await api(NOW, async () => {}, { types: [] }).test()
    expect(r).toEqual({ ok: false, error: 'Turn on at least one kind of notification first.' })
  })
})

