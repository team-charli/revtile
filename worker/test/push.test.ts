import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDevice, listDevices, setPush } from '../src/devices'
import { setProductName } from '../src/products'
import { EXPO_PUSH_URL } from '../src/push'
import { recordChange } from '../src/record'
import type { EventInput, SubscriptionInput } from '../src/types'

const T0 = Date.parse('2026-12-14T00:00:00Z')
type Msg = { to: string; title: string; body: string; sound: string }

function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'price_pro', status: 'active',
    periodStart: '2026-12-01T00:00:00Z', periodEnd: '2027-01-01T00:00:00Z', graceUntil: null, autoRenew: true,
    priceMicros: 51_270_000, currency: 'USD', environment: 'production', ...over,
  }
}
function ev(over: Partial<EventInput> = {}): EventInput {
  return {
    store: 'stripe', storeRef: 'sub_A', type: 'started', storeType: 'customer.subscription.created',
    occurredAt: '2026-12-01T00:00:00Z', priceMicros: 51_270_000, currency: 'USD', payloadHash: `h-${crypto.randomUUID()}`, ...over,
  }
}

/** A stand-in for Expo's push service: records every batch, answers with `answer`. */
function expo(answer: (batch: Msg[]) => Response | Promise<Response>) {
  const batches: Msg[][] = []
  const fetcher: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url !== EXPO_PUSH_URL) return new Response('not stubbed', { status: 404 })
    const batch = JSON.parse(String(init?.body)) as Msg[]
    batches.push(batch)
    return answer(batch)
  }
  return { fetcher, batches }
}
const allOk = (batch: Msg[]) => Response.json({ data: batch.map((_, i) => ({ status: 'ok', id: `t${i}` })) })

async function paired(name: string, token: string, types: Parameters<typeof setPush>[2]['notifyTypes'] = ['started']): Promise<string> {
  const { id } = await createDevice(env.DB, { name }, T0)
  await setPush(env.DB, id, { pushToken: token, notifyTypes: types, includeSandbox: false })
  return id
}

async function record(s: SubscriptionInput, e: EventInput, fetcher: typeof fetch, opts: { notify?: boolean } = {}) {
  const ctx = createExecutionContext()
  const r = await recordChange(env, ctx, s, e, fetcher, opts)
  await waitOnExecutionContext(ctx)
  return r
}

