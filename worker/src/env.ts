/** Every binding and secret the RevTile Worker reads. A store is enabled when
 *  its secrets are set; its routes answer 404 until then. */
export interface Env {
  DB: D1Database
  ENTITLEMENT_TOKEN: string
  /** Bearer token for the admin API at /admin/* (the `revtile` CLI's key): every
   *  admin route answers 404 while it is unset. Never the ENTITLEMENT_TOKEN. */
  ADMIN_TOKEN?: string
  /** `triceratops` when it runs self-hosted under workerd (`revtile up --self-host` sets it); unset,
   *  Raptor Mode on Cloudflare. */
  REVTILE_MODE?: string
  /** Self-hosted only: the request header your proxy puts the client's address in (for example
   *  X-Forwarded-For), for the phone routes' rate limit. Unset, no client header is trusted. */
  CLIENT_ADDRESS_HEADER?: string
  /** A fresh random value on every `revtile up`, answered in /admin/status and /admin/setup, so
   *  `up` can tell the instance answering is the one it just started with these settings. */
  REVTILE_INSTANCE?: string
  /** Encrypts the store keys the owner adds from the page RevTile serves (owner-keys.ts); `revtile up`
   *  makes it. Without it no link is made. */
  REVTILE_KEY_SECRET?: string
  /** This Worker's public URL, for the reconcile's check that Stripe still points here. */
  REVTILE_URL?: string
  /** Hours an auto-renewing row stays paying past its period end while the renewal is on its way (default 24; "0" turns it off). */
  RENEWAL_LAG_HOURS?: string
  /** Cloudflare's rate-limiting binding: /device/* requests per address and per device (limit.ts).
   *  Nothing is stored by RevTile. Absent (not configured): the in-memory limit. */
  DEVICE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> }
  POSTHOG_HOST?: string
  POSTHOG_PROJECT_API_KEY?: string
  APPLE_BUNDLE_ID?: string
  APPLE_ISSUER_ID?: string
  APPLE_KEY_ID?: string
  APPLE_PRIVATE_KEY?: string
  GOOGLE_PLAY_PACKAGE_NAME?: string
  GOOGLE_SERVICE_ACCOUNT_JSON?: string
  GOOGLE_PUBSUB_AUDIENCE?: string
  GOOGLE_PUBSUB_SERVICE_ACCOUNT?: string
  GOOGLE_PUBSUB_SUBSCRIPTION?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}
