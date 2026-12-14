import { Hono, type Context } from 'hono'
import { later, noteMilestone } from '../milestones'
import { hasAccess, isPaying, renewalLagHours } from '../entitlement'
import { callerOf, mayBind } from '../accounts'
import type { Env } from '../env'
import type { AppOptions } from '../options'
import { recordChange } from '../record'
import { d1Store } from '../store'
import { isoUtc, type Subscription } from '../types'
import { PLAY_NOTIFICATION, PLAY_VOIDED, isMappedPlayType, linkedClose, playChange, playStoreType, type PlayNotificationKind } from './map'
import { PlayApiError, ensureAcknowledged, getSubscriptionV2, type DeveloperNotification, type PubSubPush, type SubscriptionPurchaseV2 } from './play-api'
import { verifyPubSubPush } from './pubsub-oidc'

type C = Context<{ Bindings: Env }>

const short = (token: string): string => `${token.slice(0, 12)}…`
const ENDED: ReadonlySet<Subscription['status']> = new Set(['expired', 'refunded'])

function decodeNotification(data: string): DeveloperNotification | null {
  try {
    const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return typeof parsed === 'object' && parsed !== null ? (parsed as DeveloperNotification) : null
  } catch {
    return null
  }
}

/** The RTDN's own name for what it carries, for the pipe heartbeat. */
function notificationKind(n: DeveloperNotification): string {
  if (n.testNotification) return 'testNotification'
  if (n.subscriptionNotification) return `subscriptionNotification/${n.subscriptionNotification.notificationType}`
  if (n.voidedPurchaseNotification) return 'voidedPurchaseNotification'
  if (n.oneTimeProductNotification) return 'oneTimeProductNotification'
  return 'unknown'
}

function isoOrNull(input: number | string | undefined): string | null {
  if (input === undefined) return null
  const ms = typeof input === 'number' ? input : /^\d+$/.test(input) ? Number(input) : Date.parse(input)
  return Number.isFinite(ms) ? isoUtc(ms) : null
}

/** Google Play: Real-time Developer Notifications by Pub/Sub push, and the
 *  app's own purchase verification. Both read Play's word on the purchase
 *  (subscriptionsv2.get) before anything is written. */
