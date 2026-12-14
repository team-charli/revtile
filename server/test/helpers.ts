import { Database } from 'bun:sqlite'
import { fileURLToPath } from 'node:url'
import type { EventInput, SubscriptionInput } from '../../worker/src/types'
import { d1FromSqlite } from '../src/d1-sqlite'
import { migrate } from '../src/migrate'
import { asD1Database } from '../src/env'

export const MIGRATIONS_DIR = fileURLToPath(new URL('../../worker/migrations/', import.meta.url))

/** A fresh in-memory database with the Worker's migrations applied. */
export function freshDb(): Database {
  const db = new Database(':memory:', { strict: true })
  migrate(db, MIGRATIONS_DIR)
  return db
}

/** The adapter as the Worker sees it. */
export function d1(db: Database): D1Database {
  return asD1Database(d1FromSqlite(db))
}

export function sub(over: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    store: 'stripe', storeRef: 'sub_A', userId: 'user-1', productId: 'pro_monthly', status: 'active',
    periodStart: '2026-12-01T00:00:00Z', periodEnd: '2027-01-01T00:00:00Z', graceUntil: null, autoRenew: true,
    priceMicros: 59_990_000, currency: 'USD', environment: 'production', ...over,
  }
}

export function ev(over: Partial<EventInput> = {}): EventInput {
  return {
    store: 'stripe', storeRef: 'sub_A', type: 'started', storeType: 'customer.subscription.created',
    occurredAt: '2026-12-01T00:00:00Z', priceMicros: 59_990_000, currency: 'USD', payloadHash: 'stripe:evt_1', ...over,
  }
}
