/** status, who, subs and doctor against the fake admin API. */
import { afterAll, describe, expect, it } from 'bun:test'
import { run } from '../src/main'
import { fakeAdmin, sampleState, TOKEN } from './fake-admin'
import { makeIo, plain, tempHome } from './helpers'

const api = fakeAdmin()
afterAll(() => api.stop())
const env = (extra: Record<string, string> = {}): Record<string, string> => ({ REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN, ...extra })

describe('revtile status', () => {
  it('renders the hero numbers', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['status'], io)).toBe(0)
    const out = io.out()
    expect(out).toContain('1,234')
    expect(out).toMatch(/App Store\s+517/)
    expect(out).toMatch(/Play\s+301/)
    expect(out).toMatch(/Stripe\s+416/)
    expect(out).toMatch(/2 in 5 h/)
    expect(out).toMatch(/4 in 12 h/)
    expect(out).toMatch(/7 in 24 h/)
    expect(out).toContain('38')
    expect(out).toMatch(/3 paying without a user id/)
    expect(out).toMatch(/[Rr]aptor/)
    expect(io.errs()).not.toContain(TOKEN)
  })

  it('is plain with NO_COLOR even on a terminal: no escape codes, no dinosaur', async () => {
    const io = makeIo({ home: tempHome(), env: env({ NO_COLOR: '1' }), tty: true })
    expect(await run(['status'], io)).toBe(0)
    expect(io.out()).not.toContain('\x1b')
    expect(io.out()).not.toMatch(/[▀▄█]/)
  })

  it('is plain when stdout is not a terminal', async () => {
    const io = makeIo({ home: tempHome(), env: env(), tty: false })
    expect(await run(['status'], io)).toBe(0)
    expect(io.out()).not.toContain('\x1b')
  })

  it('on a terminal has colour and one pixel dinosaur beside the numbers, never in place of one', async () => {
    const io = makeIo({ home: tempHome(), env: env(), tty: true })
    expect(await run(['status'], io)).toBe(0)
    const out = io.out()
    expect(out).toContain('\x1b[')
    expect(out).toMatch(/[▀▄█]/)
    const text = plain(out)
    for (const n of ['1,234', '517', '301', '416', '38']) expect(text).toContain(n)
  })

  it('--json prints the raw answer', async () => {
    const io = makeIo({ home: tempHome(), env: env(), tty: true })
    expect(await run(['status', '--json'], io)).toBe(0)
    expect(JSON.parse(io.out())).toEqual(api.state.status)
  })
})

describe('revtile who', () => {
  it('renders the entitlement, the subscriptions and the history', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['who', 'user-1'], io)).toBe(0)
    const out = io.out()
    expect(out).toMatch(/user-1/)
    expect(out).toMatch(/PAYING/)
    expect(out).toContain('App Store')
    expect(out).toContain('pro_yearly')
    expect(out).toContain('$599.99')
    for (const t of ['trial_started', 'converted', 'renewed']) expect(out).toContain(t)
    // newest first
    expect(out.indexOf('renewed')).toBeLessThan(out.indexOf('trial_started'))
    expect(out).toMatch(/ago|in \d/)
    expect(out).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/)
  })

  it('says when a user is not paying', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['who', 'user-4'], io)).toBe(0)
    expect(io.out()).toMatch(/not paying/i)
  })

  it('needs a user id', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['who'], io)).not.toBe(0)
    expect(io.errs()).toContain('revtile who <user-id>')
  })
})

describe('revtile subs', () => {
  it('pages with the cursor until the list ends', async () => {
    const paged = fakeAdmin({ ...sampleState(), pageCap: 2 })
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: paged.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      expect(await run(['subs'], io)).toBe(0)
      const calls = paged.requests.filter((r) => r.path === '/admin/subscriptions')
      expect(calls.length).toBe(2)
      expect(calls[0]?.query.environment).toBe('production')
      expect(calls[0]?.query.cursor).toBeUndefined()
      expect(calls[1]?.query.cursor).toBe('2')
      for (const id of ['user-1', 'user-2', 'user-4']) expect(io.out()).toContain(id)
      expect(io.out()).toContain('$599.99')
      expect(io.out()).toContain('€9.99')
      expect(io.out()).not.toContain('user-5')
    } finally { paged.stop() }
  })

  it('stops at --limit and says how to see more', async () => {
    const paged = fakeAdmin({ ...sampleState(), pageCap: 2 })
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: paged.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      expect(await run(['subs', '--limit', '2'], io)).toBe(0)
      expect(paged.requests.filter((r) => r.path === '/admin/subscriptions').length).toBe(1)
      expect(io.out()).toMatch(/--cursor 2/)
    } finally { paged.stop() }
  })

  it('passes --store, --status and --sandbox through', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    expect(await run(['subs', '--store', 'play', '--status', 'grace', '--json'], io)).toBe(0)
    const call = api.requests.filter((r) => r.path === '/admin/subscriptions').pop()
    expect(call?.query).toMatchObject({ store: 'google_play', status: 'grace', environment: 'production' })
    expect(JSON.parse(io.out()).items.length).toBe(1)
    const sbx = makeIo({ home: tempHome(), env: env() })
    expect(await run(['subs', '--sandbox'], sbx)).toBe(0)
    expect(api.requests.filter((r) => r.path === '/admin/subscriptions').pop()?.query.environment).toBe('sandbox')
    expect(sbx.out()).toContain('user-5')
  })
})

