#!/usr/bin/env bun
/** Creates (or reuses) the Stripe webhook endpoint that points at your RevTile
 *  Worker and puts its signing secret on the Worker.
 *
 *  STRIPE_SECRET_KEY=sk_... bun stripe-webhook.ts --worker-url https://revtile.<you>.workers.dev --worker-dir <path> */
import { need, parseArgs, putWorkerSecret } from './lib/args'

export const STRIPE_EVENTS = [
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
  'charge.refunded',
  'checkout.session.completed',
] as const

export function endpointUrl(workerUrl: string): string {
  return `${workerUrl.replace(/\/$/, '')}/stripe/webhook`
}

export function endpointForm(workerUrl: string): URLSearchParams {
  const form = new URLSearchParams()
  form.set('url', endpointUrl(workerUrl))
  form.set('description', 'RevTile: only dinosaurs stand between you and your money')
  for (const e of STRIPE_EVENTS) form.append('enabled_events[]', e)
  return form
}

interface Endpoint { id: string; url: string; status: string; secret?: string }

export async function ensureEndpoint(secretKey: string, workerUrl: string, fetcher: typeof fetch = fetch): Promise<{ endpoint: Endpoint; created: boolean }> {
  const auth = { Authorization: `Bearer ${secretKey}` }
  const list = await fetcher('https://api.stripe.com/v1/webhook_endpoints?limit=100', { headers: auth })
  if (!list.ok) throw new Error(`Stripe answered ${list.status} listing webhook endpoints: ${await list.text()}`)
  const existing = ((await list.json()) as { data: Endpoint[] }).data.find((e) => e.url === endpointUrl(workerUrl))
  if (existing) return { endpoint: existing, created: false }
  const res = await fetcher('https://api.stripe.com/v1/webhook_endpoints', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: endpointForm(workerUrl) })
  if (!res.ok) throw new Error(`Stripe answered ${res.status} creating the webhook endpoint: ${await res.text()}`)
  return { endpoint: (await res.json()) as Endpoint, created: true }
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const key = need(args, 'secret-key', 'STRIPE_SECRET_KEY')
  const workerUrl = need(args, 'worker-url')
  const workerDir = need(args, 'worker-dir')
  const { endpoint, created } = await ensureEndpoint(key, workerUrl)
  if (created && endpoint.secret) {
    await putWorkerSecret(workerDir, 'STRIPE_WEBHOOK_SECRET', endpoint.secret)
    console.log(`🦖 Stripe webhook ${endpoint.id} created and its signing secret is on the Worker.`)
  } else {
    console.log(`🦖 Stripe webhook ${endpoint.id} already points at ${endpointUrl(workerUrl)} (status ${endpoint.status}).`)
    console.log('   Stripe shows a signing secret only once. If the Worker lacks it, roll the secret in the Stripe dashboard and run: wrangler secret put STRIPE_WEBHOOK_SECRET')
  }
}
