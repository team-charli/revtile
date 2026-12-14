import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { bookedFor } from '../src/booked'
import { isoUtc, type Environment, type EventType } from '../src/types'

const NOW = Date.parse('2026-12-14T12:00:00Z')
const HOUR = 3_600_000
const DAY = 24 * HOUR
let n = 0

async function sub(id: string, environment: Environment): Promise<void> {
  await env.DB.prepare(`INSERT INTO subscriptions (id, store, store_ref, product_id, status, environment, created_at, updated_at) VALUES (?, 'stripe', ?, 'p', 'active', ?, 'x', 'x')`)
    .bind(id, id, environment).run()
}
async function ev(sid: string, type: EventType, agoMs: number, micros: number | null, currency: string | null): Promise<void> {
  n++
  await env.DB.prepare(`INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, price_micros, currency, received_at, payload_hash) VALUES (?, ?, 'stripe', ?, 'x', ?, ?, ?, 'x', ?)`)
    .bind(`e${n}`, sid, type, isoUtc(NOW - agoMs), micros, currency, `h${n}`).run()
}

describe('bookedFor', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM events; DELETE FROM subscriptions;')
    await sub('prod', 'production')
    await sub('sand', 'sandbox')
  })

  it('sums started, converted and renewed, minus refunded, per currency, inside 24 h and 30 d', async () => {
    await ev('prod', 'started', 2 * HOUR, 10_000_000, 'USD')
    await ev('prod', 'renewed', 3 * HOUR, 5_000_000, 'USD')
    await ev('prod', 'refunded', 4 * HOUR, 5_000_000, 'USD')
    await ev('prod', 'converted', 5 * HOUR, 2_000_000_000, 'JPY')
    await ev('prod', 'started', 3 * DAY, 7_000_000, 'USD')
    await ev('prod', 'started', 31 * DAY, 99_000_000, 'USD')
    await ev('prod', 'canceled', 1 * HOUR, 1_000_000, 'USD')
    const b = await bookedFor(env.DB, 'production', NOW)
    expect(b.h24).toEqual([{ currency: 'JPY', micros: 2_000_000_000, sales: 1 }, { currency: 'USD', micros: 10_000_000, sales: 2 }])
    expect(b.d30).toEqual([{ currency: 'JPY', micros: 2_000_000_000, sales: 1 }, { currency: 'USD', micros: 17_000_000, sales: 3 }])
  })

  it('leaves out the other environment and events with no price', async () => {
    await ev('sand', 'started', HOUR, 3_000_000, 'USD')
    await ev('prod', 'started', HOUR, null, null)
    expect(await bookedFor(env.DB, 'production', NOW)).toEqual({ h24: [], d30: [] })
    expect((await bookedFor(env.DB, 'sandbox', NOW)).h24).toEqual([{ currency: 'USD', micros: 3_000_000, sales: 1 }])
  })
})
