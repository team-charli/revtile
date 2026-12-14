import { describe, expect, it } from 'vitest'
import { formatPrice, notificationFor } from '../src/copy'
import type { EventType, StoreId } from '../src/types'

const base = { store: 'google_play' as StoreId, environment: 'production' as const, productName: 'starter', priceMicros: 51_270_000, currency: 'USD' }
const n = (type: EventType, over: Partial<Parameters<typeof notificationFor>[0]> = {}) => notificationFor({ ...base, type, ...over })
const noPrice = { priceMicros: null, currency: null }

describe('notificationFor', () => {
  const rows: [EventType, string, string, string][] = [
    ['started', 'New subscriber', 'Someone just started starter (Play) for $51.27.', 'Someone just started starter (Play).'],
    ['trial_started', 'Trial started', 'Someone just started a starter trial (Play).', 'Someone just started a starter trial (Play).'],
    ['converted', 'Trial converted', 'A trial just turned into starter (Play) for $51.27.', 'A trial just turned into starter (Play).'],
    ['renewed', 'Renewal', 'starter (Play) just renewed for $51.27.', 'starter (Play) just renewed.'],
    ['canceled', 'Auto-renew off', 'Someone turned off auto-renew on starter (Play).', 'Someone turned off auto-renew on starter (Play).'],
    ['uncanceled', 'Auto-renew back on', 'Someone turned auto-renew back on for starter (Play).', 'Someone turned auto-renew back on for starter (Play).'],
    ['billing_issue', 'Billing problem', 'A starter payment failed (Play).', 'A starter payment failed (Play).'],
    ['recovered', 'Billing recovered', 'A failed starter payment went through (Play).', 'A failed starter payment went through (Play).'],
    ['expired', 'Expired', 'A starter subscription ended (Play).', 'A starter subscription ended (Play).'],
    ['refunded', 'Refund', 'Play refunded $51.27 of starter.', 'Play refunded a starter payment.'],
  ]
  for (const [type, label, withPrice, without] of rows) {
    it(`${type}: with a price`, () => {
      expect(n(type)).toEqual({ title: `${label} 🦖`, body: withPrice })
    })
    it(`${type}: without a price`, () => {
      expect(n(type, noPrice)).toEqual({ title: `${label} 🦖`, body: without })
    })
  }

  it('names the stores App Store, Play and Stripe', () => {
    expect(n('started', { store: 'apple' }).body).toContain('(App Store)')
    expect(n('started', { store: 'stripe' }).body).toContain('(Stripe)')
  })

  it('starts a sandbox title with [Sandbox]', () => {
    expect(n('started', { environment: 'sandbox' }).title).toBe('[Sandbox] New subscriber 🦖')
  })

  it('never carries a flag (no regional-indicator characters)', () => {
    for (const [type] of rows) {
      const { title, body } = n(type)
      expect(/[\u{1F1E6}-\u{1F1FF}]/u.test(title + body)).toBe(false)
    }
  })
})

describe('formatPrice', () => {
  it('formats micros in the currency, zero- and three-decimal ones included', () => {
    expect(formatPrice(1_000_000_000, 'JPY')).toBe('¥1,000')
    expect(formatPrice(1_500_000, 'KWD')).toMatch(/^KWD\s1\.500$/)
    expect(formatPrice(59_990_000, 'EUR')).toBe('€59.99')
  })
  it('falls back to the amount and code for a currency Intl does not know', () => {
    expect(formatPrice(5_000_000, 'XYZ1')).toBe('5 XYZ1')
  })
})
