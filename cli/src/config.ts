/** Where the CLI keeps its RevTile: `{ url, adminToken }` in $XDG_CONFIG_HOME/revtile/config.json
 *  (~/.config/revtile/config.json), mode 600. REVTILE_URL and REVTILE_ADMIN_TOKEN override it. */
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { CliError, type Io } from './io'
import { isRecord } from './records'

export interface Target {
  url: string
  token: string
}

interface Saved {
  url?: string
  adminToken?: string
}

export function configPath(io: Io): string {
  const xdg = io.env.XDG_CONFIG_HOME?.trim()
  const base = xdg ? xdg : join(io.homedir, '.config')
  return join(base, 'revtile', 'config.json')
}

/** A RevTile address as typed: a scheme added when missing, the trailing slash dropped. */
export function normalizeUrl(raw: string): string {
  let s = raw.trim()
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = (/^(localhost|127\.|\[::1\])/.test(s) ? 'http://' : 'https://') + s
  let u: URL
  try { u = new URL(s) } catch { throw new CliError(`That is not a URL: ${raw}`) }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new CliError(`RevTile answers on http or https, not ${u.protocol}`)
  if (u.search || u.hash) throw new CliError('Give the RevTile address without a query or fragment.')
  return (u.origin + u.pathname).replace(/\/+$/, '')
}

function readSaved(io: Io): Saved {
  const path = configPath(io)
  if (!existsSync(path)) return {}
  let raw: unknown
  try { raw = JSON.parse(readFileSync(path, 'utf8')) } catch {
    throw new CliError(`${path} is not readable JSON. Run \`revtile logout\` and \`revtile login <url>\` again.`)
  }
  if (!isRecord(raw)) return {}
  const out: Saved = {}
  if (typeof raw.url === 'string') out.url = raw.url
  if (typeof raw.adminToken === 'string') out.adminToken = raw.adminToken
  return out
}

/** The RevTile to talk to: the env first, then the file. */
export function resolveTarget(io: Io): Target {
  const saved = readSaved(io)
  const url = io.env.REVTILE_URL?.trim() || saved.url
  const token = io.env.REVTILE_ADMIN_TOKEN?.trim() || saved.adminToken
  if (!url || !token) {
    throw new CliError(
      'Not logged in to a RevTile. Run `revtile login <url>` (it asks for the admin token),\n' +
      'or set REVTILE_URL and REVTILE_ADMIN_TOKEN.',
    )
  }
  return { url: normalizeUrl(url), token }
}

export function saveConfig(io: Io, target: Target): string {
  const path = configPath(io)
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  writeFileSync(path, JSON.stringify({ url: target.url, adminToken: target.token }, null, 2) + '\n', { mode: 0o600 })
  chmodSync(path, 0o600)
  return path
}

export function removeConfig(io: Io): string | null {
  const path = configPath(io)
  if (!existsSync(path)) return null
  rmSync(path)
  return path
}
