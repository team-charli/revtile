/**
 * Demo pairing for App Review and the curious, on the proof server only
 * (DEMO_PAIRING=1; 404 everywhere else). Each call makes its own demo device,
 * sandbox on, so no install can break the demo for another by unpairing or by
 * registering its push token. Demo devices idle 30 days are swept by the cron,
 * and at most DEMO_CAP exist at once (the oldest go first).
 */
import { Hono } from 'hono'
import { createDevice, sweepDemo } from './devices'
import type { Env } from './env'
import type { AppOptions } from './options'
import { serverUrl } from './pairing'

export const DEMO_CAP = 1000
export const DEMO_IDLE_DAYS = 30

export function demoRoutes(opts: AppOptions = {}): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()
  const now = opts.now ?? Date.now
  app.post('/pair', async (c) => {
    if (c.env.DEMO_PAIRING !== '1') return c.notFound()
    if (c.env.DEMO_LIMITER) {
      const key = c.req.header('CF-Connecting-IP') ?? 'unknown'
      const { success } = await c.env.DEMO_LIMITER.limit({ key })
      if (!success) return c.json({ error: 'too many demo pairings from this network; try again in a minute' }, 429)
    }
    const name = 'RevTile demo'
    const { token } = await createDevice(c.env.DB, { name, demo: true, includeSandbox: true }, now())
    await sweepDemo(c.env.DB, now(), { idleDays: DEMO_IDLE_DAYS, cap: DEMO_CAP })
    return c.json({ token, name, url: serverUrl(c.env, c.req.url) })
  })
  return app
}
