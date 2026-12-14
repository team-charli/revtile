import type { Env } from './env'
import { mirrorToPosthog } from './posthog'
import { notifyDevices } from './push'
import { d1Store } from './store'
import type { EventInput, Subscription, SubscriptionInput } from './types'

/** The one way a verified change enters RevTile: ledger + row in D1, then, in
 *  the background when it is new, the PostHog mirror and the push to paired
 *  phones. Imports pass notify: false, because a backfill is not a sale. */
export async function recordChange(
  env: Env,
  ctx: Pick<ExecutionContext, 'waitUntil'>,
  sub: SubscriptionInput,
  event: EventInput,
  fetcher: typeof fetch = fetch,
  opts: { notify?: boolean } = {},
): Promise<{ subscription: Subscription; duplicate: boolean }> {
  const result = await d1Store(env.DB).applyChange(sub, event)
  if (!result.duplicate) {
    ctx.waitUntil(mirrorToPosthog(env, { subscription: result.subscription, event }, fetcher))
    if (opts.notify !== false) ctx.waitUntil(notifyDevices(env, result.subscription, event, fetcher))
  }
  return result
}
