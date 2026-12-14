/**
 * The app's client of its RevTile server's /device routes. Every call carries the device token.
 * A 401 means the server no longer knows this phone (revoked or unpaired): `Unpaired`, and the
 * app goes back to pairing. A transport error (the request never got an answer: an idle
 * connection dropped by NAT, as on Apple's review VMs) is retried once after 300 ms. An HTTP
 * answer is never retried.
 */
export class Unpaired extends Error {
  override name = 'Unpaired'
}

export type EventType =
  | 'started' | 'trial_started' | 'converted' | 'renewed' | 'canceled' | 'uncanceled'
  | 'billing_issue' | 'recovered' | 'expired' | 'refunded'

export const EVENT_TYPES: readonly EventType[] = ['started', 'trial_started', 'converted', 'renewed', 'canceled', 'uncanceled', 'billing_issue', 'recovered', 'expired', 'refunded']
export const DEFAULT_NOTIFY_TYPES: readonly EventType[] = ['started', 'trial_started', 'converted', 'renewed', 'refunded']

export type Environment = 'production' | 'sandbox'

export interface Booked {
  currency: string
  micros: number
}

/** /device/status: the dashboard's live row (numbers by name), plus these. */
export interface Status {
  [field: string]: unknown
  environment?: Environment
  version?: string
  mode?: string
  booked?: { h24: Booked[]; d30: Booked[] }
}

export interface FeedEvent {
  id: string
  store: string
  type: EventType
  productId: string
  userId: string | null
  environment: Environment
  occurredAt: string
  receivedAt: string
  priceMicros: number | null
  currency: string | null
}

export interface UserAnswer {
  entitlement: { paying: boolean; store: string | null; productId: string | null; until: string | null }
  subscriptions: { id: string; store: string; productId: string; status: string; environment: Environment; periodEnd: string | null }[]
  events: FeedEvent[]
}

export type Sleep = (ms: number) => Promise<void>
const realSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const RETRY_MS = 300

async function send(fetcher: typeof fetch, sleep: Sleep, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetcher(url, init)
  } catch {
    await sleep(RETRY_MS)
    return fetcher(url, init)
  }
}

async function errorOf(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const body: unknown = JSON.parse(text)
    if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') return body.error
  } catch {
    // not JSON
  }
  return `the server answered ${res.status}`
}

export class DeviceApi {
  constructor(
    private readonly server: { url: string; token: string },
    private readonly fetcher: typeof fetch = fetch,
    private readonly sleep: Sleep = realSleep,
  ) {}

  private async call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${this.server.token}`, Accept: 'application/json' }
    const init: RequestInit = { method, headers }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    const res = await send(this.fetcher, this.sleep, `${this.server.url}${path}`, init)
    if (res.status === 401) throw new Unpaired('this phone is no longer paired with that RevTile')
    if (!res.ok) throw new Error(await errorOf(res))
    return res
  }

  async status(environment: Environment): Promise<Status> {
    return (await (await this.call('GET', `/device/status?environment=${environment}`)).json()) as Status
  }

  async events(before?: string, limit = 50): Promise<{ items: FeedEvent[]; nextBefore: string | null }> {
    const q = new URLSearchParams({ limit: String(limit) })
    if (before) q.set('before', before)
    const query = q.toString().replace(/\+/g, '%20')
    return (await (await this.call('GET', `/device/events?${query}`)).json()) as { items: FeedEvent[]; nextBefore: string | null }
  }

  async user(userId: string): Promise<UserAnswer> {
    return (await (await this.call('GET', `/device/users/${encodeURIComponent(userId)}`)).json()) as UserAnswer
  }

  async setPush(p: { pushToken: string | null; notifyTypes: readonly EventType[]; includeSandbox: boolean }): Promise<void> {
    await this.call('PUT', '/device/push', p)
  }

  async test(): Promise<{ ok: boolean; error: string | null }> {
    return (await (await this.call('POST', '/device/test')).json()) as { ok: boolean; error: string | null }
  }

  async unpair(): Promise<void> {
    await this.call('DELETE', '/device')
  }
}

/** "See the demo": the proof server hands this install its own demo device. */
export async function demoPair(serverUrl: string, fetcher: typeof fetch = fetch, sleep: Sleep = realSleep): Promise<{ url: string; token: string; name: string }> {
  const base = serverUrl.replace(/\/+$/, '')
  const res = await send(fetcher, sleep, `${base}/demo/pair`, { method: 'POST', headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(await errorOf(res))
  const body = (await res.json()) as { token?: unknown; name?: unknown; url?: unknown }
  if (typeof body.token !== 'string' || !body.token) throw new Error('the demo server answered without a token')
  return { url: typeof body.url === 'string' && body.url ? body.url.replace(/\/+$/, '') : base, token: body.token, name: typeof body.name === 'string' ? body.name : 'RevTile demo' }
}
