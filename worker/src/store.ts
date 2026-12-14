import { isoUtc, type EventInput, type EventType, type StoreId, type SubStatus, type Subscription, type SubscriptionInput } from './types'

/** Where RevTile keeps its record. D1 in Raptor Mode; the interface is the seam
 *  a Durable Object, a local SQLite file or Postgres can fill later. */
export interface RevtileStore {
  /** Records one verified change. A payload hash already in the ledger writes
   *  nothing and returns `duplicate: true` with the row as it stands. */
  applyChange(sub: SubscriptionInput, event: EventInput): Promise<{ subscription: Subscription; duplicate: boolean }>
  bySubscriptionRef(store: StoreId, storeRef: string): Promise<Subscription | null>
  /** Gives a row with no user its user, and never overwrites one. No ledger
   *  event: learning who bought is not a change in the subscription. */
  attachUser(store: StoreId, storeRef: string, userId: string): Promise<Subscription | null>
  /** The latest ledger event of one of `types` for a subscription, or null. */
  lastEventType(subscriptionId: string, types: readonly EventType[]): Promise<EventType | null>
  forUser(userId: string): Promise<Subscription[]>
  /** Rows still counted as live whose period (or grace) ended more than the
   *  store's allowance ago with no renewal: what the reconcile re-reads. */
  staleActive(nowIso: string, allowanceHours: Record<StoreId, number>): Promise<Subscription[]>
  /** Notes that a verified notification of `kind` (the store's own name for
   *  it) arrived from `store` at `atIso`: the pipe heartbeat setup reads. */
  markPipeSeen(store: StoreId, kind: string, atIso: string): Promise<void>
}

interface Row {
  id: string
  user_id: string | null
  store: StoreId
  store_ref: string
  product_id: string
  status: Subscription['status']
  period_start: string | null
  period_end: string | null
  grace_until: string | null
  auto_renew: number
  price_micros: number | null
  currency: string | null
  environment: Subscription['environment']
  created_at: string
  updated_at: string
}

