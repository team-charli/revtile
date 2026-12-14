/** revtile phone, phone list / revoke / test, products, and doctor's phones line, against the fake admin API. */
import { afterAll, describe, expect, it } from 'bun:test'
import { run } from '../src/main'
import { fakeAdmin, sampleState, TOKEN } from './fake-admin'
import { makeIo, plain, tempHome } from './helpers'

const fresh = () => {
  const api = fakeAdmin(sampleState())
  stops.push(api.stop)
  return { api, env: { REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN } }
}
const stops: (() => void)[] = []
afterAll(() => { for (const s of stops) s() })

describe('revtile phone', () => {
  it('prints a QR code and the pair URL, waits for the phone to register, then sends a test', async () => {
    const { api, env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', '--name', 'Desk phone'], io)).toBe(0)
    const out = plain(io.out())
    expect(out).toMatch(/[█▀▄]/)
    expect(out).toContain('revtile://pair?u=')
    expect(out).toMatch(/Desk phone.*registered/i)
    expect(out).toMatch(/test notification sent/i)
    expect(api.requests.some((r) => r.method === 'POST' && r.path === '/admin/devices' && JSON.stringify(r.body) === '{"name":"Desk phone"}')).toBe(true)
    expect(api.requests.some((r) => r.method === 'POST' && /^\/admin\/devices\/dev-new-\d+\/test$/.test(r.path))).toBe(true)
    expect(io.sleeps.length).toBeGreaterThan(0)
  })

  it('--json prints { id, pairUrl } and no QR, and does not wait', async () => {
    const { env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', '--json'], io)).toBe(0)
    const body = JSON.parse(io.out()) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(['id', 'pairUrl'])
    expect(io.out()).not.toMatch(/[█▀▄]/)
    expect(io.sleeps).toEqual([])
  })

  it('--link prints only the pairing link, for an agent to hand to the user to tap on their phone, and does not wait', async () => {
    const { env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', '--link'], io)).toBe(0)
    expect(io.out().trim()).toMatch(/^revtile:\/\/pair\?\S+$/)
    expect(io.sleeps).toEqual([])
  })

  it('says so and exits 1 when the phone never registers within --wait', async () => {
    const { api, env } = fresh()
    api.state.registerAfterPolls = null
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', '--wait', '6'], io)).toBe(1)
    expect(plain(io.out() + io.errs())).toMatch(/has not registered/i)
  })

  it('phone list prints the devices and never a token', async () => {
    const { env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'list'], io)).toBe(0)
    const out = plain(io.out())
    expect(out).toContain("Zach's iPhone")
    expect(out).toContain('Pixel')
    expect(out).toContain('DeviceNotRegistered')
    expect(out).not.toContain('tok_')
    expect(out).not.toContain('t=')
  })

  it('revoke by name removes that device; an unknown name is an error', async () => {
    const { api, env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'revoke', 'Pixel'], io)).toBe(0)
    expect(api.state.devices.map((d) => d.name)).toEqual(["Zach's iPhone"])
    const bad = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'revoke', 'Nokia'], bad)).toBe(1)
    expect(bad.errs()).toMatch(/no paired phone/i)
  })

  it('phone test sends to one device by id, or to every device with notifications', async () => {
    const { api, env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'test', 'dev-aaaa-1111'], io)).toBe(0)
    expect(api.requests.filter((r) => r.path.endsWith('/test')).map((r) => r.path)).toEqual(['/admin/devices/dev-aaaa-1111/test'])
    const all = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'test'], all)).toBe(0)
    expect(api.requests.filter((r) => r.path.endsWith('/test'))).toHaveLength(3)
  })

  it('tells an older RevTile apart: no phone routes before 1.3.0', async () => {
    const { api, env } = fresh()
    api.state.phoneRoutes = false
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['phone', 'list'], io)).toBe(1)
    expect(io.errs()).toMatch(/1\.3\.0/)
  })
})

describe('revtile products', () => {
  it('lists products, named or not', async () => {
    const { env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['products'], io)).toBe(0)
    const out = plain(io.out())
    expect(out).toMatch(/App Store\s+pro_yearly\s+—/)
    expect(out).toMatch(/Stripe\s+pro_monthly\s+Pro/)
  })

  it('name sets an owner name, finding the store when the id is unique', async () => {
    const { api, env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['products', 'name', 'pro_yearly', 'Pro Yearly'], io)).toBe(0)
    expect(api.state.products.find((p) => p.productId === 'pro_yearly')).toEqual({ store: 'apple', productId: 'pro_yearly', name: 'Pro Yearly', source: 'owner' })
  })

  it('sync reports what was named', async () => {
    const { env } = fresh()
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['products', 'sync'], io)).toBe(0)
    expect(plain(io.out())).toMatch(/1 named, 1 still without a name/)
  })
})

describe('revtile doctor: phones', () => {
  it('reports a device whose last push failed, and exits 1', async () => {
    const { api, env } = fresh()
    api.state.pipes = { items: [{ store: 'stripe', enabled: true, lastSeenAt: new Date().toISOString(), lastKind: 'x', events7d: 1 }] }
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['doctor'], io)).toBe(1)
    const out = plain(io.out())
    expect(out).toMatch(/2 phones paired/)
    expect(out).toMatch(/Pixel.*DeviceNotRegistered/)
  })

  it('is quiet about phones on a RevTile older than 1.3.0', async () => {
    const { api, env } = fresh()
    api.state.phoneRoutes = false
    api.state.pipes = { items: [{ store: 'stripe', enabled: true, lastSeenAt: new Date().toISOString(), lastKind: 'x', events7d: 1 }] }
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['doctor'], io)).toBe(0)
    expect(plain(io.out())).toMatch(/phones: this RevTile predates 1\.3\.0/)
  })
})
