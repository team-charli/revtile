/**
 * The whole server-side contract, end to end, with no device: the sample backend
 * (examples/sample-app/backend) talks to this Worker, on workerd, which verifies Apple transactions
 * signed by RevTile's test chain. A sandbox purchase goes app → that backend → RevTile, lands on the
 * right user, and unlocks the gated route; another user can't claim it; a refund takes access away.
 */
import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeAll, describe, expect, it } from 'vitest'
import { createBackend } from '../../examples/sample-app/backend/src/app'
import { createApp } from '../src/index'
import { forgetMilestoneWrites } from '../src/milestones'
import { TEST_INTERMEDIATE_DER_B64, TEST_LEAF_DER_B64, TEST_LEAF_PKCS8_B64, TEST_ROOT_DER_B64 } from './fixtures/apple-test-chain/chain'

const BUNDLE = 'chat.charli.revtile.sample'
const DAY = 86_400_000
const der = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const part = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)))

async function signTx(over: Record<string, unknown>): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', der(TEST_LEAF_PKCS8_B64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const now = Date.now()
  const payload = {
    transactionId: '3000000001', originalTransactionId: '3000000001', bundleId: BUNDLE, productId: 'sample_pro_monthly',
    type: 'Auto-Renewable Subscription', environment: 'Sandbox', purchaseDate: now - 60_000, originalPurchaseDate: now - 60_000,
    expiresDate: now + 30 * DAY, signedDate: now, price: 4990, currency: 'USD', inAppOwnershipType: 'PURCHASED', ...over,
  }
  const input = `${part({ alg: 'ES256', x5c: [TEST_LEAF_DER_B64, TEST_INTERMEDIATE_DER_B64, TEST_ROOT_DER_B64] })}.${part(payload)}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}

const noNetwork = async (): Promise<Response> => { throw new Error('no network in this test') }

let backend: ReturnType<typeof createBackend>
let setup: () => Promise<{ purchase: { verifiedForUser: Record<string, string | null>; accessGranted: Record<string, string | null> } }>
beforeAll(() => {
  forgetMilestoneWrites()
  const revtile = createApp({ appleTrustAnchorDer: der(TEST_ROOT_DER_B64), fetcher: noNetwork })
  const revtileEnv = { ...env, APPLE_BUNDLE_ID: BUNDLE, ADMIN_TOKEN: 'sample-admin' }
  setup = async () => (await revtile.request('https://revtile.test/admin/setup', { headers: { Authorization: 'Bearer sample-admin' } }, revtileEnv, createExecutionContext())).json() as never
  const fetcher = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const ctx = createExecutionContext()
    const res = await revtile.request(String(input), init, revtileEnv, ctx)
    await waitOnExecutionContext(ctx)
    return res
  }
  backend = createBackend({ revtileUrl: 'https://revtile.test', entitlementToken: env.ENTITLEMENT_TOKEN, users: ['alice', 'bob'], fetcher: Object.assign(fetcher, { preconnect: () => {} }) })
})

async function req(path: string, o: { method?: string; session?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (o.session) headers.Authorization = `Bearer ${o.session}`
  const res = await backend.request(path, { method: o.method ?? 'GET', headers, ...(o.body !== undefined ? { body: JSON.stringify(o.body) } : {}) })
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}
const signIn = async (user: string) => (await req('/session', { method: 'POST', body: { user } })).body.session as string

describe('a sandbox purchase, from the app through this backend to RevTile and back', () => {
  it('lands on the right user, unlocks the gated route, and nobody else can claim it; a refund takes it away', async () => {
    const alice = await signIn('alice')
    const bob = await signIn('bob')

    // Before buying: no access, the gate refuses.
    expect((await req('/me/access', { session: alice })).body).toMatchObject({ access: false })
    expect((await req('/me/pro', { session: alice })).status).toBe(403)

    // The app asks for Alice's account token and buys with it (StoreKit 2 puts it in the transaction).
    const token = (await req('/me/account-token', { session: alice })).body.appAccountToken as string
    expect(token).toMatch(/^[0-9a-f-]{36}$/)
    const signed = await signTx({ appAccountToken: token })

    // Verified through this backend for the signed-in user.
    const bought = await req('/me/purchases/apple', { method: 'POST', session: alice, body: { signedTransaction: signed } })
    expect(bought.status).toBe(200)
    expect(bought.body).toMatchObject({ access: true, paying: false, environment: 'sandbox' })

    // Access, and the server-side gate opens.
    expect((await req('/me/access', { session: alice })).body).toMatchObject({ access: true, productId: 'sample_pro_monthly', environment: 'sandbox' })
    expect((await req('/me/pro', { session: alice })).status).toBe(200)

    // RevTile's own checklist now shows the purchase verified for a user, and access granted, in sandbox.
    const s = await setup()
    expect(s.purchase.verifiedForUser.sandbox).toEqual(expect.any(String))
    expect(s.purchase.accessGranted.sandbox).toEqual(expect.any(String))
    expect(s.purchase.accessGranted.production).toBeNull()

    // Bob can't restore Alice's purchase onto his account, and still has no access.
    const stolen = await req('/me/purchases/apple', { method: 'POST', session: bob, body: { signedTransaction: signed } })
    expect(stolen.status).toBe(409)
    expect(stolen.body).toEqual({ error: 'belongs_to_another_account' })
    expect((await req('/me/pro', { session: bob })).status).toBe(403)

    // A refund (Apple's revocation) arrives as a newer signed transaction: access ends.
    const refunded = await signTx({ appAccountToken: token, transactionId: '3000000002', revocationDate: Date.now(), revocationReason: 0 })
    await req('/me/purchases/apple', { method: 'POST', session: alice, body: { signedTransaction: refunded } })
    expect((await req('/me/access', { session: alice })).body).toMatchObject({ access: false })
    expect((await req('/me/pro', { session: alice })).status).toBe(403)
  })

  it('refuses calls without a session, and sign-in as an unknown user', async () => {
    expect((await req('/me/access')).status).toBe(401)
    expect((await req('/session', { method: 'POST', body: { user: 'mallory' } })).status).toBe(400)
  })
})
