/** Runs the sample backend: REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN from the environment (the
 *  .env that `revtile up --backend-env` writes), never from the app. Its end-to-end test runs in the
 *  Worker's suite (worker/test/sample-backend.test.ts), against the Worker itself on workerd. */
import { createBackend } from './app'

const revtileUrl = process.env.REVTILE_URL
const entitlementToken = process.env.REVTILE_ENTITLEMENT_TOKEN
if (!revtileUrl || !entitlementToken) throw new Error('set REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN')
const app = createBackend({ revtileUrl, entitlementToken, users: ['alice', 'bob'] })
const server = Bun.serve({ port: Number(process.env.PORT ?? 8788), fetch: app.fetch })
console.log(`sample backend on http://localhost:${server.port}`)
