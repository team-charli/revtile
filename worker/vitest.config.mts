import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        d1Databases: { FRESH_DB: { id: 'fresh-db' } },
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations('./migrations'),
          ENTITLEMENT_TOKEN: 'test-entitlement-token',
        },
      },
    })),
  ],
  test: { setupFiles: ['./test/apply-migrations.ts'] },
})
