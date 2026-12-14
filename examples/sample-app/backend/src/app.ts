/**
 * The sample app's server: what a developer's own backend does for RevTile, and nothing more.
 * It holds ENTITLEMENT_TOKEN (the app never sees it) and makes RevTile's three calls for the
 * signed-in user:
 *   1. POST /accounts/token  → the user's account token, for the app to pass with every purchase
 *   2. POST /apple/verify, /google/verify → after a purchase or restore, bound to this user
 *   3. GET  /entitlement/<user> → gate on `access`
 * Sign-in here is a stand-in (pick a named test user); a real app uses its own auth.
 */
import { Hono } from 'hono'

export interface BackendOptions {
  revtileUrl: string
  entitlementToken: string
  /** The sample's test users. */
  users: readonly string[]
  fetcher?: typeof fetch
}

type Vars = { Variables: { user: string } }

export function createBackend(o: BackendOptions): Hono<Vars> {
  const app = new Hono<Vars>()
  const fetcher = o.fetcher ?? fetch
  const base = o.revtileUrl.replace(/\/+$/, '')
  const sessions = new Map<string, string>()

  async function revtile(path: string, init: { method?: string; body?: unknown } = {}): Promise<Response> {
    return fetcher(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: { Authorization: `Bearer ${o.entitlementToken}`, 'Content-Type': 'application/json' },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    })
  }
  const relay = async (res: Response) => new Response(await res.text(), { status: res.status, headers: { 'Content-Type': 'application/json' } })

  app.post('/session', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { user?: unknown }
    const user = typeof body.user === 'string' ? body.user : ''
    if (!o.users.includes(user)) return c.json({ error: `sign in as one of: ${o.users.join(', ')}` }, 400)
    const session = crypto.randomUUID()
    sessions.set(session, user)
    return c.json({ session, user })
  })

  app.use('/me/*', async (c, next) => {
    const header = c.req.header('Authorization') ?? ''
    const user = sessions.get(header.startsWith('Bearer ') ? header.slice(7) : '')
    if (!user) return c.json({ error: 'sign in first' }, 401)
    c.set('user', user)
    await next()
  })

  app.get('/me/account-token', async (c) => relay(await revtile('/accounts/token', { method: 'POST', body: { userId: c.get('user') } })))

  app.post('/me/purchases/apple', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { signedTransaction?: unknown }
    if (typeof body.signedTransaction !== 'string') return c.json({ error: 'signedTransaction is required' }, 400)
    return relay(await revtile('/apple/verify', { method: 'POST', body: { signedTransaction: body.signedTransaction, userId: c.get('user') } }))
  })

  app.post('/me/purchases/google', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { purchaseToken?: unknown }
    if (typeof body.purchaseToken !== 'string') return c.json({ error: 'purchaseToken is required' }, 400)
    return relay(await revtile('/google/verify', { method: 'POST', body: { purchaseToken: body.purchaseToken, userId: c.get('user') } }))
  })

  async function access(user: string): Promise<{ access: boolean; [k: string]: unknown }> {
    const res = await revtile(`/entitlement/${encodeURIComponent(user)}`)
    if (!res.ok) throw new Error(`RevTile answered ${res.status}`)
    return (await res.json()) as { access: boolean }
  }

  app.get('/me/access', async (c) => c.json(await access(c.get('user'))))

  /** The paid feature, enforced on the server: the app's own check is only for its screens. */
  app.get('/me/pro', async (c) => {
    const a = await access(c.get('user'))
    return a.access ? c.json({ pro: '🦖 Welcome to Pro.' }) : c.json({ error: 'no_access' }, 403)
  })

  return app
}
