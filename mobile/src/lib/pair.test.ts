import { describe, expect, it } from 'bun:test'
import { parsePairUrl } from './pair'

describe('parsePairUrl', () => {
  it('reads a revtile:// pair URL', () => {
    expect(parsePairUrl('revtile://pair?u=https%3A%2F%2Frt.example.workers.dev&t=AbC-_1&n=rt.example.workers.dev')).toEqual({
      url: 'https://rt.example.workers.dev', token: 'AbC-_1', name: 'rt.example.workers.dev',
    })
  })
  it('accepts surrounding whitespace from a paste, and a URL-encoded name', () => {
    expect(parsePairUrl('  revtile://pair?u=http%3A%2F%2Flocalhost%3A8787&t=tok&n=My%20RevTile \n')).toEqual({ url: 'http://localhost:8787', token: 'tok', name: 'My RevTile' })
  })
  it('falls back to the server host when n is missing', () => {
    expect(parsePairUrl('revtile://pair?u=https%3A%2F%2Fa.example&t=tok')?.name).toBe('a.example')
  })
  it('refuses a missing token, a missing or non-http server, another scheme, or junk', () => {
    expect(parsePairUrl('revtile://pair?u=https%3A%2F%2Fa.example')).toBeNull()
    expect(parsePairUrl('revtile://pair?t=tok')).toBeNull()
    expect(parsePairUrl('revtile://pair?u=ftp%3A%2F%2Fa.example&t=tok')).toBeNull()
    expect(parsePairUrl('https://a.example/pair?u=https%3A%2F%2Fa.example&t=tok')).toBeNull()
    expect(parsePairUrl('revtile://settings?u=https%3A%2F%2Fa.example&t=tok')).toBeNull()
    expect(parsePairUrl('not a url')).toBeNull()
    expect(parsePairUrl('')).toBeNull()
  })
})
