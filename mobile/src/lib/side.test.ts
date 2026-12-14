import { describe, expect, it } from 'bun:test'
import { sideFor, startSide } from './side'

describe('which side Home shows', () => {
  it('shows production whenever the phone has not asked for sandbox, whatever was picked', () => {
    expect(sideFor({ includeSandbox: false }, 'sandbox')).toBe('production')
    expect(sideFor({ includeSandbox: true }, 'sandbox')).toBe('sandbox')
    expect(sideFor({ includeSandbox: true }, 'production')).toBe('production')
  })
  it('opens every server on production, the built-in demo included', () => {
    expect(startSide({ demo: true, includeSandbox: true })).toBe('production')
    expect(startSide({ demo: true, includeSandbox: false })).toBe('production')
    expect(startSide({ demo: false, includeSandbox: true })).toBe('production')
    expect(startSide(null)).toBe('production')
  })
})
