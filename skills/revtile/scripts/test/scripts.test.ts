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
    const lines = heroLines({ new_5h: 1, new_12h: 2, new_24h: 3, paying: 10, paying_apple: 6, paying_play: 1, paying_stripe: 3, trials: 2, unattributed: 1 })
    expect(lines[0]).toBe('🦖 RevTile: 10 paying (App Store 6 · Play 1 · Web 3)')
    expect(lines[1]).toBe('   New subscribers: 1 in 5 h · 2 in 12 h · 3 in 24 h')
    expect(lines[2]).toBe('   Trials in flight: 2 · 1 paying without a user id')
    expect(lines).toHaveLength(3)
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

describe('google-setup: the Google Cloud side, run by the agent with the owner\'s gcloud sign-in', () => {
  const fake = (o: { signedIn?: boolean; exists?: boolean } = {}) => {
    const calls: string[][] = []
    const run = async (args: string[]) => {
      calls.push(args)
      if (args[0] === 'config') return { code: 0, out: o.signedIn === false ? '(unset)' : 'owner@example.com' }
      if (o.exists && args.join(' ').startsWith('iam service-accounts create')) return { code: 1, out: 'ERROR: Service account revtile already exists within project' }
      return { code: 0, out: '' }
    }
    return { calls, run }
  }
  it('creates a project when none is named, then the APIs, the service account, its roles and its key, in that order', async () => {
    const { googleCloudSide } = await import('../google-setup')
    const f = fake()
    const r = await googleCloudSide(f.run, { project: null, keyPath: '/w/.revtile-google.json', newProjectId: 'revtile-abc123' })
    expect(r).toEqual({ project: 'revtile-abc123', email: 'revtile@revtile-abc123.iam.gserviceaccount.com' })
    expect(f.calls.map((c) => c.slice(0, 3).join(' '))).toEqual([
      'config get-value account',
      'projects create revtile-abc123',
      'services enable androidpublisher.googleapis.com',
      'iam service-accounts create',
      'projects add-iam-policy-binding revtile-abc123',
      'iam service-accounts add-iam-policy-binding',
      'iam service-accounts keys',
    ])
    expect(f.calls.at(-1)).toContain('/w/.revtile-google.json')
  })
  it('uses the owner\'s project when named, and an existing service account', async () => {
    const { googleCloudSide } = await import('../google-setup')
    const f = fake({ exists: true })
    await googleCloudSide(f.run, { project: 'my-app', keyPath: '/k', newProjectId: 'unused' })
    expect(f.calls.some((c) => c[0] === 'projects' && c[1] === 'create')).toBe(false)
  })
  it('says how to sign in when gcloud is not', async () => {
    const { googleCloudSide } = await import('../google-setup')
    await expect(googleCloudSide(fake({ signedIn: false }).run, { project: null, keyPath: '/k', newProjectId: 'x' })).rejects.toThrow(/gcloud auth login --no-launch-browser/)
  })
  it('writes the settings into wrangler.jsonc, keeping its header and the owner\'s vars', async () => {
    const { mkdtempSync, writeFileSync, readFileSync } = await import('node:fs')
    const { join } = await import('node:path')
    const { tmpdir } = await import('node:os')
    const { setVars } = await import('../google-setup')
    const dir = mkdtempSync(join(tmpdir(), 'rt-g-'))
    writeFileSync(join(dir, 'wrangler.jsonc'), '// RevTile writes this file\n{ "name": "revtile", "vars": { "APPLE_BUNDLE_ID": "com.x" } }\n')
    setVars(dir, { GOOGLE_PLAY_PACKAGE_NAME: 'com.x' })
    const text = readFileSync(join(dir, 'wrangler.jsonc'), 'utf8')
    expect(text.startsWith('// RevTile writes this file\n')).toBe(true)
    expect(JSON.parse(text.split('\n').slice(1).join('\n')).vars).toEqual({ APPLE_BUNDLE_ID: 'com.x', GOOGLE_PLAY_PACKAGE_NAME: 'com.x' })
  })
})
