import type { Env as RevtileEnv } from '../src/env'

declare global {
  namespace Cloudflare {
    interface Env extends RevtileEnv {
      FRESH_DB: D1Database
      TEST_MIGRATIONS: D1Migration[]
    }
  }
}
