import Stripe from 'stripe'
import type { Env } from '../env'

/** The API version RevTile reads Stripe in: the SDK's own. Retrieved objects
 *  come back in this shape whatever version the webhook endpoint is pinned to. */
export const STRIPE_API_VERSION = '2025-02-24.acacia' as const

export type PipeStatus = 'ok' | 'missing' | 'disabled' | 'error'

/** A Stripe client over the Workers fetch. `fetcher` is what tests stub. */
export function stripeClient(env: Env, fetcher?: typeof fetch): Stripe {
  const key = env.STRIPE_SECRET_KEY
  if (!key) throw new Error('revtile: STRIPE_SECRET_KEY is not set')
  // Called as a free function: the global fetch throws "Illegal invocation"
  // when the SDK calls it as a method of its own client object.
  const send = (input: RequestInfo | URL, init?: RequestInit) => (fetcher ?? fetch)(input, init)
  return new Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
    httpClient: Stripe.createFetchHttpClient(send),
    maxNetworkRetries: 1,
  })
}

export async function retrieveSubscription(env: Env, id: string, fetcher?: typeof fetch): Promise<Stripe.Subscription> {
  return stripeClient(env, fetcher).subscriptions.retrieve(id)
}

/** The `client_reference_id` of the Checkout Session that created a
 *  subscription, when one did and carried it. */
export async function checkoutClientReference(env: Env, subscriptionId: string, fetcher?: typeof fetch): Promise<string | null> {
  const sessions = await stripeClient(env, fetcher).checkout.sessions.list({ subscription: subscriptionId, limit: 1 })
  return sessions.data[0]?.client_reference_id ?? null
}

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

/** Whether Stripe still sends this Worker its webhooks: an enabled endpoint
 *  whose URL is `<workerUrl>/stripe/webhook`. `disabled` also when Stripe is
 *  not configured on this Worker. For the daily reconcile. */
export async function webhookEndpointStatus(env: Env, workerUrl: string, fetcher?: typeof fetch): Promise<PipeStatus> {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) return 'disabled'
  const base = trimSlash(workerUrl)
  const target = base.endsWith('/stripe/webhook') ? base : `${base}/stripe/webhook`
  try {
    let matched = false
    for await (const endpoint of stripeClient(env, fetcher).webhookEndpoints.list({ limit: 100 })) {
      if (trimSlash(endpoint.url) !== target) continue
      if (endpoint.status === 'enabled') return 'ok'
      matched = true
    }
    return matched ? 'disabled' : 'missing'
  } catch (err) {
    console.warn('revtile: reading Stripe webhook endpoints failed', err)
    return 'error'
  }
}
