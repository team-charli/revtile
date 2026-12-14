/**
 * What the phone app reads, at /device/*, with the device token it got when it
 * was paired (Authorization: Bearer <token>). Read-only, except the device's own
 * row: its push registration, a test notification, and unpairing itself. Every
 * call stamps last_seen_at. An unknown or revoked token answers 401, and the app
 * then goes back to its pair screen. Every call is rate limited (limit.ts): per address before the
 * token is looked up, then per device; over the limit it answers 429 with Retry-After.
 */
import { type Context, Hono } from 'hono'
import { BadRequest, EVENT_SELECT, eventOf, errorText, jsonBody, limitOf, liveAnswer, sharedDatasets, userAnswer, type EventRow } from './admin'
import { bookedFor } from './booked'
import { type DeviceRow, deleteDevice, deviceForToken, isEventType, setPush } from './devices'
import type { Env } from './env'
import { clientAddress, DEVICE_LIMIT, deviceLimiter, memoryLimiter, RETRY_AFTER_S } from './limit'
import type { AppOptions } from './options'
import { sendTest } from './push'
import { isoUtc, type Environment } from './types'

type DeviceEnv = { Bindings: Env; Variables: { device: DeviceRow } }

function bearer(c: Context): string {
  const header = c.req.header('Authorization') ?? ''
  return header.startsWith('Bearer ') ? header.slice(7) : ''
}

export function deviceRoutes(opts: AppOptions = {}): Hono<DeviceEnv> {
  const app = new Hono<DeviceEnv>()
  const now = opts.now ?? Date.now
  const datasets = opts.datasetSql ?? sharedDatasets()

  const fallback = memoryLimiter(DEVICE_LIMIT)
  const slowDown = (c: Context) => {
    c.header('Retry-After', String(RETRY_AFTER_S))
    return c.json({ error: 'too many requests; try again in a minute' }, 429)
  }

  app.use('*', async (c, next) => {
    const limiter = deviceLimiter(c.env, fallback)
    if (!(await limiter.limit({ key: `addr:${clientAddress(c)}` })).success) return slowDown(c)
    const device = await deviceForToken(c.env.DB, bearer(c), now())
    if (!device) return c.json({ error: 'unauthorized' }, 401)
    if (!(await limiter.limit({ key: `dev:${device.id}` })).success) return slowDown(c)
    c.set('device', device)
    await next()
  })

  app.onError((err, c) => {
    if (err instanceof BadRequest) return c.json({ error: err.message }, 400)
    console.error('revtile: device route failed', err)
    return c.json({ error: errorText(err) }, 500)
  })

  app.get('/status', async (c) => {
    const raw = c.req.query('environment') ?? 'production'
    if (raw !== 'production' && raw !== 'sandbox') throw new BadRequest('environment must be production or sandbox')
    const environment: Environment = raw
    if (environment === 'sandbox' && !c.get('device').includeSandbox) return c.json({ error: 'this device has not asked for sandbox' }, 403)
    const answer = await liveAnswer(c.env, datasets.live, environment)
    if (!answer.ok) return c.json({ error: answer.message }, 500)
    return c.json({ ...answer.body, environment, booked: await bookedFor(c.env.DB, environment, now()) })
  })

  /** The feed scrolls back in time: newest first. `before` is the opaque cursor the last page
   *  returned (its oldest event's received_at and id: received_at has one-second resolution). */
  app.get('/events', async (c) => {
    const limit = limitOf(c.req.query('limit'))
    const before = c.req.query('before')
    let cursor: { at: string; id: string } | null = null
    if (before) {
      const cut = before.lastIndexOf('|')
      if (cut < 1) throw new BadRequest('before must be a cursor this route returned')
      cursor = { at: before.slice(0, cut), id: before.slice(cut + 1) }
    }
    const where = cursor ? 'WHERE (e.received_at < ? OR (e.received_at = ? AND e.id < ?))' : ''
    const stmt = c.env.DB.prepare(`${EVENT_SELECT} ${where} ORDER BY e.received_at DESC, e.id DESC LIMIT ?`)
    const { results } = await (cursor ? stmt.bind(cursor.at, cursor.at, cursor.id, limit + 1) : stmt.bind(limit + 1)).all<EventRow>()
    const page = results.slice(0, limit)
    const last = page.at(-1)
    // Each row's product display name (the products table), so the feed reads "Pro", not a price id.
    const names = new Map<string, string>()
    for (const r of page) {
      const key = `${r.store}\u0000${r.product_id}`
      if (names.has(key)) continue
      const row = await c.env.DB.prepare('SELECT display_name FROM products WHERE store = ? AND product_id = ?').bind(r.store, r.product_id).first<{ display_name: string }>()
      names.set(key, row?.display_name ?? '')
    }
    const items = page.map((r) => ({ ...eventOf(r), productName: names.get(`${r.store}\u0000${r.product_id}`) || null }))
    return c.json({ items, nextBefore: results.length > limit && last ? `${last.received_at}|${last.id}` : null })
  })

  app.get('/users/:userId', async (c) => c.json(await userAnswer(c.env, c.req.param('userId'), now())))

  app.put('/push', async (c) => {
    const body = await jsonBody(c)
    const pushToken = body.pushToken === null ? null : typeof body.pushToken === 'string' && body.pushToken.trim() ? body.pushToken.trim() : undefined
    if (pushToken === undefined) throw new BadRequest('pushToken must be a string or null')
    if (pushToken !== null && !/^(?:Exponent|Expo)PushToken\[[^\]]{1,200}\]$/.test(pushToken)) throw new BadRequest('pushToken must be an Expo push token')
    if (!Array.isArray(body.notifyTypes) || !body.notifyTypes.every(isEventType)) throw new BadRequest('notifyTypes must be a list of event types')
    if (typeof body.includeSandbox !== 'boolean') throw new BadRequest('includeSandbox must be true or false')
    await setPush(c.env.DB, c.get('device').id, { pushToken, notifyTypes: body.notifyTypes, includeSandbox: body.includeSandbox })
    return c.body(null, 204)
  })

  app.post('/test', async (c) => c.json(await sendTest(c.env, c.get('device'), opts.fetcher)))

  /** The phone says a notification reached it (it was shown in the app, or tapped): setup's proof
   *  that pushes arrive, which a successful send to Expo is not. `device` is the id the push carried
   *  (push.ts); a phone paired with several RevTiles reports to each, and only the one that sent it
   *  records it. */
  app.post('/delivered', async (c) => {
    const body = await jsonBody(c)
    const id = c.get('device').id
    if (body.device !== id) return c.json({ ok: true, recorded: false })
    await c.env.DB.prepare('UPDATE devices SET last_delivered_at = ? WHERE id = ?').bind(isoUtc(now()), id).run()
    return c.json({ ok: true, recorded: true })
  })

  app.delete('/', async (c) => {
    await deleteDevice(c.env.DB, c.get('device').id)
    return c.body(null, 204)
  })

  return app
}
