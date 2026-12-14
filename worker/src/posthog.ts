import type { Env } from './env'
import type { Change } from './types'

/** Sends one change to the developer's PostHog, so product analytics can join
 *  revenue. A failure is logged and never fails the notification. */
export async function mirrorToPosthog(env: Env, change: Change, fetcher: typeof fetch = fetch): Promise<void> {
  const key = env.POSTHOG_PROJECT_API_KEY
  if (!key) return
  const { subscription: s, event: e } = change
  const host = (env.POSTHOG_HOST ?? 'https://us.i.posthog.com').replace(/\/$/, '')
  const body = {
    api_key: key,
    event: `revtile.subscription.${e.type}`,
    distinct_id: s.userId ?? `revtile:${s.store}:${s.storeRef}`,
    timestamp: e.occurredAt,
    properties: {
      store: s.store,
      product_id: s.productId,
      status: s.status,
      price: e.priceMicros === null ? null : e.priceMicros / 1e6,
      currency: e.currency,
      environment: s.environment,
      store_type: e.storeType,
      $insert_id: e.payloadHash,
    },
  }
  try {
    const res = await fetcher(`${host}/capture/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) console.warn(`revtile: PostHog capture answered ${res.status}`)
  } catch (err) {
    console.warn('revtile: PostHog capture failed', err)
  }
}
