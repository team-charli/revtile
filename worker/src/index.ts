import { Hono } from 'hono'
import type { Env } from './env'

export const app = new Hono<{ Bindings: Env }>()

app.get('/health', (c) => c.json({ ok: true, name: 'revtile' }))

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, _env: Env, _ctx: ExecutionContext): Promise<void> {},
} satisfies ExportedHandler<Env>
