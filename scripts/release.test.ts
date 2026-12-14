import { describe, expect, it } from 'bun:test'
import { assetName, assetUrl, formula, type Asset } from './release'

const assets: Asset[] = [
  { target: 'darwin-arm64', os: 'macos', arch: 'arm', file: 'a', sha256: 'a'.repeat(64) },
  { target: 'darwin-x64', os: 'macos', arch: 'intel', file: 'b', sha256: 'b'.repeat(64) },
  { target: 'linux-arm64', os: 'linux', arch: 'arm', file: 'c', sha256: 'c'.repeat(64) },
  { target: 'linux-x64', os: 'linux', arch: 'intel', file: 'd', sha256: 'd'.repeat(64) },
]

describe('release', () => {
  it('names and locates each archive', () => {
    expect(assetName('1.2.0', 'darwin-arm64')).toBe('revtile-1.2.0-darwin-arm64.tar.gz')
    expect(assetUrl('1.2.0', 'linux-x64')).toBe('https://github.com/team-charli/revtile/releases/download/v1.2.0/revtile-1.2.0-linux-x64.tar.gz')
  })
  it('writes a formula with one pinned download per platform and a version test', () => {
    const f = formula('1.2.0', assets)
    expect(f).toContain('class Revtile < Formula')
    expect(f).toContain('version "1.2.0"')
    expect(f).toContain('license "MIT"')
    for (const a of assets) {
      expect(f).toContain(`sha256 "${a.sha256}"`)
      expect(f).toContain(`bin.install "revtile-${a.target}" => "revtile"`)
    }
    expect(f.match(/url "/g)?.length).toBe(4)
    expect(f).toContain('shell_output("#{bin}/revtile --version")')
  })
  it('refuses a formula missing a platform', () => {
    expect(() => formula('1.2.0', assets.slice(1))).toThrow(/macos\/arm/)
  })
})
