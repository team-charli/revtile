#!/usr/bin/env bun
/** Creates the Pub/Sub topic Google Play publishes subscription notifications
 *  to, lets Play publish to it, and creates the push subscription that sends
 *  them to your Worker with a signed OIDC token.
 *
 *  bun google-pubsub.ts --service-account sa.json --project <gcp project> --worker-url https://revtile.<you>.workers.dev
 *    [--topic revtile-rtdn] [--subscription revtile-rtdn-push] */
import { need, parseArgs } from './lib/args'
import { googleAccessToken, type ServiceAccount } from './lib/jwt'

export const PLAY_PUBLISHER = 'serviceAccount:google-play-developer-notifications@system.gserviceaccount.com'
const PUBSUB = 'https://pubsub.googleapis.com/v1'

export function pushEndpoint(workerUrl: string): string {
  return `${workerUrl.replace(/\/$/, '')}/google/rtdn`
}

export function subscriptionBody(project: string, topic: string, workerUrl: string, pushServiceAccount: string) {
  return {
    topic: `projects/${project}/topics/${topic}`,
    pushConfig: {
      pushEndpoint: pushEndpoint(workerUrl),
      oidcToken: { serviceAccountEmail: pushServiceAccount, audience: pushEndpoint(workerUrl) },
    },
    ackDeadlineSeconds: 30,
    messageRetentionDuration: '604800s',
    expirationPolicy: {},
  }
}

async function call(fetcher: typeof fetch, token: string, method: string, path: string, body?: unknown, okIfExists = false): Promise<unknown> {
  const res = await fetcher(`${PUBSUB}/${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  if (res.status === 409 && okIfExists) return null
  if (!res.ok) throw new Error(`Pub/Sub ${method} ${path} answered ${res.status}: ${await res.text()}`)
  return res.json()
}

export async function setUp(sa: ServiceAccount, project: string, topic: string, subscription: string, workerUrl: string, fetcher: typeof fetch = fetch): Promise<{ topic: string; subscription: string; audience: string }> {
  const token = await googleAccessToken(sa, 'https://www.googleapis.com/auth/pubsub', fetcher)
  const topicPath = `projects/${project}/topics/${topic}`
  await call(fetcher, token, 'PUT', topicPath, {}, true)
  const policy = (await call(fetcher, token, 'POST', `${topicPath}:getIamPolicy`, {})) as { bindings?: { role: string; members: string[] }[]; etag?: string }
  const bindings = policy.bindings ?? []
  const pub = bindings.find((b) => b.role === 'roles/pubsub.publisher')
  if (pub) { if (!pub.members.includes(PLAY_PUBLISHER)) pub.members.push(PLAY_PUBLISHER) }
  else bindings.push({ role: 'roles/pubsub.publisher', members: [PLAY_PUBLISHER] })
  await call(fetcher, token, 'POST', `${topicPath}:setIamPolicy`, { policy: { ...policy, bindings } })
  await call(fetcher, token, 'PUT', `projects/${project}/subscriptions/${subscription}`, subscriptionBody(project, topic, workerUrl, sa.client_email), true)
  return { topic: topicPath, subscription: `projects/${project}/subscriptions/${subscription}`, audience: pushEndpoint(workerUrl) }
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const sa = (await Bun.file(need(args, 'service-account')).json()) as ServiceAccount
  const project = args.project ?? sa.project_id
  if (!project) throw new Error('missing --project')
  const r = await setUp(sa, project, args.topic ?? 'revtile-rtdn', args.subscription ?? 'revtile-rtdn-push', need(args, 'worker-url'))
  console.log(`🦕 Pub/Sub ready.\n   Topic for Play Console (Monetize → Monetization setup → Real-time developer notifications): ${r.topic}`)
  console.log(`   Worker secrets to set: GOOGLE_PUBSUB_AUDIENCE=${r.audience}  GOOGLE_PUBSUB_SERVICE_ACCOUNT=${sa.client_email}  GOOGLE_PUBSUB_SUBSCRIPTION=${r.subscription}`)
}
