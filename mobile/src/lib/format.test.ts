import { describe, expect, it } from 'bun:test'
import { formatBooked, formatCount, relTime } from './format'

describe('formatBooked', () => {
  it('puts the largest amount first and the rest under it', () => {
    expect(formatBooked([{ currency: 'EUR', micros: 9_990_000 }, { currency: 'USD', micros: 120_500_000 }])).toEqual({ main: '$120.50', others: ['€9.99'] })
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
