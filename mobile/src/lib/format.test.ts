import { describe, expect, it } from 'bun:test'
import { EVENT_TYPES } from './api'
import { EVENT_NAMES, formatBooked, formatCount, formatDay, relTime } from './format'

describe('formatBooked', () => {
  it('leads with the currency sold in most, not the biggest raw number (one won sale never outranks dollars)', () => {
    expect(formatBooked([{ currency: 'KRW', micros: 14_000_000_000, sales: 1 }, { currency: 'USD', micros: 3_000_000_000, sales: 40 }])).toEqual({ main: '$3,000.00', others: ['₩14,000'] })
  })
  it('breaks a tie in sales by amount, and reads an answer without counts by amount', () => {
    expect(formatBooked([{ currency: 'EUR', micros: 9_990_000, sales: 1 }, { currency: 'USD', micros: 120_500_000, sales: 1 }]).main).toBe('$120.50')
    expect(formatBooked([{ currency: 'EUR', micros: 9_990_000 }, { currency: 'USD', micros: 120_500_000 }]).main).toBe('$120.50')
  })
  it('says nothing booked when the list is empty', () => {
    expect(formatBooked([])).toEqual({ main: null, others: [] })
  })
  it('formats zero-decimal currencies', () => {
    expect(formatBooked([{ currency: 'JPY', micros: 1_000_000_000 }]).main).toBe('¥1,000')
  })
})

describe('formatCount and relTime', () => {
  it('groups thousands; null is an em dash', () => {
    expect(formatCount(1234)).toBe('1,234')
    expect(formatCount(null)).toBe('—')
  })
  it('says how long ago', () => {
    const now = Date.parse('2026-12-14T12:00:00Z')
    expect(relTime('2026-12-14T11:59:30Z', now)).toBe('just now')
    expect(relTime('2026-12-14T11:55:00Z', now)).toBe('5 min ago')
    expect(relTime('2026-12-14T09:00:00Z', now)).toBe('3 h ago')
    expect(relTime('2026-12-11T12:00:00Z', now)).toBe('3 d ago')
    expect(relTime(null, now)).toBe('—')
  })
})

describe('one name per event type, and a plain date', () => {
  it('names every event type once, for the feed, Who and Settings alike', () => {
    for (const t of EVENT_TYPES) expect(EVENT_NAMES[t].length).toBeGreaterThan(0)
    expect(EVENT_NAMES.uncanceled).toBe('Auto-renew back on')
  })
  it('writes a day as people read it', () => {
    expect(formatDay('2027-01-13T14:17:31Z')).toBe('Jan 13, 2027')
    expect(formatDay(null)).toBe('—')
  })
})
