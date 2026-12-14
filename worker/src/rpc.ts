/** The service-binding entry point (RPC): another Worker on the account calls RevTile with no token.
 *  Each method runs the same Hono route as the HTTP API (index.ts). */
import { WorkerEntrypoint } from 'cloudflare:workers'
import type { Env } from './env'
import { createApp } from './index'
import type { AppOptions } from './options'
import { withOwnerKeys } from './owner-keys'

let rpcOptions: AppOptions = {}
/** Tests only: the trust anchors and clock the service-binding entry point uses. */
export function rpcTestOptions(o: AppOptions): void {
  rpcOptions = o
}

/**
 * RevTile over a service binding (RPC). A developer whose own backend is a Worker on the same
 * account binds this entry point and calls it directly, with no ENTITLEMENT_TOKEN and no public
 * URL: `{ "services": [{ "binding": "REVTILE", "service": "revtile", "entrypoint": "RevTile" }] }`.
 * Each method runs the same route as the HTTP API, authorised by a one-time token that exists only
 * inside this call, so there is one implementation and nothing to leak.
 */
export class RevTile extends WorkerEntrypoint<Env> {
  private async call(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; body: unknown }> {
    const once = crypto.randomUUID()
    const res = await createApp(rpcOptions).request(`https://revtile.internal${path}`, {
      method: init.method ?? 'GET',
      headers: { Authorization: `Bearer ${once}`, 'Content-Type': 'application/json' },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    }, { ...(await withOwnerKeys(this.env)), ENTITLEMENT_TOKEN: once }, this.ctx)
    return { status: res.status, body: await res.json() }
  }

  /** The user's account token, for the app's purchases (Apple appAccountToken, Play obfuscatedAccountId). */
  async accountToken(userId: string): Promise<{ userId: string; appAccountToken: string; obfuscatedAccountId: string }> {
    const r = await this.call('/accounts/token', { method: 'POST', body: { userId } })
    if (r.status !== 200) throw new Error(`RevTile answered ${r.status}`)
    return r.body as { userId: string; appAccountToken: string; obfuscatedAccountId: string }
  }

  /** After an App Store purchase or restore: bound to `userId`, or 409 when it is someone else's. */
  async verifyApple(signedTransaction: string, userId: string): Promise<{ status: number; body: unknown }> {
    return this.call('/apple/verify', { method: 'POST', body: { signedTransaction, userId } })
  }

  /** After a Play purchase or restore: bound to `userId`, or 409 when it is someone else's. */
  async verifyGoogle(purchaseToken: string, userId: string): Promise<{ status: number; body: unknown }> {
    return this.call('/google/verify', { method: 'POST', body: { purchaseToken, userId } })
  }

  /** Gate on `access`. */
  async entitlement(userId: string): Promise<Record<string, unknown>> {
    const r = await this.call(`/entitlement/${encodeURIComponent(userId)}`)
    if (r.status !== 200) throw new Error(`RevTile answered ${r.status}`)
    return r.body as Record<string, unknown>
  }
}