export function googleRoutes(opts: AppOptions): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()
  const fetcher = opts.fetcher ?? fetch
  const now = opts.now ?? Date.now

  app.use('*', async (c, next) => {
    if (!c.env.GOOGLE_PLAY_PACKAGE_NAME || !c.env.GOOGLE_SERVICE_ACCOUNT_JSON) return c.json({ error: 'not found' }, 404)
    await next()
  })

  /** Play's answer for a token, or the response to send when there is none.
   *  To the app (`verify`), a token Play refuses is a 400. To Pub/Sub
   *  (`rtdn`), a 410 or a 400/404 for a token already on record is Play's final
   *  word and answers 200; a 400/404 for a token RevTile has no row for answers
   *  502, because right after a purchase Play can briefly not know its own
   *  token, and Pub/Sub redelivers. */
  async function readPlay(c: C, token: string, caller: 'rtdn' | 'verify'): Promise<SubscriptionPurchaseV2 | Response> {
    try {
      return await getSubscriptionV2(c.env, token, fetcher)
    } catch (err) {
      if (err instanceof PlayApiError && [400, 404, 410].includes(err.status)) {
        if (caller === 'verify') {
          console.warn(`revtile: Play does not know purchase ${short(token)} (${err.status})`)
          return c.json({ error: 'purchase not found' }, 400)
        }
        if (err.status !== 410 && !(await d1Store(c.env.DB).bySubscriptionRef('google_play', token))) {
          console.warn(`revtile: Play does not know new purchase ${short(token)} yet (${err.status}); Pub/Sub will redeliver`)
          return c.json({ error: 'purchase not found yet' }, 502)
        }
        console.warn(`revtile: Play does not know purchase ${short(token)} (${err.status})`)
        return c.json({ error: 'purchase not found' }, 200)
      }
      console.error(`revtile: reading Play purchase ${short(token)} failed`, err)
      return c.json({ error: 'Play API unavailable' }, 502)
    }
  }

  /** Builds the change from Play's answer and records it, then closes the
   *  purchase it replaces. Null when it would change nothing on record. */
  async function apply(c: C, kind: PlayNotificationKind, play: SubscriptionPurchaseV2, token: string, payloadHash: string, occurredAt: string, extra: { userId?: string | null; storeType?: string } = {}) {
    const store = d1Store(c.env.DB)
    const previous = await store.bySubscriptionRef('google_play', token)
    // /google/verify got there first: the purchase is already in the ledger.
    if (kind === PLAY_NOTIFICATION.PURCHASED && previous) return null
    const linked = play.linkedPurchaseToken ? await store.bySubscriptionRef('google_play', play.linkedPurchaseToken) : null
    const change = playChange(kind, play, token, payloadHash, {
      occurredAt,
      previousStatus: previous?.status ?? null,
      userId: extra.userId ?? linked?.userId ?? null,
      storeType: extra.storeType,
    })
    // A notification with no event of its own that changes nothing is not a change.
    const next = change.sub
    if (!isMappedPlayType(kind) && previous && next.status === previous.status && next.periodEnd === previous.periodEnd && next.autoRenew === previous.autoRenew) return null
    const result = await recordChange(c.env, c.executionCtx, change.sub, change.event, fetcher)
    if (linked && !ENDED.has(linked.status)) {
      const close = linkedClose(linked, occurredAt)
      await recordChange(c.env, c.executionCtx, close.sub, close.event, fetcher)
    }
    return result
  }

  app.post('/rtdn', async (c) => {
    try {
      await verifyPubSubPush(c.req.header('Authorization') ?? null, c.env, opts.googleJwks, { fetcher, nowMs: now() })
    } catch (err) {
      console.warn(`revtile: refused a Pub/Sub push: ${err instanceof Error ? err.message : String(err)}`)
      return c.json({ error: 'unauthorized' }, 401)
    }

    let push: PubSubPush
    try {
      push = await c.req.json<PubSubPush>()
    } catch {
      return c.json({ error: 'body is not JSON' }, 400)
    }
    const messageId = push.message?.messageId ?? push.message?.message_id
    const data = push.message?.data
    if (!messageId || !data) return c.json({ error: 'not a Pub/Sub push' }, 400)
    const n = decodeNotification(data)
    if (!n) return c.json({ error: 'message data is not a notification' }, 400)

    if (n.packageName !== c.env.GOOGLE_PLAY_PACKAGE_NAME) {
      console.log(`revtile: ignored a Play notification for another package (${String(n.packageName)})`)
      return c.json({ received: true, ignored: 'package' })
    }
    await d1Store(c.env.DB).markPipeSeen('google_play', notificationKind(n), isoUtc(now()))
    if (n.testNotification) {
      console.log('revtile: Play test notification received')
      return c.json({ received: true, test: true })
    }

    let kind: PlayNotificationKind
    let token: string
    if (n.subscriptionNotification?.purchaseToken) {
      kind = n.subscriptionNotification.notificationType
      token = n.subscriptionNotification.purchaseToken
    } else if (n.voidedPurchaseNotification?.purchaseToken && n.voidedPurchaseNotification.productType === 1) {
      kind = PLAY_VOIDED
      token = n.voidedPurchaseNotification.purchaseToken
    } else {
      console.log('revtile: ignored a Play notification that is not about a subscription')
      return c.json({ received: true, ignored: 'not a subscription' })
    }

    const play = await readPlay(c, token, 'rtdn')
    if (play instanceof Response) return play
    const occurredAt = isoOrNull(n.eventTimeMillis) ?? isoOrNull(push.message?.publishTime) ?? isoUtc(now())

    const result = await apply(c, kind, play, token, `google:${messageId}`, occurredAt)
    if (!result) console.log(`revtile: Play ${playStoreType(kind)} for ${short(token)} changes nothing on record`)
    const acknowledged = await ensureAcknowledged(c.env, play, token, fetcher)
    return c.json({ received: true, duplicate: result ? result.duplicate : true, acknowledged })
  })

  /** After a Play purchase or restore: `{ purchaseToken, userId? }`. Same rule as Apple's: from the
   *  developer's server (Bearer ENTITLEMENT_TOKEN) it binds `userId` or answers 409; from the device
   *  only Play's obfuscated account id binds a user. */
  app.post('/verify', async (c) => {
    const caller = callerOf(c)
    if (caller === 'refused') return c.json({ error: 'unauthorized' }, 401)
    let body: { purchaseToken?: unknown; userId?: unknown }
    try {
      body = await c.req.json()
    } catch {
      return c.json({ error: 'body is not JSON' }, 400)
    }
    const token = typeof body.purchaseToken === 'string' ? body.purchaseToken : ''
    if (!token) return c.json({ error: 'purchaseToken is required' }, 400)
    const named = typeof body.userId === 'string' && body.userId ? body.userId : null
    if (caller === 'server' && !named) return c.json({ error: 'userId is required from your server' }, 400)
    const claimedUser = caller === 'server' ? named : null

    const play = await readPlay(c, token, 'verify')
    if (play instanceof Response) return play

    if (claimedUser && !(await mayBind(c.env.DB, play.externalAccountIdentifiers?.obfuscatedExternalAccountId, claimedUser))) {
      return c.json({ error: 'belongs_to_another_account' }, 409)
    }
    let subscription = await d1Store(c.env.DB).bySubscriptionRef('google_play', token)
    let duplicate = true
    if (!subscription) {
      const item = play.lineItems[0]
      const ref = item?.latestSuccessfulOrderId ?? play.latestOrderId ?? item?.expiryTime ?? 'none'
      const result = await apply(c, PLAY_NOTIFICATION.PURCHASED, play, token, `google-verify:${token}:${ref}`, isoUtc(now()), {
        userId: claimedUser,
        storeType: 'subscriptionsv2.get',
      })
      subscription = result?.subscription ?? (await d1Store(c.env.DB).bySubscriptionRef('google_play', token))
      duplicate = result ? result.duplicate : true
    }
    if (!subscription) return c.json({ error: 'purchase not recorded' }, 500)
    if (subscription.userId === null && claimedUser) subscription = (await d1Store(c.env.DB).attachUser('google_play', token, claimedUser)) ?? subscription
    const acknowledged = await ensureAcknowledged(c.env, play, token, fetcher)
    if (subscription.userId) await later(c, noteMilestone(c.env.DB, `purchase_verified:${subscription.environment}`, now()))
    return c.json({
      paying: isPaying(subscription, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      access: hasAccess(subscription, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      status: subscription.status,
      productId: subscription.productId,
      periodEnd: subscription.periodEnd,
      environment: subscription.environment,
      userId: subscription.userId,
      duplicate,
      acknowledged,
    })
  })

  return app
}
