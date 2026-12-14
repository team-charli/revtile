/** Runs the sample backend: REVTILE_URL and ENTITLEMENT_TOKEN from the environment, never from the app. */
import { createBackend } from './app'

const revtileUrl = process.env.REVTILE_URL
const entitlementToken = process.env.ENTITLEMENT_TOKEN
if (!revtileUrl || !entitlementToken) throw new Error('set REVTILE_URL and ENTITLEMENT_TOKEN')
const app = createBackend({ revtileUrl, entitlementToken, users: ['alice', 'bob'] })
const server = Bun.serve({ port: Number(process.env.PORT ?? 8788), fetch: app.fetch })
console.log(`sample backend on http://localhost:${server.port}`)
