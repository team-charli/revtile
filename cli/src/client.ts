/** The admin API client: bearer auth on every call, JSON both ways, and errors that say what to do. */
import type { Target } from './config'
import { CliError, type Io } from './io'
import { isRecord } from './records'

export type Query = Record<string, string | number | undefined>

function withQuery(path: string, query: Query = {}): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') q.set(k, String(v))
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

function messageOf(body: unknown, text: string): string {
  if (isRecord(body)) {
    for (const k of ['error', 'message', 'detail']) {
      const v = body[k]
      if (typeof v === 'string' && v) return v
    }
  }
  return text.trim().slice(0, 200) || '(no body)'
}

/** The RevTile answers 404 for an admin route: it is older than the route, or has no ADMIN_TOKEN. */
export class MissingRoute extends CliError {}

/** The release that added a route, for the "update your RevTile" message. */
function sinceFor(path: string): string {
  return /^\/admin\/(devices|products|ingest)/.test(path) ? '1.3.0' : '1.2.0'
}

export class Admin {
  constructor(private readonly io: Io, readonly target: Target) {}

  get(path: string, query?: Query): Promise<unknown> {
    return this.call('GET', withQuery(path, query))
  }

  post(path: string, body: unknown): Promise<unknown> {
    return this.call('POST', path, body)
  }

  put(path: string, body: unknown): Promise<unknown> {
    return this.call('PUT', path, body)
  }

  delete(path: string): Promise<unknown> {
    return this.call('DELETE', path)
  }

  private async call(method: string, path: string, body?: unknown): Promise<unknown> {
    const url = this.target.url + path
    const headers: Record<string, string> = { authorization: `Bearer ${this.target.token}`, accept: 'application/json' }
    const init: RequestInit = { method, headers }
    if (body !== undefined) {
      headers['content-type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    let res: Response
    try {
      res = await this.io.fetch(url, init)
    } catch (err) {
      const local = /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(this.target.url)
      const hint = local ? '\nIf it runs on this machine, it has stopped (a restart stops it): `revtile up --self-host` starts it again, with its data.' : ''
      throw new CliError(`Could not reach ${this.target.url}: ${err instanceof Error ? err.message : String(err)}${hint}`, 1, true)
    }
    const text = await res.text()
    let parsed: unknown = null
    try { parsed = text ? JSON.parse(text) : null } catch { /* not JSON */ }
    if (res.status === 401 || res.status === 403) {
      throw new CliError(`${this.target.url} refused the admin token. Run \`revtile login ${this.target.url}\` with the current ADMIN_TOKEN.`)
    }
    if (res.status === 404 && path.startsWith('/admin/') && !(isRecord(parsed) && parsed.status === 'missing')) {
      throw new MissingRoute(
        `${this.target.url} has no admin API at ${path.split('?')[0]}: set ADMIN_TOKEN on your RevTile ` +
        `(\`revtile up\` makes one) and run RevTile ${sinceFor(path)} or later.`,
      )
    }
    if (!res.ok) throw new CliError(`${this.target.url} answered ${res.status} to ${method} ${path.split('?')[0]}: ${messageOf(parsed, text)}`, 1, res.status >= 500)
    if (parsed === null && text) throw new CliError(`${this.target.url} answered ${method} ${path.split('?')[0]} with something that is not JSON.`)
    return parsed
  }
}
