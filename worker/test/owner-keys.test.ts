/** Store keys from the owner's own phone (or computer): a one-time link from the owner's RevTile to a
 *  page it serves itself, where they choose the file a store gave them (or paste Stripe's key). The
 *  key goes straight to their RevTile, kept encrypted in its database, and reaches every route as if
 *  it were a Worker secret. Never through a chat, an agent, or a command line. */
import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import { createApp } from '../src/index'
import { forgetOwnerKeys, withOwnerKeys } from '../src/owner-keys'

const ADMIN = 'owner-keys-admin'
const SECRET = 'a'.repeat(64)
const base: Env = { ...env, ADMIN_TOKEN: ADMIN, REVTILE_KEY_SECRET: SECRET }
const app = createApp()
type Call = { method: string; url: string; body: string }
function stripeApi(o: { existing?: boolean; forbidden?: boolean } = {}) {
  const calls: Call[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    calls.push({ method: init?.method ?? 'GET', url, body: typeof init?.body === 'string' ? init.body : String(init?.body ?? '') })
    if (o.forbidden) return Response.json({ error: { message: 'The provided key does not have the required permissions' } }, { status: 403 })
    if (url.endsWith('/v1/webhook_endpoints?limit=100')) return Response.json({ data: o.existing ? [{ id: 'we_old', url: 'https://revtile.example.workers.dev/stripe/webhook', status: 'enabled' }] : [] })
    if (init?.method === 'DELETE') return Response.json({ id: 'we_old', deleted: true })
    if (url.endsWith('/v1/webhook_endpoints')) return Response.json({ id: 'we_new', url: 'https://revtile.example.workers.dev/stripe/webhook', status: 'enabled', secret: 'whsec_made_by_revtile' })
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  return { calls, fetcher }
}
const SA = { type: 'service_account', project_id: 'p', client_email: 'revtile@p.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nMIIEv\n-----END PRIVATE KEY-----\n' }
const P8 = '-----BEGIN PRIVATE KEY-----\nMIGTAgEAMBMG\n-----END PRIVATE KEY-----\n'

async function call(path: string, init: RequestInit = {}, e: Env = base): Promise<Response> {
  const ctx = createExecutionContext()
  const res = await app.request(`https://revtile.example.workers.dev${path}`, init, e, ctx)
  await waitOnExecutionContext(ctx)
  return res
}
async function link(kind: string, e: Env = base): Promise<{ url: string; expiresAt: string }> {
  const res = await call('/admin/key-links', { method: 'POST', headers: { Authorization: `Bearer ${ADMIN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ for: kind }) }, e)
  expect(res.status).toBe(201)
  return res.json()
}
const pathOf = (url: string) => new URL(url).pathname + new URL(url).search
function upload(url: string, fields: Record<string, string | File>): Promise<Response> {
  const form = new FormData()
  for (const [k, v] of Object.entries(fields)) form.append(k, v)
  return call(pathOf(url), { method: 'POST', body: form })
}

beforeEach(async () => {
  forgetOwnerKeys()
  for (const t of ['owner_keys', 'key_links']) await env.DB.prepare(`DELETE FROM ${t}`).run()
})

describe('a key from the owner\'s phone', () => {
  it('the admin API makes a one-time link to a page the owner\'s RevTile serves, worded for the owner', async () => {
    const l = await link('google')
    expect(l.url).toMatch(/^https:\/\/revtile\.example\.workers\.dev\/keys\/[A-Za-z0-9_-]{30,}$/)
    expect(Date.parse(l.expiresAt) - Date.now()).toBeGreaterThan(10 * 60_000)
    const page = await call(pathOf(l.url))
    expect(page.status).toBe(200)
    expect(page.headers.get('content-type')).toContain('text/html')
    const html = await page.text()
    expect(html).toContain('Google Play')
    expect(html).toContain('type="file"')
    expect(html).toContain('name="viewport"')
    expect(html).not.toMatch(/key drop|secret|token|D1|encrypt/i)
    expect((await call('/admin/key-links', { method: 'POST', body: '{}' })).status).toBe(401)
  })

  it('a Play service account goes in once, kept encrypted, and reaches the routes as GOOGLE_SERVICE_ACCOUNT_JSON', async () => {
    const l = await link('google')
    const res = await upload(l.url, { file: new File([JSON.stringify(SA, null, 2)], 'my-project-1234.json', { type: 'application/json' }) })
    expect(res.status).toBe(200)
    expect(await res.text()).toMatch(/Google Play.*added/i)
    const row = await env.DB.prepare("SELECT ciphertext FROM owner_keys WHERE name = 'GOOGLE_SERVICE_ACCOUNT_JSON'").first<{ ciphertext: string }>()
    expect(row?.ciphertext).toBeTruthy()
    expect(row?.ciphertext).not.toContain('service_account')
    const e = await withOwnerKeys(base)
    expect(JSON.parse(e.GOOGLE_SERVICE_ACCOUNT_JSON ?? '{}')).toEqual(SA)
    // The link is spent.
    expect((await upload(l.url, { file: new File([JSON.stringify(SA)], 'x.json') })).status).toBe(410)
    expect((await call(pathOf(l.url))).status).toBe(410)
  })

  it('an App Store key brings its key id from the file name, and the issuer id the owner types', async () => {
    const l = await link('apple')
    const res = await upload(l.url, { file: new File([P8], 'AuthKey_ABC123DEFG.p8'), issuer: '57246542-96fe-1a63-e053-0824d011072a' })
    expect(res.status).toBe(200)
    const e = await withOwnerKeys(base)
    expect(e.APPLE_PRIVATE_KEY).toBe(P8)
    expect(e.APPLE_KEY_ID).toBe('ABC123DEFG')
    expect(e.APPLE_ISSUER_ID).toBe('57246542-96fe-1a63-e053-0824d011072a')
  })

  it('Stripe\'s key is pasted, not uploaded', async () => {
    const l = await link('stripe')
    expect(await (await call(pathOf(l.url))).text()).toContain('type="password"')
    expect((await upload(l.url, { key: 'rk_live_51Hx9kQ2eZvKYlo2C' })).status).toBe(200)
    expect((await withOwnerKeys(base)).STRIPE_SECRET_KEY).toBe('rk_live_51Hx9kQ2eZvKYlo2C')
  })

  it('with a Stripe key that may, RevTile sets up its own Stripe webhook and keeps its signing secret', async () => {
    const api = stripeApi()
    const withStripe = createApp({ fetcher: api.fetcher })
    const l = await link('stripe')
    const form = new FormData(); form.append('key', 'sk_live_51Hx9kQ2eZvKYlo2C')
    const ctx = createExecutionContext()
    const res = await withStripe.request(l.url, { method: 'POST', body: form }, base, ctx)
    await waitOnExecutionContext(ctx)
    expect(res.status).toBe(200)
    expect(await res.text()).toMatch(/Stripe added/)
    const create = api.calls.find((c) => c.method === 'POST')!
    expect(decodeURIComponent(create.body)).toContain('url=https://revtile.example.workers.dev/stripe/webhook')
    expect(decodeURIComponent(create.body)).toContain('enabled_events[]=customer.subscription.created')
    expect((await withOwnerKeys(base)).STRIPE_WEBHOOK_SECRET).toBe('whsec_made_by_revtile')
  })

  it('replaces RevTile\'s own old webhook when it holds no secret for it; a key that may not, still adds Stripe and says what is missing', async () => {
    const old = stripeApi({ existing: true })
    const a = createApp({ fetcher: old.fetcher })
    const l = await link('stripe')
    const form = new FormData(); form.append('key', 'sk_live_51Hx9kQ2eZvKYlo2C')
    await a.request(l.url, { method: 'POST', body: form }, base, createExecutionContext())
    expect(old.calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/v1/webhook_endpoints/we_old'))).toBe(true)
    expect((await withOwnerKeys(base)).STRIPE_WEBHOOK_SECRET).toBe('whsec_made_by_revtile')

    forgetOwnerKeys()
    await env.DB.prepare('DELETE FROM owner_keys').run()
    const denied = stripeApi({ forbidden: true })
    const b = createApp({ fetcher: denied.fetcher })
    const l2 = await link('stripe')
    const f2 = new FormData(); f2.append('key', 'rk_live_51Hx9kQ2eZvKYlo2C')
    const res = await b.request(l2.url, { method: 'POST', body: f2 }, base, createExecutionContext())
    expect(res.status).toBe(200)
    expect(await res.text()).toMatch(/Stripe added[\s\S]*secret key/i)
    expect((await withOwnerKeys(base)).STRIPE_SECRET_KEY).toBe('rk_live_51Hx9kQ2eZvKYlo2C')
    expect((await withOwnerKeys(base)).STRIPE_WEBHOOK_SECRET).toBeUndefined()
  })

  it('refuses the wrong file in plain words, and the link still works for the right one', async () => {
    const l = await link('google')
    const bad = await upload(l.url, { file: new File(['{"type":"authorized_user"}'], 'creds.json') })
    expect(bad.status).toBe(400)
    expect(await bad.text()).toMatch(/not a service account/i)
    expect((await upload(l.url, { file: new File([JSON.stringify(SA)], 'sa.json') })).status).toBe(200)
  })

  it('an unknown or expired link is refused; a secret the owner set on the Worker wins over a stored one', async () => {
    expect((await call('/keys/not-a-real-link')).status).toBe(404)
    const l = await link('stripe')
    await env.DB.prepare("UPDATE key_links SET expires_at = '2000-01-01T00:00:00Z'").run()
    expect((await upload(l.url, { key: 'sk_test_1' })).status).toBe(410)
    const l2 = await link('stripe')
    await upload(l2.url, { key: 'sk_test_stored' })
    expect((await withOwnerKeys({ ...base, STRIPE_SECRET_KEY: 'sk_test_set_directly' })).STRIPE_SECRET_KEY).toBe('sk_test_set_directly')
  })

  it('a RevTile without its encryption secret says how to fix it, and makes no link', async () => {
    const { REVTILE_KEY_SECRET: _, ...without } = base
    const res = await call('/admin/key-links', { method: 'POST', headers: { Authorization: `Bearer ${ADMIN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ for: 'google' }) }, without)
    expect(res.status).toBe(409)
    expect(await res.text()).toMatch(/revtile up/)
  })
})
