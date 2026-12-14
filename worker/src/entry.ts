/** The Worker's entry: the HTTP app (index.ts), the RevTile entry point for service bindings, and
 *  the Reconciler that runs the six-hourly reconcile on its alarm. Every request first makes sure
 *  the database is migrated (self-migrate.ts), and the first one in each isolate arms the
 *  Reconciler (arming leaves a set alarm alone, so this costs one call per isolate). */
import handler from './index'
import type { Env } from './env'
import { RECONCILER_NAME } from './reconciler'
import { withOwnerKeys } from './owner-keys'
import { migratedOnce } from './self-migrate'

export { RevTile } from './rpc'
export { Reconciler } from './reconciler'

let armed = false

export default {
  async fetch(request: Request, raw: Env, ctx: ExecutionContext): Promise<Response> {
    await migratedOnce(raw.DB)
    // Store keys the owner added from RevTile's own page read like Worker secrets.
    const env = await withOwnerKeys(raw)
    if (!armed) {
      armed = true
      ctx.waitUntil(ctx.exports.Reconciler.getByName(RECONCILER_NAME).arm().catch((err: unknown) => {
        armed = false
        console.error('revtile: could not arm the reconcile; the next request tries again', err)
      }))
    }
    return handler.fetch(request, env, ctx)
  },
} satisfies ExportedHandler<Env>
