/**
 * The guard on /device/*: requests per minute, per client address (checked before any database
 * work) and per device. It saves database work; it cannot cap a Cloudflare bill, because a request
 * is counted the moment the Worker starts, before this code runs. Only something in front of the
 * Worker can do that (a WAF rate-limiting rule on your zone, or a Workers spending limit on an
 * account that holds nothing else).
 * Always the in-memory limiter below (exact for the one Bun process, per isolate on a Worker), and on
 * Cloudflare also the rate-limiting binding DEVICE_LIMITER (approximate, per location; RevTile
 * stores nothing). A request must pass both.
 */
import type { Context } from 'hono'
import type { Env } from './env'

export interface RateLimit {
  limit(o: { key: string }): Promise<{ success: boolean }>
}

export const DEVICE_LIMIT = { limit: 60, periodMs: 60_000 }
export const RETRY_AFTER_S = 60

export function memoryLimiter(o: { limit: number; periodMs: number; maxKeys?: number; now?: () => number }): RateLimit & { size(): number } {
  const now = o.now ?? Date.now
  const maxKeys = o.maxKeys ?? 10_000
  const windows = new Map<string, { start: number; count: number }>()
  return {
    size: () => windows.size,
    async limit({ key }) {
      const t = now()
      let w = windows.get(key)
      if (!w || t - w.start >= o.periodMs) {
        windows.delete(key)
        w = { start: t, count: 0 }
        windows.set(key, w)
        while (windows.size > maxKeys) {
          const oldest = windows.keys().next().value
          if (oldest === undefined) break
          windows.delete(oldest)
        }
      }
      w.count++
      return { success: w.count <= o.limit }
    },
  }
}

/** This app's own in-memory count always applies; the binding, when there is one, on top. Both are
 *  loose on Cloudflare: the binding counts per location and settles in the background, and the
 *  in-memory count is per instance (330 requests from one address across two locations met no
 *  refusal, 2026-12-14). Self-hosted on one workerd instance, the in-memory count is exact. */
export function deviceLimiter(env: Env, local: RateLimit): RateLimit {
  const shared = env.DEVICE_LIMITER
  return {
    async limit(o) {
      if (!(await local.limit(o)).success) return { success: false }
      return shared ? shared.limit(o) : { success: true }
    },
  }
}

/** Who is asking. On Cloudflare, its own CF-Connecting-IP, which a client cannot set. Self-hosted
 *  (Triceratops), only the header CLIENT_ADDRESS_HEADER names, set by the owner's proxy (the first
 *  address of an X-Forwarded-For); with none named, no client header is trusted. */
export function clientAddress(c: Pick<Context<{ Bindings: Env }>, 'env' | 'req'>): string {
  const header = c.env.REVTILE_MODE === 'triceratops' ? c.env.CLIENT_ADDRESS_HEADER?.trim() : 'CF-Connecting-IP'
  if (!header) return 'unknown'
  return c.req.header(header)?.split(',')[0]?.trim() || 'unknown'
}