function fromRow(r: Row): Subscription {
  return {
    id: r.id,
    userId: r.user_id,
    store: r.store,
    storeRef: r.store_ref,
    productId: r.product_id,
    status: r.status,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    graceUntil: r.grace_until,
    autoRenew: r.auto_renew === 1,
    priceMicros: r.price_micros,
    currency: r.currency,
    environment: r.environment,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const TERMINAL: ReadonlySet<SubStatus> = new Set(['expired', 'refunded'])

/** The newer of what is stored and what arrived. A notification about an older
 *  period than the row already holds (stores deliver out of order) leaves the
 *  row's period, status and price alone; it still lands in the ledger. A row
 *  that has ended (expired or refunded) is not brought back to life by stale
 *  news of the same period: only a strictly newer period, or a `recovered`
 *  event (a deliberate revival, such as Apple's REFUND_REVERSED), moves it to a
 *  live status again. */
function merge(existing: Subscription | null, input: SubscriptionInput, eventType: EventType): SubscriptionInput {
  if (!existing) return input
  const userId = existing.userId ?? input.userId
  const stale = existing.periodEnd !== null && input.periodEnd !== null && input.periodEnd < existing.periodEnd
  if (stale) return { ...existing, userId }
  const newer = input.periodEnd !== null && (existing.periodEnd === null || input.periodEnd > existing.periodEnd)
  const resurrects = TERMINAL.has(existing.status) && !TERMINAL.has(input.status) && !newer && eventType !== 'recovered'
  const ending = resurrects ? { status: existing.status, graceUntil: existing.graceUntil, autoRenew: existing.autoRenew } : {}
  return {
    ...input,
    ...ending,
    userId,
    productId: input.productId || existing.productId,
    priceMicros: input.priceMicros ?? existing.priceMicros,
    currency: input.currency ?? existing.currency,
    periodStart: input.periodStart ?? existing.periodStart,
    periodEnd: input.periodEnd ?? existing.periodEnd,
  }
}

const SELECT = 'SELECT * FROM subscriptions'

export function d1Store(db: D1Database): RevtileStore {
  async function bySubscriptionRef(store: StoreId, storeRef: string): Promise<Subscription | null> {
    const row = await db.prepare(`${SELECT} WHERE store = ? AND store_ref = ?`).bind(store, storeRef).first<Row>()
    return row ? fromRow(row) : null
  }

  async function attachUser(store: StoreId, storeRef: string, userId: string): Promise<Subscription | null> {
    await db.prepare('UPDATE subscriptions SET user_id = ?, updated_at = ? WHERE store = ? AND store_ref = ? AND user_id IS NULL').bind(userId, isoUtc(Date.now()), store, storeRef).run()
    return bySubscriptionRef(store, storeRef)
  }

  return {
    bySubscriptionRef,
    attachUser,

    async lastEventType(subscriptionId, types) {
      if (!types.length) return null
      const marks = types.map(() => '?').join(', ')
      const row = await db
        .prepare(`SELECT type FROM events WHERE subscription_id = ? AND type IN (${marks}) ORDER BY occurred_at DESC, received_at DESC LIMIT 1`)
        .bind(subscriptionId, ...types)
        .first<{ type: EventType }>()
      return row?.type ?? null
    },

    async applyChange(input, event) {
      const existing = await bySubscriptionRef(input.store, input.storeRef)
      const seen = await db.prepare('SELECT 1 AS hit FROM events WHERE payload_hash = ?').bind(event.payloadHash).first()
      if (seen && existing) {
        const subscription = existing.userId === null && input.userId ? ((await attachUser(input.store, input.storeRef, input.userId)) ?? existing) : existing
        return { subscription, duplicate: true }
      }

      const now = isoUtc(Date.now())
      const m = merge(existing, input, event.type)
      const id = existing?.id ?? crypto.randomUUID()
      await db.batch([
        db.prepare(
          `INSERT INTO subscriptions (id, user_id, store, store_ref, product_id, status, period_start, period_end, grace_until, auto_renew, price_micros, currency, environment, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (store, store_ref) DO UPDATE SET
             user_id = COALESCE(subscriptions.user_id, excluded.user_id),
             product_id = excluded.product_id, status = excluded.status, period_start = excluded.period_start,
             period_end = excluded.period_end, grace_until = excluded.grace_until, auto_renew = excluded.auto_renew,
             price_micros = excluded.price_micros, currency = excluded.currency, environment = excluded.environment,
             updated_at = excluded.updated_at`,
        ).bind(id, m.userId, m.store, m.storeRef, m.productId, m.status, m.periodStart, m.periodEnd, m.graceUntil, m.autoRenew ? 1 : 0, m.priceMicros, m.currency, m.environment, existing?.createdAt ?? now, now),
        db.prepare(
          `INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, price_micros, currency, received_at, payload_hash)
           SELECT ?, id, ?, ?, ?, ?, ?, ?, ?, ? FROM subscriptions WHERE store = ? AND store_ref = ?
           ON CONFLICT (payload_hash) DO NOTHING`,
        ).bind(crypto.randomUUID(), event.store, event.type, event.storeType, event.occurredAt, event.priceMicros, event.currency, now, event.payloadHash, input.store, input.storeRef),
      ])
      const saved = await bySubscriptionRef(input.store, input.storeRef)
      if (!saved) throw new Error(`subscription ${input.store}:${input.storeRef} missing after write`)
      return { subscription: saved, duplicate: Boolean(seen) }
    },

    async forUser(userId) {
      // The developer's own id, or the account token RevTile issued for it (accounts.ts).
      const { results } = await db
        .prepare(`${SELECT} WHERE user_id = ? OR user_id = (SELECT token FROM account_tokens WHERE user_id = ?) ORDER BY created_at`)
        .bind(userId, userId)
        .all<Row>()
      return results.map(fromRow)
    },

    async staleActive(nowIso, allowanceHours) {
      const nowMs = Date.parse(nowIso)
      const cutoff = (store: StoreId) => isoUtc(nowMs - allowanceHours[store] * 3_600_000)
      const { results } = await db
        .prepare(
          `${SELECT} WHERE status IN ('active', 'trialing', 'grace') AND period_end IS NOT NULL
           AND ((store = 'apple' AND max(period_end, COALESCE(grace_until, period_end)) < ?)
             OR (store = 'google_play' AND max(period_end, COALESCE(grace_until, period_end)) < ?)
             OR (store = 'stripe' AND max(period_end, COALESCE(grace_until, period_end)) < ?))
           ORDER BY period_end`,
        )
        .bind(cutoff('apple'), cutoff('google_play'), cutoff('stripe'))
        .all<Row>()
      return results.map(fromRow)
    },

    async markPipeSeen(store, kind, atIso) {
      await db
        .prepare(
          `INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)
           ON CONFLICT (store) DO UPDATE SET last_seen_at = excluded.last_seen_at, last_kind = excluded.last_kind`,
        )
        .bind(store, atIso, kind)
        .run()
    },
  }
}
