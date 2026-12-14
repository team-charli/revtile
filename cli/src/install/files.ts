/** The Worker folder `revtile up` keeps: the released Worker this CLI carries, the owner's settings
 *  kept across updates, the one secrets file, and the pinned tools beside it. */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { CliError, type Io } from '../io'
import { parseJsonc } from '../jsonc'
import type { WorkerRelease } from '../worker-release'

export const SECRETS_FILE = '.revtile.env'
export const RELEASE_FILE = '.revtile-release.json'
const IGNORED = [SECRETS_FILE, '.revtile-deploy.json', '.revtile-workerd.json', '.revtile-state/', '.revtile-workerd.log', 'node_modules/', '.wrangler/']
/** What in wrangler.jsonc is the owner's, kept over the release on every update. */
const OWNER_KEYS = ['name', 'routes', 'workers_dev', 'account_id'] as const
const HEADER = [
  '// RevTile writes this file on every `revtile up`. It keeps what is yours: name, vars, routes,',
  '// workers_dev, account_id and the database\'s name and id. The rest belongs to the RevTile version',
  '// in .revtile-release.json.',
].join('\n')

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** The release's wrangler.jsonc with the owner's settings from `existing` laid over it. */
export function mergeConfig(release: string, existing: string | null): Json {
  const next = parseJsonc(release)
  if (!isObject(next)) throw new Error('the released wrangler.jsonc is not an object')
  if (existing === null) return next
  let old: unknown
  try { old = parseJsonc(existing) } catch { throw new CliError('wrangler.jsonc in the RevTile folder is not readable JSON; fix it or move it aside, then run `revtile up` again.') }
  if (!isObject(old)) return next
  for (const key of OWNER_KEYS) if (key in old) next[key] = old[key]
  next.vars = { ...(isObject(next.vars) ? next.vars : {}), ...(isObject(old.vars) ? old.vars : {}) }
  const oldDb = Array.isArray(old.d1_databases) ? old.d1_databases.find((d: unknown) => isObject(d) && d.binding === 'DB') : undefined
  if (isObject(oldDb) && Array.isArray(next.d1_databases)) {
    next.d1_databases = next.d1_databases.map((d: unknown) => {
      if (!isObject(d) || d.binding !== 'DB') return d
      return { ...d, ...(oldDb.database_name ? { database_name: oldDb.database_name } : {}), ...(oldDb.database_id ? { database_id: oldDb.database_id } : {}) }
    })
  }
  return next
}

export interface Installed {
  /** The version this folder held before, or null on a first install. */
  from: string | null
  /** The folder held the source-copied Worker of RevTile 1.3.0 and earlier. */
  fromSource: boolean
}

/** Writes the released Worker into `dir`, keeping the owner's settings, secrets and data. */
export function installRelease(dir: string, release: WorkerRelease): Installed {
  mkdirSync(dir, { recursive: true })
  const configPath = join(dir, 'wrangler.jsonc')
  const existing = existsSync(configPath) ? readFileSync(configPath, 'utf8') : null
  const record = join(dir, RELEASE_FILE)
  let from: string | null = null
  if (existsSync(record)) {
    try { from = String((JSON.parse(readFileSync(record, 'utf8')) as { version?: unknown }).version ?? '') || null } catch { from = null }
  }
  const fromSource = existing !== null && existsSync(join(dir, 'src', 'entry.ts'))
  if (existing !== null && from === null) from = fromSource ? 'a source copy' : 'an earlier version'
  writeFileSync(join(dir, 'revtile-worker.js'), release.bundle)
  writeFileSync(configPath, `${HEADER}\n${JSON.stringify(mergeConfig(release.config, existing), null, 2)}\n`)
  writeFileSync(record, JSON.stringify({ version: release.version, sourceHash: release.sourceHash }, null, 2) + '\n')
  ensureIgnored(dir)
  return { from, fromSource }
}

function ensureIgnored(dir: string): void {
  const path = join(dir, '.gitignore')
  const have = existsSync(path) ? readFileSync(path, 'utf8') : ''
  const lines = new Set(have.split('\n').map((l) => l.trim()))
  const missing = IGNORED.filter((l) => !lines.has(l))
  if (missing.length) writeFileSync(path, (have && !have.endsWith('\n') ? have + '\n' : have) + missing.join('\n') + '\n')
}

/** Installs exactly these npm packages beside the Worker (skipped when already there). */
export async function ensurePackages(io: Io, dir: string, deps: Record<string, string>): Promise<void> {
  const want = JSON.stringify({ name: 'revtile-worker', private: true, description: 'Installed by revtile up. Your settings are in wrangler.jsonc (vars) and .revtile.env.', dependencies: deps }, null, 2) + '\n'
  const pkgPath = join(dir, 'package.json')
  const have = Object.entries(deps).every(([name, version]) => {
    try { return (JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8')) as { version?: string }).version === version } catch { return false }
  })
  if (have && existsSync(pkgPath) && readFileSync(pkgPath, 'utf8') === want) return
  writeFileSync(pkgPath, want)
  const install = await io.exec('npm', ['install', '--no-audit', '--no-fund'], { cwd: dir })
  if (install.code !== 0) throw new CliError(`npm install failed in ${dir}:\n${install.output.trim()}`)
}

export function readEnv(path: string): Map<string, string> {
  const out = new Map<string, string>()
  if (!existsSync(path)) return out
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const eq = line.indexOf('=')
    if (eq > 0 && !line.startsWith('#')) out.set(line.slice(0, eq).trim(), line.slice(eq + 1))
  }
  return out
}

/** Writes `values` into the .env file at `path`, replacing those keys, dropping `remove`, and keeping
 *  every other line, readable only by its owner. */
export function writeEnv(path: string, values: Record<string, string>, remove: readonly string[] = []): void {
  const drop = (key: string): boolean => key in values || remove.includes(key)
  const kept = existsSync(path)
    ? readFileSync(path, 'utf8').split('\n').filter((l) => { const eq = l.indexOf('='); return l.trim() !== '' && !(eq > 0 && drop(l.slice(0, eq).trim())) })
    : []
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, [...kept, ...Object.entries(values).map(([k, v]) => `${k}=${v}`)].join('\n') + '\n', { mode: 0o600 })
  chmodSync(path, 0o600)
}

/** One line, for a .env value: a PEM key keeps its line breaks as the two characters \n, which
 *  RevTile's key readers accept; JSON is written compactly. */
export function oneLine(path: string, kind: 'pem' | 'json'): string {
  if (!existsSync(path)) throw new CliError(`No file at ${path}.`)
  const raw = readFileSync(path, 'utf8')
  if (kind === 'json') {
    try { return JSON.stringify(JSON.parse(raw)) } catch { throw new CliError(`${path} is not JSON.`) }
  }
  if (!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(raw)) throw new CliError(`${path} is not a private key (.p8).`)
  return raw.trim().replace(/\r?\n/g, '\\n')
}