describe('push on recordChange', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions; DELETE FROM devices; DELETE FROM products;')
  })

  it('a new Stripe start pushes to a device that wants started', async () => {
    await paired('phone', 'ExponentPushToken[a]')
    const api = expo(allOk)
    await record(sub(), ev(), api.fetcher)
    expect(api.batches).toEqual([[{ to: 'ExponentPushToken[a]', title: 'New subscriber 🦖', body: 'Someone just started price_pro (Stripe) for $51.27.', sound: 'default', data: { revtileDevice: expect.any(String) } }]])
    const [d] = await listDevices(env.DB)
    expect(d?.lastPushAt).not.toBeNull()
    expect(d?.lastPushError).toBeNull()
  })

  it('uses the product display name when there is one', async () => {
    await paired('phone', 'ExponentPushToken[a]')
    await setProductName(env.DB, 'stripe', 'price_pro', 'Starter', 'owner', T0)
    const api = expo(allOk)
    await record(sub(), ev(), api.fetcher)
    expect(api.batches[0]?.[0]?.body).toBe('Someone just started Starter (Stripe) for $51.27.')
  })

  it('a duplicate (same payload hash) pushes nothing', async () => {
    await paired('phone', 'ExponentPushToken[a]')
    const api = expo(allOk)
    const e = ev({ payloadHash: 'same' })
    await record(sub(), e, api.fetcher)
    await record(sub(), e, api.fetcher)
    expect(api.batches).toHaveLength(1)
  })

  it('notify: false records the change and pushes nothing', async () => {
    await paired('phone', 'ExponentPushToken[a]')
    const api = expo(allOk)
    const r = await record(sub(), ev(), api.fetcher, { notify: false })
    expect(r.duplicate).toBe(false)
    expect(api.batches).toHaveLength(0)
  })

  it('DeviceNotRegistered clears that device token and leaves the others', async () => {
    const gone = await paired('gone', 'ExponentPushToken[gone]')
    const kept = await paired('kept', 'ExponentPushToken[kept]')
    const api = expo((batch) => Response.json({
      data: batch.map((m) => m.to.includes('gone')
        ? { status: 'error', message: 'not registered', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok', id: 'x' }),
    }))
    await record(sub(), ev(), api.fetcher)
    const byId = new Map((await listDevices(env.DB)).map((d) => [d.id, d]))
    expect(byId.get(gone)?.pushToken).toBeNull()
    expect(byId.get(gone)?.lastPushError).toContain('DeviceNotRegistered')
    expect(byId.get(kept)?.pushToken).toBe('ExponentPushToken[kept]')
    expect(byId.get(kept)?.lastPushError).toBeNull()
  })

  for (const [label, answer] of [
    ['a 503', () => new Response('busy', { status: 503 })],
    ['a network throw', () => { throw new TypeError('network connection lost') }],
    ['bad JSON', () => new Response('<html>', { status: 200 })],
  ] as const) {
    it(`${label} from Expo records last_push_error on every target and never throws`, async () => {
      await paired('a', 'ExponentPushToken[a]')
      await paired('b', 'ExponentPushToken[b]')
      const api = expo(answer)
      const r = await record(sub(), ev(), api.fetcher)
      expect(r.duplicate).toBe(false)
      for (const d of await listDevices(env.DB)) {
        expect(d.lastPushError).not.toBeNull()
        expect(d.pushToken).not.toBeNull()
      }
    })
  }

  it('150 targets are sent as two requests of 100 and 50', async () => {
    for (let i = 0; i < 150; i++) await paired(`p${i}`, `ExponentPushToken[${i}]`)
    const api = expo(allOk)
    await record(sub(), ev(), api.fetcher)
    expect(api.batches.map((b) => b.length)).toEqual([100, 50])
  })

  it('splits a batch by Expo project when Expo refuses a mix, so every phone still gets the sale', async () => {
    await paired('a', 'ExponentPushToken[projA-1]')
    await paired('b', 'ExponentPushToken[projB-1]')
    const api = expo((batch) => {
      const projects = new Set(batch.map((m) => (m.to.includes('projA') ? '@me/a' : '@me/b')))
      if (projects.size > 1) {
        const details: Record<string, string[]> = { '@me/a': [], '@me/b': [] }
        for (const m of batch) details[m.to.includes('projA') ? '@me/a' : '@me/b']!.push(m.to)
        return Response.json({ errors: [{ code: 'PUSH_TOO_MANY_EXPERIENCE_IDS', message: 'mixed', details }] }, { status: 400 })
      }
      return allOk(batch)
    })
    await record(sub(), ev(), api.fetcher)
    const delivered = api.batches.filter((b) => b.length === 1).map((b) => b[0]?.to).sort()
    expect(delivered).toEqual(['ExponentPushToken[projA-1]', 'ExponentPushToken[projB-1]'])
    for (const d of await listDevices(env.DB)) expect(d.lastPushError).toBeNull()
  })

  it('records Expo\'s error code, and never a push token, in last_push_error', async () => {
    await paired('gone', 'ExponentPushToken[secret-abc]')
    const api = expo(() => Response.json({ data: [{ status: 'error', message: '"ExponentPushToken[secret-abc]" is not a registered push notification recipient', details: { error: 'DeviceNotRegistered' } }] }))
    await record(sub(), ev(), api.fetcher)
    const [d] = await listDevices(env.DB)
    expect(d?.lastPushError).toContain('DeviceNotRegistered')
    expect(d?.lastPushError).not.toContain('secret-abc')
    const four = expo(() => Response.json({ errors: [{ code: 'VALIDATION_ERROR', message: 'bad' }] }, { status: 400 }))
    await paired('p2', 'ExponentPushToken[x2]')
    await record(sub({ storeRef: 'sub_B' }), ev({ storeRef: 'sub_B' }), four.fetcher)
    expect((await listDevices(env.DB)).find((x) => x.name === 'p2')?.lastPushError).toContain('VALIDATION_ERROR')
  })
})

