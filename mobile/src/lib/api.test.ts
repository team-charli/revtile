import { describe, expect, it } from 'bun:test'
import { DeviceApi, demoPair, Unpaired } from './api'

type Seen = { url: string; method: string; auth: string | null; body: string | null }
function fake(answer: (url: string, n: number) => Response | Promise<Response>) {
  const seen: Seen[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    seen.push({ url, method: init?.method ?? 'GET', auth: new Headers(init?.headers).get('Authorization'), body: typeof init?.body === 'string' ? init.body : null })
    return answer(url, seen.length)
  }) as typeof fetch
  return { fetcher, seen }
}
const server = { url: 'https://rt.example', token: 'tok-1' }
const noWait = async () => {}

describe('DeviceApi', () => {
  it('sends the device token, and status(sandbox) asks for sandbox', async () => {
    const f = fake(() => Response.json({ paying: 3, environment: 'sandbox', booked: { h24: [], d30: [] } }))
    const body = await new DeviceApi(server, f.fetcher, noWait).status('sandbox')
    expect(body.paying).toBe(3)
    expect(f.seen[0]).toMatchObject({ url: 'https://rt.example/device/status?environment=sandbox', auth: 'Bearer tok-1' })
  })

  it('throws Unpaired on a 401, and a plain error on other failures', async () => {
    await expect(new DeviceApi(server, fake(() => new Response('{}', { status: 401 })).fetcher, noWait).status('production')).rejects.toBeInstanceOf(Unpaired)
    const other = new DeviceApi(server, fake(() => new Response('{"error":"boom"}', { status: 500 })).fetcher, noWait).status('production')
    await expect(other).rejects.toThrow(/boom/)
    await expect(other).rejects.not.toBeInstanceOf(Unpaired)
  })

  it('retries once after a transport error (a dropped idle connection), never after an HTTP answer', async () => {
    const dropped = fake((_u, n) => { if (n === 1) throw new TypeError('The network connection was lost.'); return new Response(null, { status: 204 }) })
    await new DeviceApi(server, dropped.fetcher, noWait).setPush({ pushToken: 'ExponentPushToken[x]', notifyTypes: ['started'], includeSandbox: false })
    expect(dropped.seen).toHaveLength(2)
    expect(dropped.seen[1]).toMatchObject({ method: 'PUT', url: 'https://rt.example/device/push' })
    const refused = fake(() => new Response('{"error":"bad"}', { status: 400 }))
    await expect(new DeviceApi(server, refused.fetcher, noWait).test()).rejects.toThrow(/bad/)
    expect(refused.seen).toHaveLength(1)
    const twice = fake(() => { throw new TypeError('offline') })
    await expect(new DeviceApi(server, twice.fetcher, noWait).status('production')).rejects.toThrow(/offline/)
    expect(twice.seen).toHaveLength(2)
  })

  it('events() pages with before', async () => {
    const f = fake(() => Response.json({ items: [], nextBefore: null }))
    await new DeviceApi(server, f.fetcher, noWait).events('2026-12-14T00:00:00Z|ev 1')
    expect(f.seen[0]?.url).toBe('https://rt.example/device/events?limit=50&before=2026-12-14T00%3A00%3A00Z%7Cev%201')
  })

  it('unpair() sends DELETE /device', async () => {
    const f = fake(() => new Response(null, { status: 204 }))
    await new DeviceApi(server, f.fetcher, noWait).unpair()
    expect(f.seen[0]).toMatchObject({ method: 'DELETE', url: 'https://rt.example/device' })
  })
})

describe('DeviceApi: timeouts and odd answers', () => {
  it('gives up on an attempt that hangs, retries once, then says so plainly', async () => {
    const hang = fake(() => new Promise<Response>(() => {}))
    const api = new DeviceApi(server, hang.fetcher, noWait, 20)
    await expect(api.status('production')).rejects.toThrow(/did not answer/)
    expect(hang.seen).toHaveLength(2)
  })

  it('fills missing lists in a user answer and a status answer, so screens never read undefined', async () => {
    const f = fake((url) => url.includes('/users/') ? Response.json({ entitlement: { paying: false } }) : Response.json({ paying: 2, booked: { h24: 'nope' } }))
    const api = new DeviceApi(server, f.fetcher, noWait)
    const u = await api.user('x')
    expect(u.subscriptions).toEqual([])
    expect(u.events).toEqual([])
    expect(u.entitlement).toMatchObject({ paying: false, store: null, productId: null, until: null })
    const s = await api.status('production')
    expect(s.booked).toEqual({ h24: [], d30: [] })
    const feed = fake(() => Response.json({ nope: true }))
    expect(await new DeviceApi(server, feed.fetcher, noWait).events()).toEqual({ items: [], nextBefore: null })
  })
})

describe('demoPair', () => {
  it('says the demo is busy on a 429', async () => {
    const f = fake(() => new Response('{"error":"slow down"}', { status: 429 }))
    await expect(demoPair('https://proof.example', f.fetcher, noWait)).rejects.toThrow(/busy/)
  })

  it('posts to /demo/pair and returns a server entry, retrying once on a dropped connection', async () => {
    const f = fake((_u, n) => { if (n === 1) throw new TypeError('lost'); return Response.json({ token: 'demo-tok', name: 'RevTile demo', url: 'https://proof.example' }) })
    expect(await demoPair('https://proof.example/', f.fetcher, noWait)).toEqual({ url: 'https://proof.example', token: 'demo-tok', name: 'RevTile demo' })
    expect(f.seen.map((s) => s.method + ' ' + s.url)).toEqual(['POST https://proof.example/demo/pair', 'POST https://proof.example/demo/pair'])
  })
})