describe('revtile doctor', () => {
  it('reads /health without the token, then the pipes, and gives a one-line fix for a silent store', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    const code = await run(['doctor'], io)
    expect(code).toBe(1)
    const health = api.requests.filter((r) => r.path === '/health').pop()
    expect(health?.auth).toBeNull()
    const out = io.out()
    expect(out).toMatch(/answering/)
    const lines = out.split('\n')
    const fix = lines.filter((l) => /fix:/.test(l))
    expect(fix.length).toBe(1)
    expect(fix[0]).toContain(`${api.url}/stripe/webhook`)
    expect(out).toMatch(/google_play.*off/i)
    expect(out).toMatch(/apple.*3 h ago/)
    expect(out).toMatch(/12 changes in 7 days/)
  })

  it('is happy when every enabled store has been heard within 7 days', async () => {
    const s = sampleState()
    s.pipes = { items: [{ store: 'apple', enabled: true, lastSeenAt: new Date().toISOString(), lastKind: 'TEST', events7d: 0 }] }
    s.devices = s.devices.filter((d) => !d.lastPushError)
    const ok = fakeAdmin(s)
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: ok.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      expect(await run(['doctor'], io)).toBe(0)
      expect(io.out()).not.toMatch(/fix:/)
    } finally { ok.stop() }
  })

  it('prints setup\'s checklist from what RevTile has seen, each unfinished item with its next step', async () => {
    const io = makeIo({ home: tempHome(), env: env() })
    await run(['doctor'], io)
    const out = plain(io.out())
    expect(out).toMatch(/Setup, from what RevTile has seen/)
    expect(out).toMatch(/✓ server\s+answering, RevTile 1\.3\.0, Raptor Mode/)
    expect(out).toMatch(/… your app\s+not yet: your server has asked for no account token/)
    expect(out).toMatch(/… purchase\s+not proven yet: no purchase has reached RevTile/)
    expect(out).toMatch(/… phone\s+paired; a test notification was sent, and no phone has said it arrived/)
  })

  it('names each proof by what it proves: sandbox access is not a real customer, and a phone that confirmed', async () => {
    const s = sampleState()
    const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString()
    s.setup = {
      server: { version: '1.3.0', mode: 'triceratops', instance: 'i', url: 'https://subs.example.com' },
      stores: [{ store: 'apple', configured: true, lastNotificationAt: ago(5), lastNotificationKind: 'SUBSCRIBED' }],
      app: { tokensIssued: 3, firstTokenAt: ago(60), lastEntitlementCheckAt: ago(2) },
      purchase: { verifiedForUser: { sandbox: ago(4), production: null }, accessGranted: { sandbox: ago(3), production: null } },
      phone: { paired: 1, lastPushAt: ago(4), lastPushError: null, lastDeliveredAt: ago(4) },
    }
    const api2 = fakeAdmin(s)
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: api2.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      await run(['doctor'], io)
      const out = plain(io.out())
      expect(out).toMatch(/✓ your app\s+3 users have account tokens; your server last checked access 2 min ago/)
      expect(out).toMatch(/✓ purchase\s+a sandbox purchase unlocked access 3 min ago\. No real customer yet/)
      expect(out).toMatch(/✓ phone\s+a notification reached it 4 min ago/)
      expect(out).toMatch(/Triceratops Mode/)
    } finally { api2.stop() }
  })

  it('a RevTile older than the checklist still gets the rest of doctor', async () => {
    const s = sampleState()
    s.setup = null
    const old = fakeAdmin(s)
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: old.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      await run(['doctor'], io)
      expect(plain(io.out())).toMatch(/checklist needs RevTile 1\.3\.0/)
    } finally { old.stop() }
  })

  it('reports a Worker that does not answer', async () => {
    const s = sampleState()
    s.healthStatus = 500
    const down = fakeAdmin(s)
    try {
      const io = makeIo({ home: tempHome(), env: { REVTILE_URL: down.url, REVTILE_ADMIN_TOKEN: TOKEN } })
      expect(await run(['doctor'], io)).toBe(1)
      expect(io.out()).toMatch(/not answering \(500\)/)
    } finally { down.stop() }
  })
})
