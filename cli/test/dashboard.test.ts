/** revtile dashboard: the page on 127.0.0.1 behind a random path segment, its scripts, D1
 *  datasets proxied with the admin token held server-side, PostHog from the shell or missing. */
import { afterAll, describe, expect, it } from 'bun:test'
import { startDashboard } from '../src/commands/dashboard'
import { run } from '../src/main'
import { fakeAdmin, TOKEN } from './fake-admin'
import { makeIo, tempHome } from './helpers'

const api = fakeAdmin()
afterAll(() => api.stop())
const target = { url: api.url, token: TOKEN }

describe('revtile dashboard', () => {
  it('binds 127.0.0.1 under a random 32-hex path segment', async () => {
    const io = makeIo({ home: tempHome() })
    const a = await startDashboard({ io, target, port: 0 })
    const b = await startDashboard({ io, target, port: 0 })
    try {
      const u = new URL(a.url)
      expect(u.hostname).toBe('127.0.0.1')
      expect(a.address).toBe('127.0.0.1')
      expect(u.pathname).toMatch(/^\/[0-9a-f]{32}\/$/)
      expect(new URL(b.url).pathname).not.toBe(u.pathname)
    } finally { a.stop(); b.stop() }
  })

  it('serves the wrapped page with dash-runtime.js before the page scripts, and the scripts themselves', async () => {
    const d = await startDashboard({ io: makeIo({ home: tempHome() }), target, port: 0 })
    try {
      const res = await fetch(d.url)
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toContain('text/html')
      expect(res.headers.get('referrer-policy')).toBe('no-referrer')
      const html = await res.text()
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true)
      const runtime = html.indexOf('<script src="dash-runtime.js"')
      expect(runtime).toBeGreaterThan(0)
      expect(runtime).toBeLessThan(html.indexOf('<script src="revtile-logic.js"'))
      expect(html).toContain('data-params="{&quot;window&quot;:28}"')
      expect(html).not.toContain(TOKEN)
      for (const f of ['dash-runtime.js', 'revtile-logic.js', 'revtile-art.js', 'revtile.js']) {
        const r = await fetch(d.url + f)
        expect(r.status).toBe(200)
        expect(r.headers.get('content-type')).toContain('javascript')
        expect((await r.text()).length).toBeGreaterThan(1000)
      }
      expect((await fetch(d.url + 'params.json')).status).toBe(404)
    } finally { d.stop() }
  })

  it('answers 404 for a wrong path segment, the bare root and a foreign Host', async () => {
    const d = await startDashboard({ io: makeIo({ home: tempHome() }), target, port: 0 })
    try {
      const u = new URL(d.url)
      const wrong = `${u.origin}/${'0'.repeat(32)}/`
      expect((await fetch(wrong)).status).toBe(404)
      expect((await fetch(`${u.origin}/${'0'.repeat(32)}/api/datasets/live`)).status).toBe(404)
      expect((await fetch(`${u.origin}/`)).status).toBe(404)
      expect((await fetch(d.url, { headers: { host: 'evil.example' } })).status).toBe(404)
    } finally { d.stop() }
  })

  it('proxies a D1 dataset from /admin/datasets/:id with the token, and the browser never sees it', async () => {
    const d = await startDashboard({ io: makeIo({ home: tempHome() }), target, port: 0 })
    try {
      const res = await fetch(d.url + 'api/datasets/live')
      expect(res.status).toBe(200)
      const text = await res.text()
      expect(JSON.parse(text)).toEqual({ status: 'ok', columns: ['paying'], rows: [{ paying: 1234 }] })
      expect(text).not.toContain(TOKEN)
      for (const [, v] of res.headers) expect(v).not.toContain(TOKEN)
      const seen = api.requests.filter((r) => r.path === '/admin/datasets/live').pop()
      expect(seen?.auth).toBe(`Bearer ${TOKEN}`)
    } finally { d.stop() }
  })

  it('answers missing for a PostHog dataset with no PostHog keys in the shell, and for an unknown id', async () => {
    const d = await startDashboard({ io: makeIo({ home: tempHome() }), target, port: 0 })
    try {
      const before = api.requests.length
      const res = await fetch(d.url + 'api/datasets/apple_proceeds')
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ status: 'missing' })
      expect(api.requests.length).toBe(before)
      const unknown = await fetch(d.url + 'api/datasets/nope')
      expect(await unknown.json()).toMatchObject({ status: 'missing' })
    } finally { d.stop() }
  })

  it('reads a PostHog dataset from the shell keys, prefixes filled in', async () => {
    const seen: { auth: string | null; query: string }[] = []
    const ph = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(req) {
        const body = (await req.json()) as { query: { query: string } }
        seen.push({ auth: req.headers.get('authorization'), query: body.query.query })
        return Response.json({ columns: ['day', 'proceeds'], results: [['2026-12-01', 12.5]] })
      },
    })
    const io = makeIo({
      home: tempHome(),
      env: { POSTHOG_PERSONAL_API_KEY: 'phx_fake', POSTHOG_PROJECT_ID: '42', POSTHOG_HOST: `http://127.0.0.1:${ph.port}`, POSTHOG_STRIPE_PREFIX: 'rt_' },
    })
    const d = await startDashboard({ io, target, port: 0 })
    try {
      const res = await fetch(d.url + 'api/datasets/stripe_proceeds')
      const body = await res.json()
      expect(body).toEqual({ status: 'ok', columns: ['day', 'proceeds'], rows: [{ day: '2026-12-01', proceeds: 12.5 }] })
      expect(seen[0]?.auth).toBe('Bearer phx_fake')
      expect(seen[0]?.query).toContain('rt_stripe')
      expect(seen[0]?.query).not.toContain('{{')
    } finally { d.stop(); void ph.stop(true) }
  })

  it('the command prints the URL, opens the browser unless --no-open, and stops on Ctrl-C', async () => {
    const env = { REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN }
    const io = makeIo({ home: tempHome(), env })
    const done = run(['dashboard', '--no-open'], io)
    let url = ''
    for (let i = 0; i < 200 && !url; i++) {
      await Bun.sleep(5)
      url = io.out().match(/http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{32}\//)?.[0] ?? ''
    }
    expect(url).not.toBe('')
    expect((await fetch(url)).status).toBe(200)
    expect(io.opened).toEqual([])
    expect(io.out() + io.errs()).not.toContain(TOKEN)
    io.ctrlC()
    expect(await done).toBe(0)

    const opener = makeIo({ home: tempHome(), env })
    const second = run(['dashboard', '--port', '0'], opener)
    for (let i = 0; i < 200 && !opener.opened.length; i++) await Bun.sleep(5)
    expect(opener.opened[0]).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{32}\/$/)
    opener.ctrlC()
    expect(await second).toBe(0)
  })
})
