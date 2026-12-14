import { env } from 'cloudflare:workers'
import { describe, expect, it, vi } from 'vitest'
import { mirrorToPosthog } from '../src/posthog'
import type { Change } from '../src/types'

const change: Change = {
  subscription: {
    id: 's', store: 'stripe', storeRef: 'sub_1', userId: 'user-1', productId: 'pro_monthly', status: 'active',
    periodStart: null, periodEnd: null, graceUntil: null, autoRenew: true, priceMicros: 59_990_000, currency: 'USD',
    environment: 'production', createdAt: 'x', updatedAt: 'x',
  },
  event: { store: 'stripe', storeRef: 'sub_1', type: 'renewed', storeType: 'invoice.paid', occurredAt: '2026-12-01T00:00:00Z', priceMicros: 59_990_000, currency: 'USD', payloadHash: 'stripe:evt_9' },
}

describe('mirrorToPosthog', () => {
  it('posts the event to the capture endpoint', async () => {
    const fetcher = vi.fn(async () => new Response('{}'))
    await mirrorToPosthog({ ...env, POSTHOG_PROJECT_API_KEY: 'phc_test', POSTHOG_HOST: 'https://ph.test' }, change, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://ph.test/capture/')
    expect(JSON.parse(String(init.body))).toEqual({
      api_key: 'phc_test',
      event: 'revtile.subscription.renewed',
      distinct_id: 'user-1',
      timestamp: '2026-12-01T00:00:00Z',
      properties: { store: 'stripe', product_id: 'pro_monthly', status: 'active', price: 59.99, currency: 'USD', environment: 'production', store_type: 'invoice.paid', $insert_id: 'stripe:evt_9' },
    })
  })
  it('names an unattributed purchase by its store reference', async () => {
    const fetcher = vi.fn(async () => new Response('{}'))
    await mirrorToPosthog({ ...env, POSTHOG_PROJECT_API_KEY: 'phc_test' }, { ...change, subscription: { ...change.subscription, userId: null } }, fetcher)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://us.i.posthog.com/capture/')
    expect(JSON.parse(String(init.body)).distinct_id).toBe('revtile:stripe:sub_1')
  })
  it('does nothing without a key and never throws', async () => {
    const fetcher = vi.fn(async () => { throw new Error('down') })
    await mirrorToPosthog({ ...env, POSTHOG_PROJECT_API_KEY: undefined }, change, fetcher)
    expect(fetcher).not.toHaveBeenCalled()
    await expect(mirrorToPosthog({ ...env, POSTHOG_PROJECT_API_KEY: 'k' }, change, fetcher)).resolves.toBeUndefined()
  })
})
