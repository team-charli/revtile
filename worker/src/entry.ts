/** The Worker's entry: the HTTP app and cron (index.ts), plus the RevTile entry point for service
 *  bindings. Every invocation first makes sure the database is migrated (self-migrate.ts). */
import handler from './index'
import type { Env } from './env'
import { migratedOnce } from './self-migrate'

export { RevTile } from './rpc'

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    await migratedOnce(env.DB)
    return handler.fetch(request, env, ctx)
  },
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    await migratedOnce(env.DB)
    return handler.scheduled(controller, env, ctx)
  },
} satisfies ExportedHandler<Env>
