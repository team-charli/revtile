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
  /** Sales in the window; older servers leave it out. */
  sales?: number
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
  /** The product's display name, from servers new enough to send it. */
  productName?: string | null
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
/** One attempt's limit. Two attempts at most, so a dead server is reported in about 20 s, not 2 min. */
export const ATTEMPT_MS = 10_000

class Timeout extends Error {}

async function attempt(fetcher: typeof fetch, url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { ctrl.abort(); reject(new Timeout()) }, timeoutMs)
  })
  try {
    return await Promise.race([fetcher(url, { ...init, signal: ctrl.signal }), late])
  } finally {
    clearTimeout(timer)
  }
}

async function send(fetcher: typeof fetch, sleep: Sleep, url: string, init: RequestInit, timeoutMs = ATTEMPT_MS): Promise<Response> {
  try {
    return await attempt(fetcher, url, init, timeoutMs)
  } catch {
    await sleep(RETRY_MS)
    try {
      return await attempt(fetcher, url, init, timeoutMs)
    } catch (err) {
      const host = (() => { try { return new URL(url).host } catch { return url } })()
      throw new Error(err instanceof Timeout ? `${host} did not answer. Check your connection and try again.` : `Could not reach ${host}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null)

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
    private readonly timeoutMs: number = ATTEMPT_MS,
  ) {}

  private async call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${this.server.token}`, Accept: 'application/json' }
    const init: RequestInit = { method, headers }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    const res = await send(this.fetcher, this.sleep, `${this.server.url}${path}`, init, this.timeoutMs)
    if (res.status === 401) throw new Unpaired('this phone is no longer paired with that RevTile')
    if (!res.ok) throw new Error(await errorOf(res))
    return res
  }

  async status(environment: Environment): Promise<Status> {
    const body: unknown = await (await this.call('GET', `/device/status?environment=${environment}`)).json()
    const o = isRecord(body) ? body : {}
    const booked = isRecord(o.booked) ? o.booked : {}
    return { ...o, booked: { h24: list<Booked>(booked.h24), d30: list<Booked>(booked.d30) } }
  }

  async events(before?: string, limit = 50): Promise<{ items: FeedEvent[]; nextBefore: string | null }> {
    const q = new URLSearchParams({ limit: String(limit) })
    if (before) q.set('before', before)
    const query = q.toString().replace(/\+/g, '%20')
    const body: unknown = await (await this.call('GET', `/device/events?${query}`)).json()
    const o = isRecord(body) ? body : {}
    return { items: list<FeedEvent>(o.items), nextBefore: str(o.nextBefore) }
  }

  async user(userId: string): Promise<UserAnswer> {
    const body: unknown = await (await this.call('GET', `/device/users/${encodeURIComponent(userId)}`)).json()
    const o = isRecord(body) ? body : {}
    const e = isRecord(o.entitlement) ? o.entitlement : {}
    return {
      entitlement: { paying: e.paying === true, store: str(e.store), productId: str(e.productId), until: str(e.until) },
      subscriptions: list<UserAnswer['subscriptions'][number]>(o.subscriptions),
      events: list<FeedEvent>(o.events),
    }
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
  if (res.status === 429) throw new Error('The demo is busy right now. Try again in a minute.')
  if (!res.ok) throw new Error(await errorOf(res))
  const body = (await res.json()) as { token?: unknown; name?: unknown; url?: unknown }
  if (typeof body.token !== 'string' || !body.token) throw new Error('the demo server answered without a token')
  return { url: typeof body.url === 'string' && body.url ? body.url.replace(/\/+$/, '') : base, token: body.token, name: typeof body.name === 'string' ? body.name : 'RevTile demo' }
}
