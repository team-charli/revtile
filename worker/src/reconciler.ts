/** The six-hourly reconcile, on one Durable Object's alarm instead of a cron trigger. Alarms work
 *  where crons don't: a temporary (claimable) account allows no cron, and a cron needs a deploy
 *  with real credentials after the claim; on self-hosted workerd, Durable Objects are supported
 *  while cron triggers are experimental. The first request to the Worker arms it (entry.ts); each
 *  run sets the next one before it reconciles, so a failed run never stops the schedule. */
import { DurableObject } from 'cloudflare:workers'
import type { Env } from './env'
import { reconcile } from './reconcile'
import { withOwnerKeys } from './owner-keys'
import { migratedOnce } from './self-migrate'
import { d1Store } from './store'

export const RECONCILE_EVERY_MS = 6 * 60 * 60 * 1000
/** The one object that holds the schedule. */
export const RECONCILER_NAME = 'revtile'
/** The first run after arming: soon, so a new deploy checks its store pipes the same day. */
const FIRST_RUN_MS = 60 * 1000

export class Reconciler extends DurableObject<Env> {
  /** Sets the first run when no run is set, and leaves a set one where it is. Returns when it runs. */
  async arm(): Promise<number> {
    const set = await this.ctx.storage.getAlarm()
    if (set !== null) return set
    const first = Date.now() + FIRST_RUN_MS
    await this.ctx.storage.setAlarm(first)
    return first
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + RECONCILE_EVERY_MS)
    try {
      await migratedOnce(this.env.DB)
      const env = await withOwnerKeys(this.env)
      const result = await reconcile(env, d1Store(env.DB))
      console.log(JSON.stringify({ revtile: 'reconcile', ...result }))
    } catch (err) {
      console.error('revtile: the reconcile failed; the next run is in six hours', err)
    }
  }
}
