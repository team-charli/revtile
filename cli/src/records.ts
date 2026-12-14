/** The admin API's subscriptions and events as the CLI reads them. Each field is taken in
 *  camelCase or snake_case, so the CLI reads the Worker's typed records and raw D1 rows alike. */

export interface Sub {
  id: string
  userId: string | null
  store: string
  storeRef: string | null
  productId: string | null
  status: string
  periodStart: string | null
  periodEnd: string | null
  graceUntil: string | null
  autoRenew: boolean | null
  priceMicros: number | null
  currency: string | null
  environment: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface Ev {
  id: string | null
  subscriptionId: string | null
  store: string | null
  type: string
  storeType: string | null
  occurredAt: string | null
  receivedAt: string | null
  priceMicros: number | null
  currency: string | null
  userId: string | null
  productId: string | null
  environment: string | null
}

export interface Entitlement {
  paying: boolean
  store: string | null
  productId: string | null
  until: string | null
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function snake(name: string): string {
  return name.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
}

/** The field under its camelCase name or its snake_case one. */
export function field(o: Record<string, unknown>, name: string): unknown {
  return name in o ? o[name] : o[snake(name)]
}

export function text(v: unknown): string | null {
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'bigint') return String(v)
  return null
}
export function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v)
  return null
}
function flag(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v
  if (v === 1 || v === '1') return true
  if (v === 0 || v === '0') return false
  return null
}

export function toSub(raw: unknown): Sub {
  const o = isRecord(raw) ? raw : {}
  const t = (n: string): string | null => text(field(o, n))
  return {
    id: t('id') ?? '',
    userId: t('userId'),
    store: t('store') ?? '',
    storeRef: t('storeRef'),
    productId: t('productId'),
    status: t('status') ?? '',
    periodStart: t('periodStart'),
    periodEnd: t('periodEnd'),
    graceUntil: t('graceUntil'),
    autoRenew: flag(field(o, 'autoRenew')),
    priceMicros: num(field(o, 'priceMicros')),
    currency: t('currency'),
    environment: t('environment'),
    createdAt: t('createdAt'),
    updatedAt: t('updatedAt'),
  }
}

export function toEvent(raw: unknown): Ev {
  const o = isRecord(raw) ? raw : {}
  const t = (n: string): string | null => text(field(o, n))
  return {
    id: t('id'),
    subscriptionId: t('subscriptionId'),
    store: t('store'),
    type: t('type') ?? '',
    storeType: t('storeType'),
    occurredAt: t('occurredAt'),
    receivedAt: t('receivedAt'),
    priceMicros: num(field(o, 'priceMicros')),
    currency: t('currency'),
    userId: t('userId'),
    productId: t('productId'),
    environment: t('environment'),
  }
}

export function toEntitlement(raw: unknown): Entitlement {
  const o = isRecord(raw) ? raw : {}
  return {
    paying: flag(field(o, 'paying')) === true,
    store: text(field(o, 'store')),
    productId: text(field(o, 'productId')),
    until: text(field(o, 'until')),
  }
}

/** A list the API answered: `{ items }`, or a bare array. */
export function items(body: unknown): unknown[] {
  if (Array.isArray(body)) return body
  if (isRecord(body) && Array.isArray(body.items)) return body.items
  return []
}

/** The end of a subscription's paid time: the later of its period end and its grace. */
export function endsAt(s: Sub): string | null {
  const ends = [s.periodEnd, s.graceUntil].filter((v): v is string => v !== null).sort()
  return ends.pop() ?? null
}

/** A key that tells two events apart, for dropping repeats across polls. */
export function eventKey(e: Ev, raw: unknown): string {
  return e.id ?? JSON.stringify(raw)
}
