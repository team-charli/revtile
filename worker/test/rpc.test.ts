import { createExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { RevTile, rpcTestOptions } from '../src/rpc'
import { TEST_INTERMEDIATE_DER_B64, TEST_LEAF_DER_B64, TEST_LEAF_PKCS8_B64, TEST_ROOT_DER_B64 } from './fixtures/apple-test-chain/chain'

const BUNDLE = 'chat.example.rpc'
const der = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const part = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)))
async function signTx(over: Record<string, unknown>): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', der(TEST_LEAF_PKCS8_B64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const now = Date.now()
  const payload = { transactionId: '4000000001', originalTransactionId: '4000000001', bundleId: BUNDLE, productId: 'pro', type: 'Auto-Renewable Subscription', environment: 'Sandbox', purchaseDate: now - 60_000, originalPurchaseDate: now - 60_000, expiresDate: now + 30 * 86_400_000, signedDate: now, price: 4990, currency: 'USD', inAppOwnershipType: 'PURCHASED', ...over }
  const input = `${part({ alg: 'ES256', x5c: [TEST_LEAF_DER_B64, TEST_INTERMEDIATE_DER_B64, TEST_ROOT_DER_B64] })}.${part(payload)}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}

// No ENTITLEMENT_TOKEN at all: the developer's own Worker calls RevTile through a service binding.
const noTokenEnv = { ...env, ENTITLEMENT_TOKEN: '', APPLE_BUNDLE_ID: BUNDLE }
const revtile = () => {
  rpcTestOptions({ appleTrustAnchorDer: der(TEST_ROOT_DER_B64) })
  return new RevTile(createExecutionContext(), noTokenEnv)
}

describe('RevTile over a service binding: the same three calls, with no token at all', () => {
  it('issues account tokens', async () => {
    const t = await revtile().accountToken('worker-user-1')
    expect(t.appAccountToken).toMatch(/^[0-9a-f-]{36}$/)
    expect((await revtile().accountToken('worker-user-1')).appAccountToken).toBe(t.appAccountToken)
  })

  it('verifies a purchase for the user it names, refuses someone else\'s, and answers access', async () => {
    const mine = (await revtile().accountToken('rpc-alice')).appAccountToken
    await revtile().accountToken('rpc-bob')
    const signed = await signTx({ appAccountToken: mine })
    expect(await revtile().verifyApple(signed, 'rpc-alice')).toMatchObject({ status: 200, body: { access: true, paying: false } })
    expect(await revtile().verifyApple(signed, 'rpc-bob')).toEqual({ status: 409, body: { error: 'belongs_to_another_account' } })
    expect(await revtile().entitlement('rpc-alice')).toMatchObject({ access: true, environment: 'sandbox', productId: 'pro' })
    expect(await revtile().entitlement('rpc-bob')).toMatchObject({ access: false })
  })

  it('the public routes still refuse an empty token: a binding is the only way in without one', async () => {
    const res = await (await import('../src/index')).createApp().request('https://revtile.test/entitlement/rpc-alice', { headers: { Authorization: 'Bearer ' } }, noTokenEnv, createExecutionContext())
    expect(res.status).toBe(401)
  })
})
