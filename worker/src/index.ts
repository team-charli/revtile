import { Hono } from 'hono'
import { adminRoutes } from './admin'
import { appleRoutes } from './apple/routes'
import { demoRoutes } from './demo'
import { deviceRoutes } from './device-routes'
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

  app.route('/admin', adminRoutes(opts))
  app.route('/device', deviceRoutes(opts))
  app.route('/demo', demoRoutes(opts))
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
