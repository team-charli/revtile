import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'

const SUB_COLUMNS = ['id', 'user_id', 'store', 'store_ref', 'product_id', 'status', 'period_start', 'period_end', 'grace_until', 'auto_renew', 'price_micros', 'currency', 'environment', 'created_at', 'updated_at']
const EVENT_COLUMNS = ['id', 'subscription_id', 'store', 'type', 'store_type', 'occurred_at', 'price_micros', 'currency', 'received_at', 'payload_hash']

async function columns(table: string): Promise<string[]> {
  const { results } = await env.DB.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()
  return results.map((r) => r.name)
}

describe('schema', () => {
  it('has every column of both tables', async () => {
    expect(await columns('subscriptions')).toEqual(SUB_COLUMNS)
    expect(await columns('events')).toEqual(EVENT_COLUMNS)
    expect(await columns('pipe_seen')).toEqual(['store', 'last_seen_at', 'last_kind'])
  })

  it('0003 creates devices and products; 0005 adds when a phone confirmed a notification, and milestones', async () => {
    expect(await columns('devices')).toEqual(['id', 'name', 'token_hash', 'push_token', 'notify_types', 'include_sandbox', 'demo', 'created_at', 'last_seen_at', 'last_push_at', 'last_push_error', 'last_delivered_at'])
    expect(await columns('milestones')).toEqual(['name', 'first_at', 'last_at'])
    expect(await columns('products')).toEqual(['store', 'product_id', 'display_name', 'source', 'updated_at'])
  })

  it('keeps pipe_seen to the three stores', async () => {
    await expect(env.DB.prepare(`INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES ('amazon', 'x', 'y')`).run()).rejects.toThrow(/CHECK/)
  })

  it('refuses a second event with the same payload hash', async () => {
    const now = '2026-12-14T00:00:00Z'
    await env.DB.prepare(`INSERT INTO subscriptions (id, store, store_ref, product_id, status, environment, created_at, updated_at) VALUES ('s1', 'stripe', 'sub_1', 'p', 'active', 'production', ?, ?)`).bind(now, now).run()
    const insert = () => env.DB.prepare(`INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, received_at, payload_hash) VALUES (?, 's1', 'stripe', 'started', 'x', ?, ?, 'h1')`).bind(crypto.randomUUID(), now, now).run()
    await insert()
    await expect(insert()).rejects.toThrow(/UNIQUE/)
  })
})
