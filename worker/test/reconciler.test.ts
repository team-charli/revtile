import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test'
import { exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { RECONCILE_EVERY_MS, RECONCILER_NAME, type Reconciler } from '../src/reconciler'

const reconciler = () => exports.Reconciler.getByName(RECONCILER_NAME)
const HOUR = 3_600_000

describe('the reconcile runs on a Durable Object alarm, with no cron', () => {
  it('the first request to the Worker arms it', async () => {
    await runInDurableObject(reconciler(), async (_o: Reconciler, state) => { await state.storage.deleteAlarm() })
    const res = await exports.default.fetch('https://revtile.test/health')
    expect(res.status).toBe(200)
    // The arming runs after the response (waitUntil); give it a moment.
    let at: number | null = null
    for (let i = 0; i < 50 && at === null; i++) {
      at = await runInDurableObject(reconciler(), (_o: Reconciler, state) => state.storage.getAlarm())
      if (at === null) await new Promise((r) => setTimeout(r, 10))
    }
    expect(at).not.toBeNull()
    expect(at!).toBeLessThanOrEqual(Date.now() + RECONCILE_EVERY_MS)
  })

  it('arming leaves an alarm that is already set where it is', async () => {
    const later = Date.now() + 5 * HOUR
    await runInDurableObject(reconciler(), async (_o: Reconciler, state) => { await state.storage.setAlarm(later) })
    expect(await reconciler().arm()).toBe(later)
    expect(await runInDurableObject(reconciler(), (_o: Reconciler, state) => state.storage.getAlarm())).toBe(later)
  })

  it('each run reconciles and sets the next one six hours on', async () => {
    await runInDurableObject(reconciler(), async (_o: Reconciler, state) => { await state.storage.setAlarm(Date.now()) })
    const before = Date.now()
    expect(await runDurableObjectAlarm(reconciler())).toBe(true)
    const next = await runInDurableObject(reconciler(), (_o: Reconciler, state) => state.storage.getAlarm())
    expect(next).not.toBeNull()
    expect(next! - before).toBeGreaterThanOrEqual(RECONCILE_EVERY_MS - 1000)
    expect(next! - before).toBeLessThanOrEqual(RECONCILE_EVERY_MS + 5000)
  })
})
