import { describe, expect, it } from 'bun:test'
import { STRIPE_EVENTS, endpointForm, ensureEndpoint } from '../stripe-webhook'
import { PLAY_PUBLISHER, subscriptionBody } from '../google-pubsub'
import { serverApiBase } from '../apple-test-notification'
import { heroLines } from '../hero'
import { ago } from '../doctor'
import { parseArgs } from '../lib/args'

describe('stripe-webhook', () => {
  it('asks for exactly the events RevTile handles', () => {
    expect([...STRIPE_EVENTS]).toEqual(['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'invoice.paid', 'invoice.payment_failed', 'charge.refunded', 'checkout.session.completed'])
    const form = endpointForm('https://revtile.example.workers.dev/')
    expect(form.get('url')).toBe('https://revtile.example.workers.dev/stripe/webhook')
    expect(form.getAll('enabled_events[]')).toEqual([...STRIPE_EVENTS])
  })
  it('reuses an endpoint that already points at the Worker', async () => {
    const calls: string[] = []
    const fetcher = (async (url: string | URL | Request) => {
      calls.push(String(url))
      return new Response(JSON.stringify({ data: [{ id: 'we_1', url: 'https://w.dev/stripe/webhook', status: 'enabled' }] }))
    }) as typeof fetch
    const r = await ensureEndpoint('sk_test', 'https://w.dev', fetcher)
    expect(r).toEqual({ endpoint: { id: 'we_1', url: 'https://w.dev/stripe/webhook', status: 'enabled' }, created: false })
    expect(calls).toEqual(['https://api.stripe.com/v1/webhook_endpoints?limit=100'])
  })
})

describe('google-pubsub', () => {
  it('pushes to the Worker with an OIDC token whose audience is the push URL', () => {
    const body = subscriptionBody('proj', 'revtile-rtdn', 'https://w.dev', 'sa@proj.iam.gserviceaccount.com')
    expect(body.topic).toBe('projects/proj/topics/revtile-rtdn')
    expect(body.pushConfig).toEqual({ pushEndpoint: 'https://w.dev/google/rtdn', oidcToken: { serviceAccountEmail: 'sa@proj.iam.gserviceaccount.com', audience: 'https://w.dev/google/rtdn' } })
    expect(PLAY_PUBLISHER).toBe('serviceAccount:google-play-developer-notifications@system.gserviceaccount.com')
  })
})

describe('apple-test-notification', () => {
  it('talks to the right App Store Server API host', () => {
    expect(serverApiBase(true)).toBe('https://api.storekit-sandbox.itunes.apple.com')
    expect(serverApiBase(false)).toBe('https://api.storekit.itunes.apple.com')
  })
})

describe('hero and doctor', () => {
  it('prints the hero', () => {
    const lines = heroLines({ new_5h: 1, new_12h: 2, new_24h: 3, paying: 10, paying_apple: 6, paying_play: 1, paying_stripe: 3, trials: 2, unattributed: 1 }, 'https://claude.ai/artifact/x')
    expect(lines[0]).toBe('🦖 RevTile: 10 paying (App Store 6 · Play 1 · Web 3)')
    expect(lines[1]).toBe('   New subscribers: 1 in 5 h · 2 in 12 h · 3 in 24 h')
    expect(lines[2]).toBe('   Trials in flight: 2 · 1 paying without a user id')
    expect(lines[3]).toBe('   Dashboard: https://claude.ai/artifact/x')
  })
  it('says how long ago', () => {
    const now = Date.parse('2026-12-14T12:00:00Z')
    expect(ago(null, now)).toBe('never')
    expect(ago('2026-12-14T11:40:00Z', now)).toBe('within the hour')
    expect(ago('2026-12-14T02:00:00Z', now)).toBe('10 h ago')
    expect(ago('2026-12-10T12:00:00Z', now)).toBe('4 days ago')
  })
  it('parses flags', () => {
    expect(parseArgs(['--a', '1', '--sandbox', '--b', 'x'])).toEqual({ a: '1', sandbox: 'true', b: 'x' })
  })
})

describe('apple-test-notification testStatus', () => {
  it('waits (null) while Apple answers 404, and returns the payload once it is there', async () => {
    const { testStatus } = await import('../apple-test-notification')
    let n = 0
    const fetcher = (async () => (++n === 1 ? new Response('{"errorCode":4040008}', { status: 404 }) : Response.json({ signedPayload: 'a.b.c', sendAttempts: [{ sendAttemptResult: 'SUCCESS' }] }))) as unknown as typeof fetch
    expect(await testStatus('t', true, 'tok', fetcher)).toBeNull()
    expect(await testStatus('t', true, 'tok', fetcher)).toEqual({ signedPayload: 'a.b.c', sendAttempts: [{ sendAttemptResult: 'SUCCESS' }] })
  })
})

describe('reading RevTile\'s database', () => {
  it('asks for the Worker folder, and names the CLI for a self-hosted RevTile', async () => {
    const { queryFor } = await import('../d1')
    expect(() => queryFor({})).toThrow(/--worker-dir .*revtile status/)
  })
})

describe('putWorkerSecret on a self-hosted RevTile', () => {
  it('writes into the folder\'s .revtile.env (mode 600), replacing the old value, and runs no wrangler', async () => {
    const { mkdtempSync, writeFileSync, readFileSync, statSync } = await import('node:fs')
    const { join } = await import('node:path')
    const { tmpdir } = await import('node:os')
    const dir = mkdtempSync(join(tmpdir(), 'rt-self-'))
    writeFileSync(join(dir, '.revtile.env'), 'ENTITLEMENT_TOKEN=a\nREVTILE_MODE=triceratops\nSTRIPE_WEBHOOK_SECRET=old\n', { mode: 0o600 })
    const { putWorkerSecret } = await import('../lib/args')
    await putWorkerSecret(dir, 'STRIPE_WEBHOOK_SECRET', 'whsec_new')
    expect(readFileSync(join(dir, '.revtile.env'), 'utf8')).toBe('ENTITLEMENT_TOKEN=a\nREVTILE_MODE=triceratops\nSTRIPE_WEBHOOK_SECRET=whsec_new\n')
    expect(statSync(join(dir, '.revtile.env')).mode & 0o777).toBe(0o600)
  })
})
