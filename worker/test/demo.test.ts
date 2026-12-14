import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDevice, deviceForToken, listDevices } from '../src/devices'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import { reconcile } from '../src/reconcile'
import { d1Store } from '../src/store'

type Json = Record<string, unknown>
const DAY = 86_400_000

async function pair(e: Env): Promise<Response> {
  const ctx = createExecutionContext()
  const res = await createApp().request('https://proof.test/demo/pair', { method: 'POST' }, e, ctx)
  await waitOnExecutionContext(ctx)
  return res
}

describe('/demo/pair', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM devices;')
  })

  it('is 404 unless DEMO_PAIRING is 1', async () => {
    expect((await pair(env)).status).toBe(404)
    expect((await pair({ ...env, DEMO_PAIRING: '0' })).status).toBe(404)
    expect(await listDevices(env.DB)).toEqual([])
  })

  it('makes a demo row with include_sandbox, and each call its own row', async () => {
    const e: Env = { ...env, DEMO_PAIRING: '1', REVTILE_URL: 'https://revtile-proof.example.workers.dev' }
    const a = (await (await pair(e)).json()) as Json
    const b = (await (await pair(e)).json()) as Json
    expect(a).toMatchObject({ name: 'RevTile demo', url: 'https://revtile-proof.example.workers.dev' })
    expect(a.token).not.toBe(b.token)
    const d = await deviceForToken(env.DB, String(a.token), Date.now())
    expect(d).toMatchObject({ demo: true, includeSandbox: true })
    expect(await listDevices(env.DB)).toHaveLength(2)
  })

  it('answers 429 when the rate limiter says no, and makes no row', async () => {
    const limited: Env = { ...env, DEMO_PAIRING: '1', DEMO_LIMITER: { limit: async () => ({ success: false }) } }
    const res = await pair(limited)
    expect(res.status).toBe(429)
    expect(await listDevices(env.DB)).toEqual([])
    const keys: string[] = []
    const open: Env = { ...env, DEMO_PAIRING: '1', DEMO_LIMITER: { limit: async ({ key }) => { keys.push(key); return { success: true } } } }
    expect((await pair(open)).status).toBe(200)
    expect(keys).toHaveLength(1)
  })

  it('the cron sweep removes demo rows idle 30 days and keeps owner devices', async () => {
    const now = Date.now()
    const owner = await createDevice(env.DB, { name: 'owner' }, now - 90 * DAY)
    await createDevice(env.DB, { name: 'old demo', demo: true }, now - 40 * DAY)
    const fresh = await createDevice(env.DB, { name: 'demo', demo: true }, now - DAY)
    await reconcile(env, d1Store(env.DB), { now: () => now, fetcher: async () => new Response('no', { status: 404 }) })
    expect((await listDevices(env.DB)).map((d) => d.id).sort()).toEqual([owner.id, fresh.id].sort())
  })
})
