import { Hono } from 'hono'
import { adminRoutes } from './admin'
import { appleRoutes } from './apple/routes'
import { deviceRoutes } from './device-routes'
import { tokenFor } from './accounts'
import { entitlementFor, renewalLagHours, tokensMatch } from './entitlement'
import type { Env } from './env'
import { googleRoutes } from './google/routes'
import type { AppOptions } from './options'
import { reconcile } from './reconcile'
import { d1Store } from './store'
import { stripeRoutes } from './stripe/routes'

export function createApp(opts: AppOptions = {}): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()
  const now = opts.now ?? Date.now

  app.get('/health', (c) => c.json({ ok: true, name: 'revtile' }))

  app.get('/entitlement/:user_id', async (c) => {
    const header = c.req.header('Authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? '')) return c.json({ error: 'unauthorized' }, 401)
    const subs = await d1Store(c.env.DB).forUser(c.req.param('user_id'))
    return c.json(entitlementFor(subs, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS)))
  })

  /** The developer's server asks for its user's account token, which its app passes to Apple
   *  (appAccountToken) and Play (obfuscatedAccountId) with every purchase. */
  app.post('/accounts/token', async (c) => {
    const header = c.req.header('Authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? '')) return c.json({ error: 'unauthorized' }, 401)
    let body: { userId?: unknown }
    try { body = await c.req.json() } catch { return c.json({ error: 'body is not JSON' }, 400) }
    const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
    if (!userId) return c.json({ error: 'userId is required' }, 400)
    const accountToken = await tokenFor(c.env.DB, userId, now())
    return c.json({ userId, appAccountToken: accountToken, obfuscatedAccountId: accountToken })
  })

  app.route('/admin', adminRoutes(opts))
  app.route('/device', deviceRoutes(opts))
  app.route('/apple', appleRoutes(opts))
  app.route('/google', googleRoutes(opts))
  app.route('/stripe', stripeRoutes(opts))
  return app
}

export const app = createApp()

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const result = await reconcile(env, d1Store(env.DB), { ctx })
    console.log(JSON.stringify({ revtile: 'reconcile', ...result }))
  },
} satisfies ExportedHandler<Env>
