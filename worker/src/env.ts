/** Every binding and secret the RevTile Worker reads. A store is enabled when
 *  its secrets are set; its routes answer 404 until then. */
export interface Env {
  DB: D1Database
  ENTITLEMENT_TOKEN: string
  /** Bearer token for the admin API at /admin/* (the `revtile` CLI's key): every
   *  admin route answers 404 while it is unset. Never the ENTITLEMENT_TOKEN. */
  ADMIN_TOKEN?: string
  /** `triceratops` when the Bun server runs this app (it sets it); unset, Raptor Mode on Cloudflare. */
  REVTILE_MODE?: string
  /** This Worker's public URL, for the reconcile's check that Stripe still points here. */
  REVTILE_URL?: string
  /** Hours an auto-renewing row stays paying past its period end while the renewal is on its way (default 24; "0" turns it off). */
  RENEWAL_LAG_HOURS?: string
  /** `1` on the proof server only: POST /demo/pair hands each install its own sandbox demo device. */
  DEMO_PAIRING?: string
  /** Cloudflare's rate-limiting binding on the proof server: /demo/pair calls per network address.
   *  Nothing is stored by RevTile. Absent (Triceratops, or not configured): no limit. */
  DEMO_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> }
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
