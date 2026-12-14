/**
 * Money booked: the gross sticker price of new subscriptions, conversions and
 * renewals, minus refunds, from the ledger, per currency, over the last 24 hours
 * and 30 days. Before the store's cut and tax. It is what the dinosaurs eat on
 * the phone.
 */
import { isoUtc, type Environment } from './types'

export interface Booked {
  currency: string
  micros: number
  /** Sales in the window (starts, conversions, renewals), so the app can lead with the currency most sold in. */
  sales: number
}

async function window(db: D1Database, environment: Environment, since: string): Promise<Booked[]> {
  const { results } = await db
    .prepare(
      `SELECT e.currency AS currency,
              SUM(CASE WHEN e.type = 'refunded' THEN -e.price_micros ELSE e.price_micros END) AS micros,
              SUM(CASE WHEN e.type = 'refunded' THEN 0 ELSE 1 END) AS sales
         FROM events e JOIN subscriptions s ON s.id = e.subscription_id
        WHERE s.environment = ? AND e.occurred_at >= ?
          AND e.type IN ('started', 'converted', 'renewed', 'refunded')
          AND e.price_micros IS NOT NULL AND e.currency IS NOT NULL
        GROUP BY e.currency ORDER BY e.currency`,
    )
    .bind(environment, since)
    .all<{ currency: string; micros: number; sales: number }>()
  return results.filter((r) => r.micros !== 0).map((r) => ({ currency: r.currency, micros: r.micros, sales: r.sales }))
}

export async function bookedFor(db: D1Database, environment: Environment, now: number): Promise<{ h24: Booked[]; d30: Booked[] }> {
  return {
    h24: await window(db, environment, isoUtc(now - 86_400_000)),
    d30: await window(db, environment, isoUtc(now - 30 * 86_400_000)),
  }
}
