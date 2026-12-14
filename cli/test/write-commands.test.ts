/** events (and --follow), import and export against the fake admin API. */
import { afterAll, describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { run } from '../src/main'
import { fakeAdmin, iso, sampleState, TOKEN } from './fake-admin'
import { makeIo, tempHome } from './helpers'

const api = fakeAdmin()
afterAll(() => api.stop())
const env = (url = api.url): Record<string, string> => ({ REVTILE_URL: url, REVTILE_ADMIN_TOKEN: TOKEN })
const count = (hay: string, needle: string): number => hay.split(needle).length - 1

describe('revtile events', () => {
  it('lists recent events oldest to newest with money and times', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['events'], io)).toBe(0)
    const out = io.out()
    expect(out.indexOf('trial_started')).toBeLessThan(out.indexOf('renewed'))
    expect(out).toContain('$59.99')
    expect(out).toContain('€9.99')
    expect(out).toMatch(/\d+ h ago/)
    const call = api.requests.filter((r) => r.path === '/admin/events')[0]
    expect(call?.query.since).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('asks from a second before the last event seen and prints an event in that same second once', async () => {
    const s = { ...sampleState(), sinceInclusive: false }
    const last = s.events[s.events.length - 1]!
    const twin = fakeAdmin(s)
    try {
      const io = makeIo({
        home: tempHome(),
        env: env(twin.url),
        onSleep: (t, n) => {
          if (n === 1) s.events.push({ ...last, id: 'ev_twin', type: 'uncanceled', receivedAt: last.receivedAt })
          if (n === 2) t.ctrlC()
        },
      })
      expect(await run(['events', '--follow'], io)).toBe(0)
      expect(count(io.out(), 'uncanceled')).toBe(1)
      expect(count(io.out(), 'renewed')).toBe(1)
    } finally { twin.stop() }
  })

  it('--follow polls every 5 s from lastReceivedAt and prints only new events, then stops on Ctrl-C', async () => {
    const s = sampleState()
    const follow = fakeAdmin(s)
    try {
      const lastBefore = s.events[s.events.length - 1]?.receivedAt
      const io = makeIo({
        home: tempHome(),
        env: env(follow.url),
        onSleep: (t, n) => {
          if (n === 1) s.events.push({ ...s.events[0]!, id: 'ev_new', type: 'canceled', storeType: 'customer.subscription.updated', receivedAt: iso(Date.now() + 1000), occurredAt: iso(Date.now()) })
          if (n === 3) t.ctrlC()
        },
      })
      expect(await run(['events', '--follow'], io)).toBe(0)
      expect(io.sleeps.every((ms) => ms === 5000)).toBe(true)
      expect(io.sleeps.length).toBe(3)
      const out = io.out()
      for (const t of ['trial_started', 'converted', 'billing_issue', 'renewed', 'canceled']) expect(count(out, t)).toBe(1)
      const polls = follow.requests.filter((r) => r.path === '/admin/events')
      expect(polls.length).toBeGreaterThanOrEqual(3)
      expect(polls[1]?.query.since).toBe(iso(Date.parse(lastBefore!) - 1000))
    } finally { follow.stop() }
  })

  it('--json --follow prints one JSON event per line', async () => {
    const io = makeIo({ home: tempHome(), env: env(), onSleep: (t) => t.ctrlC() })
    expect(await run(['events', '--follow', '--json'], io)).toBe(0)
    const lines = io.out().trim().split('\n')
    expect(lines.length).toBe(4)
    expect(JSON.parse(lines[0]!).type).toBe('trial_started')
  })
})

describe('revtile import', () => {
  it('import stripe loops the pages to the end and totals them', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['import', 'stripe'], io)).toBe(0)
    const calls = api.requests.filter((r) => r.path === '/admin/import/stripe')
    expect(calls.map((c) => (c.body as { cursor?: string }).cursor)).toEqual([undefined, 'sub_100', 'sub_200'])
    expect(io.out()).toMatch(/238 imported/)
    expect(io.out()).toMatch(/3 already recorded/)
    expect(io.out()).toMatch(/3 pages/)
  })

  it('shows one updating progress line on a terminal', async () => {
    const io = makeIo({ home: tempHome(), env: env(), tty: true })
    expect(await run(['import', 'stripe'], io)).toBe(0)
    expect(io.errs()).toContain('\r')
    expect(io.errs().split('\n').length).toBeLessThanOrEqual(2)
  })

  it('import apple --days 30 asks for that window and follows the pagination token', async () => {
    const now = Date.parse('2026-12-13T12:00:00Z')
    const io = makeIo({ home: tempHome(), env: env(), now })
    expect(await run(['import', 'apple', '--days', '30'], io)).toBe(0)
    const calls = api.requests.filter((r) => r.path === '/admin/import/apple')
    expect(calls.length).toBe(2)
    const first = calls[0]?.body as { startDate: string; endDate: string; paginationToken?: string }
    expect(first.endDate).toBe('2026-12-13T12:00:00Z')
    expect(first.startDate).toBe('2026-11-13T12:00:00Z')
    expect(first.paginationToken).toBeUndefined()
    expect((calls[1]?.body as { paginationToken?: string }).paginationToken).toBe('tok_1')
    expect(io.out()).toMatch(/27 replayed/)
    expect(io.out()).toMatch(/3 already recorded/)
  })

  it('refuses an unknown source', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['import', 'paypal'], io)).not.toBe(0)
    expect(io.errs()).toMatch(/stripe.*apple/)
  })
})

describe('revtile export', () => {
  it('writes every subscription and event as CSV with a header', async () => {
    const dir = tempHome()
    const out = join(dir, 'book.csv')
    const io = makeIo({ home: dir, env: env() })
    expect(await run(['export', '--format', 'csv', '--out', out], io)).toBe(0)
    const lines = readFileSync(out, 'utf8').trim().split('\n')
    expect(lines[0]).toMatch(/^record,id,subscription_id,user_id,store,/)
    expect(lines.filter((l) => l.startsWith('subscription,')).length).toBe(5)
    expect(lines.filter((l) => l.startsWith('event,')).length).toBe(4)
    expect(lines.some((l) => l.includes('sub_1') && l.includes('599.99'))).toBe(true)
    expect(io.out()).toMatch(/5 subscriptions and 4 events/)
  })

  it('pages through both lists', async () => {
    const paged = fakeAdmin({ ...sampleState(), pageCap: 2, sinceInclusive: false })
    try {
      const io = makeIo({ home: tempHome(), env: env(paged.url) })
      expect(await run(['export', '--format', 'csv'], io)).toBe(0)
      const lines = io.out().trim().split('\n')
      expect(lines.filter((l) => l.startsWith('subscription,')).length).toBe(5)
      expect(lines.filter((l) => l.startsWith('event,')).length).toBe(4)
      expect(paged.requests.filter((r) => r.path === '/admin/subscriptions').length).toBe(3)
    } finally { paged.stop() }
  })

  it('writes JSON to stdout with no --out', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['export', '--format', 'json'], io)).toBe(0)
    const body = JSON.parse(io.out())
    expect(body.subscriptions.length).toBe(5)
    expect(body.events.length).toBe(4)
  })
})
