import { Hono } from 'hono'
import { adminRoutes } from './admin'
import { appleRoutes } from './apple/routes'
import { deviceRoutes } from './device-routes'
import { tokenFor } from './accounts'
import { entitlementFor, renewalLagHours, tokensMatch } from './entitlement'
import type { Env } from './env'
import { googleRoutes } from './google/routes'
import { later, noteMilestone } from './milestones'
import { ownerKeyRoutes } from './owner-keys'
import type { AppOptions } from './options'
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
    const answer = entitlementFor(subs, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS))
    // Setup's proof that the backend asks, and that a purchase gave someone access.
    await later(c, noteMilestone(c.env.DB, 'entitlement_checked', now()))
    if (answer.access && answer.environment) await later(c, noteMilestone(c.env.DB, `access_granted:${answer.environment}`, now()))
    return c.json(answer)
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
    await later(c, noteMilestone(c.env.DB, 'token_issued', now()))
    return c.json({ userId, appAccountToken: accountToken, obfuscatedAccountId: accountToken })
  })

  app.route('/admin', adminRoutes(opts))
  app.route('/keys', ownerKeyRoutes(opts))
  app.route('/device', deviceRoutes(opts))
  app.route('/apple', appleRoutes(opts))
  app.route('/google', googleRoutes(opts))
  app.route('/stripe', stripeRoutes(opts))
  return app
}

export const app = createApp()

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>
