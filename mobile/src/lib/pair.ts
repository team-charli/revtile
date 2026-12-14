/** The pair link `revtile phone` shows as a QR code: revtile://pair?u=<server>&t=<token>&n=<name>. */
export interface PairTarget {
  url: string
  token: string
  name: string
}

export function parsePairUrl(raw: string): PairTarget | null {
  const s = raw.trim()
  if (!s) return null
  let parsed: URL
  try {
    parsed = new URL(s)
  } catch {
    return null
  }
  if (parsed.protocol !== 'revtile:') return null
  // revtile://pair?… parses with host "pair"; revtile:pair?… with pathname "pair".
  const where = (parsed.host || parsed.pathname).replace(/^\/+|\/+$/g, '')
  if (where !== 'pair') return null
  const token = parsed.searchParams.get('t')?.trim() ?? ''
  const server = parsed.searchParams.get('u')?.trim() ?? ''
  if (!token || !server) return null
  let url: URL
  try {
    url = new URL(server)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHost(url.hostname))) return null
  const base = url.origin + url.pathname.replace(/\/+$/, '')
  const name = parsed.searchParams.get('n')?.trim() || url.host
  return { url: base, token, name }
}

/** Plain http is for a RevTile on your own network only (Triceratops on a home server). */
export function isLocalHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === 'localhost' || h === '::1' || h.endsWith('.local')) return true
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h)
  if (!m) return false
  const [a, b] = [Number(m[1]), Number(m[2])]
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
}
