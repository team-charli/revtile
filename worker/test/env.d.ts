import type { Env } from '../src/env'

declare module 'cloudflare:test' {
  interface ProvidedEnv extends Env {
    FRESH_DB: D1Database
  TEST_MIGRATIONS: D1Migration[]
  }
}
