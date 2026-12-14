/**
 * Brontosaurus Mode's way in: an owner whose own backend keeps subscriptions
 * reports each sale here (POST /admin/ingest), and it takes the same path a
 * store's notification takes (recordChange), so the ledger, the paying rule,
 * the PostHog mirror and the push to phones all follow. `eventId` is the
 * caller's own id for the event; a retried call is a duplicate and never
 * pushes twice.
 */
import { sha256Hex } from './store'
import { isEventType } from './devices'
import { isStoreId } from './products'
import { isoUtc, type EventInput, type EventType, type SubStatus, type SubscriptionInput } from './types'

const STATUSES: readonly SubStatus[] = ['active', 'trialing', 'grace', 'past_due', 'canceled', 'expired', 'refunded']

const STATUS_FOR: Record<EventType, SubStatus> = {
  started: 'active',
  trial_started: 'trialing',
  converted: 'active',
  renewed: 'active',
  canceled: 'active',
  uncanceled: 'active',
  billing_issue: 'past_due',
  recovered: 'active',
  expired: 'expired',
  refunded: 'refunded',
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function text(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null
}

function time(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const ms = Date.parse(v)
  return Number.isFinite(ms) ? isoUtc(ms) : null
}

export type Ingest = { sub: SubscriptionInput; event: EventInput; productName: string | null; statusGiven: boolean }

export async function parseIngest(body: unknown): Promise<Ingest | { error: string }> {
  if (!isRecord(body)) return { error: 'the body must be a JSON object' }
  const store = body.store
  if (!isStoreId(store)) return { error: 'store must be apple, google_play or stripe' }
  const storeRef = text(body.storeRef)
  if (!storeRef) return { error: 'storeRef must be a non-empty string (your id for the subscription)' }
  const productId = text(body.productId)
  if (!productId) return { error: 'productId must be a non-empty string' }
  const type = body.type
  if (!isEventType(type)) return { error: 'type must be an event type (started, trial_started, converted, renewed, canceled, uncanceled, billing_issue, recovered, expired, refunded)' }
  const occurredAt = time(body.occurredAt)
  if (!occurredAt) return { error: 'occurredAt must be an ISO-8601 time' }
  const environment = body.environment
  if (environment !== 'production' && environment !== 'sandbox') return { error: 'environment must be production or sandbox' }
  const eventId = text(body.eventId)
  if (!eventId) return { error: 'eventId must be a non-empty string, unique per event' }

  const userId = body.userId === undefined || body.userId === null ? null : text(body.userId)
  if (body.userId !== undefined && body.userId !== null && !userId) return { error: 'userId must be a non-empty string when given' }
  const priceMicros = body.priceMicros === undefined || body.priceMicros === null ? null : body.priceMicros
  if (priceMicros !== null && !(typeof priceMicros === 'number' && Number.isInteger(priceMicros) && priceMicros >= 0)) return { error: 'priceMicros must be a whole number of millionths when given' }
  const currency = body.currency === undefined || body.currency === null ? null : body.currency
  if (currency !== null && !(typeof currency === 'string' && /^[A-Z]{3}$/.test(currency))) return { error: 'currency must be an ISO 4217 code such as USD when given' }
  const periodEnd = body.periodEnd === undefined || body.periodEnd === null ? null : time(body.periodEnd)
  if (body.periodEnd !== undefined && body.periodEnd !== null && !periodEnd) return { error: 'periodEnd must be an ISO-8601 time when given' }
  const status = body.status === undefined ? STATUS_FOR[type] : body.status
  if (!STATUSES.some((s) => s === status)) return { error: `status must be one of ${STATUSES.join(', ')} when given` }
  const statusOk = STATUSES.find((s) => s === status) ?? STATUS_FOR[type]
  const autoRenew = body.autoRenew === undefined ? type !== 'canceled' && type !== 'expired' && type !== 'refunded' : body.autoRenew
  if (typeof autoRenew !== 'boolean') return { error: 'autoRenew must be true or false when given' }
  const productName = body.productName === undefined || body.productName === null ? null : text(body.productName)

  return {
    sub: {
      store, storeRef, userId, productId, status: statusOk, periodStart: occurredAt, periodEnd, graceUntil: null,
      autoRenew, priceMicros, currency, environment,
    },
    event: { store, storeRef, type, storeType: 'ingest', occurredAt, priceMicros, currency, payloadHash: await sha256Hex(`ingest:${eventId}`) },
    productName,
    statusGiven: body.status !== undefined,
  }
}

/** Turning auto-renew off or on changes nothing about whether a row is trialing, active or in grace:
 *  without an explicit status, those two keep the row's own. */
export const KEEPS_STATUS: ReadonlySet<EventType> = new Set(['canceled', 'uncanceled'])
