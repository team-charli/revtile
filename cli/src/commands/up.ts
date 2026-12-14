/** revtile up: the whole server side in one command. It copies the Worker into the developer's
 *  folder, keeps its secrets in one file there, and then either deploys it to Cloudflare (on a
 *  temporary account that the developer claims, when wrangler has no login) or starts it on this
 *  machine under workerd. Then it logs this CLI in to it. No token is ever printed: the agent
 *  that runs this never sees one. */
import { randomBytes } from 'node:crypto'
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { str, bool } from '../args'
import type { Command } from '../command'
import { saveConfig } from '../config'
import { fg } from '../format'
import { CliError, type Io } from '../io'

const SECRETS_FILE = '.revtile.env'
/** What the last deploy from this folder was: { url, temporary, firstTemporaryAt }. No secrets. */
const DEPLOY_FILE = '.revtile-deploy.json'
/** A temporary account's claim window, less a margin: within it wrangler still holds its credentials. */
const TEMPORARY_WINDOW_MS = 55 * 60_000
const IGNORED = [SECRETS_FILE, DEPLOY_FILE, '.revtile-state/', '.revtile-workerd.log', 'node_modules/', '.wrangler/']
const HEALTH_TRIES = 30
const DEFAULT_PORT = 8787

/** Where the Worker's source is: REVTILE_WORKER_SOURCE, else the `worker/` beside this CLI in the
 *  RevTile plugin (cli/src/commands → worker). */
function workerSource(io: Io): string {
  const fromEnv = io.env.REVTILE_WORKER_SOURCE?.trim()
  const dir = fromEnv || resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'worker')
  if (!existsSync(join(dir, 'wrangler.jsonc'))) {
    throw new CliError(`No RevTile Worker source at ${dir}. Run this from the RevTile plugin, or set REVTILE_WORKER_SOURCE to its worker/ folder.`)
  }
  return dir
}

/** Copies the Worker into `dir` the first time; later runs keep the developer's copy as it is. */
function ensureWorker(io: Io, dir: string): boolean {
  if (existsSync(join(dir, 'wrangler.jsonc'))) return false
  const src = workerSource(io)
  mkdirSync(dir, { recursive: true })
  cpSync(src, dir, {
    recursive: true,
    filter: (from) => !/[\\/](node_modules|\.wrangler|test|\.revtile-state)([\\/]|$)/.test(from.slice(src.length)) && !from.endsWith(SECRETS_FILE),
  })
  return true
}

function ensureIgnored(dir: string): void {
  const path = join(dir, '.gitignore')
  const have = existsSync(path) ? readFileSync(path, 'utf8') : ''
  const lines = new Set(have.split('\n').map((l) => l.trim()))
  const missing = IGNORED.filter((l) => !lines.has(l))
  if (missing.length) writeFileSync(path, (have && !have.endsWith('\n') ? have + '\n' : have) + missing.join('\n') + '\n')
}

function readEnv(path: string): Map<string, string> {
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
function writeEnv(path: string, values: Record<string, string>, remove: readonly string[] = []): void {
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
function oneLine(path: string, kind: 'pem' | 'json'): string {
  if (!existsSync(path)) throw new CliError(`No file at ${path}.`)
  const raw = readFileSync(path, 'utf8')
  if (kind === 'json') {
    try { return JSON.stringify(JSON.parse(raw)) } catch { throw new CliError(`${path} is not JSON.`) }
  }
  if (!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(raw)) throw new CliError(`${path} is not a private key (.p8).`)
  return raw.trim().replace(/\r?\n/g, '\\n')
}

interface DeployRecord { url: string; temporary: boolean; firstTemporaryAt: number | null }

function readDeploy(dir: string): DeployRecord | null {
  const path = join(dir, DEPLOY_FILE)
  if (!existsSync(path)) return null
  try {
    const raw: unknown = JSON.parse(readFileSync(path, 'utf8'))
    if (typeof raw !== 'object' || raw === null) return null
    const o = raw as Record<string, unknown>
    return { url: String(o.url ?? ''), temporary: o.temporary === true, firstTemporaryAt: typeof o.firstTemporaryAt === 'number' ? o.firstTemporaryAt : null }
  } catch { return null }
}

const token = (): string => randomBytes(32).toString('hex')

async function healthy(io: Io, url: string): Promise<boolean> {
  const signal = new AbortController().signal
  for (let i = 0; i < HEALTH_TRIES; i++) {
    try {
      const res = await io.fetch(`${url}/health`)
      if (res.ok) return true
    } catch { /* not up yet */ }
    await io.sleep(1000, signal)
  }
  return false
}

export const up: Command = {
  name: 'up',
  summary: 'put your RevTile up: on Cloudflare (claim it with one tap) or on this machine',
  usage: 'revtile up [--dir <folder>] [--self-host [--port <n>]] [--backend-env <file>] [--apple-key <.p8>] [--google-service-account <.json>]',
  details: [
    'Copies the RevTile Worker into --dir (default ~/revtile-worker) the first time and installs its',
    'packages. Keeps its secrets in <dir>/.revtile.env, readable only by you and ignored by git: two new',
    'random tokens (ENTITLEMENT_TOKEN for your server, ADMIN_TOKEN for this CLI and your phone), and the',
    'store keys you name. A later run keeps the tokens and adds keys.',
    '',
    'On Cloudflare (the default): `wrangler deploy --secrets-file`. With no Cloudflare login, wrangler',
    'deploys to a temporary account and prints a claim link: open it within 60 minutes to sign up or',
    'sign in, and the account, the Worker and its database are yours.',
    '--self-host: runs the same Worker on this machine under workerd, listening on 127.0.0.1 only',
    '  (--port, default 8787). Its data stays in <dir>/.revtile-state.',
    '',
    'Then logs this CLI in to it (so `revtile phone --link` works) and, with --backend-env, writes',
    'REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN into your server\'s .env file. No token is ever printed.',
    '--apple-key        the App Store Server API key (.p8) → APPLE_PRIVATE_KEY',
    '--google-service-account  the Play service account (.json) → GOOGLE_SERVICE_ACCOUNT_JSON',
  ].join('\n'),
  flags: { strings: ['dir', 'port', 'backend-env', 'apple-key', 'google-service-account'], booleans: ['self-host'] },
  async run({ io, args, style }) {
    const dir = resolve(str(args, 'dir') ?? join(io.homedir, 'revtile-worker'))
    const selfHost = bool(args, 'self-host')
    const port = Number(str(args, 'port') ?? DEFAULT_PORT)
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new CliError('--port takes a port number.')

    // The Worker, its packages, and its secrets file.
    if (ensureWorker(io, dir)) io.write(`Copied the RevTile Worker to ${dir}.\n`)
    ensureIgnored(dir)
    const install = await io.exec('npm', ['install', '--no-audit', '--no-fund'], { cwd: dir })
    if (install.code !== 0) throw new CliError(`npm install failed in ${dir}:\n${install.output.trim()}`)
    const secretsPath = join(dir, SECRETS_FILE)
    const have = readEnv(secretsPath)
    const secrets: Record<string, string> = {
      ENTITLEMENT_TOKEN: have.get('ENTITLEMENT_TOKEN') || token(),
      ADMIN_TOKEN: have.get('ADMIN_TOKEN') || token(),
    }
    const appleKey = str(args, 'apple-key')
    if (appleKey) secrets.APPLE_PRIVATE_KEY = oneLine(resolve(appleKey), 'pem')
    const google = str(args, 'google-service-account')
    if (google) secrets.GOOGLE_SERVICE_ACCOUNT_JSON = oneLine(resolve(google), 'json')
    // A self-hosted RevTile says so in its status ("Triceratops Mode"); on Cloudflare the key is absent.
    if (selfHost) secrets.REVTILE_MODE = 'triceratops'
    writeEnv(secretsPath, secrets, selfHost ? [] : ['REVTILE_MODE'])

    let url: string
    let claim: string | null = null
    if (selfHost) {
      url = `http://127.0.0.1:${port}`
      io.spawnDetached('npx', ['workerd', 'serve', '--experimental', '-s', `http=127.0.0.1:${port}`, '--env-file', secretsPath, '--data-dir', join(dir, '.revtile-state'), '.'], { cwd: dir, log: join(dir, '.revtile-workerd.log') })
    } else {
      const who = await io.exec('wrangler', ['whoami'], { cwd: dir })
      const signedOut = /not authenticated/i.test(who.output)
      const last = readDeploy(dir)
      // Deployed from here before, and past the temporary account's hour (claimed, or gone): signed
      // out now means a login is due, never a second temporary account.
      if (signedOut && last && !(last.temporary && last.firstTemporaryAt !== null && io.now() - last.firstTemporaryAt < TEMPORARY_WINDOW_MS)) {
        throw new CliError([
          `This RevTile was deployed before (${last.url}), and wrangler is not signed in to its account.`,
          'Sign wrangler in, then run `revtile up` again:',
          '  wrangler login                              # on a computer with a browser',
          '  wrangler login --device --browser=false     # anywhere else: open the link it prints and approve',
        ].join('\n'))
      }
      const deploy = await io.exec('wrangler', ['deploy', ...(signedOut ? ['--temporary'] : []), '--secrets-file', secretsPath], { cwd: dir })
      if (deploy.code !== 0) throw new CliError(`wrangler deploy failed:\n${deploy.output.trim()}`)
      const found = deploy.output.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/)
      if (!found) throw new CliError(`wrangler deployed, but its output named no workers.dev address:\n${deploy.output.trim()}`)
      url = found[0]
      claim = deploy.output.match(/https:\/\/dash\.cloudflare\.com\/claim-preview\?\S+/)?.[0] ?? null
      const firstTemporaryAt = signedOut ? (last?.temporary && last.firstTemporaryAt !== null ? last.firstTemporaryAt : io.now()) : null
      const record: DeployRecord = { url, temporary: signedOut, firstTemporaryAt }
      writeFileSync(join(dir, DEPLOY_FILE), JSON.stringify(record, null, 2) + '\n')
    }

    if (!(await healthy(io, url))) {
      const where = selfHost ? ` (its log: ${join(dir, '.revtile-workerd.log')})` : ''
      throw new CliError(`RevTile at ${url} did not answer /health within ${HEALTH_TRIES} seconds${where}.`)
    }
    saveConfig(io, { url, token: secrets.ADMIN_TOKEN! })
    const backendEnv = str(args, 'backend-env')
    if (backendEnv) writeEnv(resolve(backendEnv), { REVTILE_URL: url, REVTILE_ENTITLEMENT_TOKEN: secrets.ENTITLEMENT_TOKEN! })

    io.write(`${fg(style, 'green', 'RevTile is up')} at ${url}\n`)
    if (claim) io.write(`Claim it (open within 60 minutes, sign up or sign in, and it is yours): ${claim}\n`)
    if (selfHost) io.write('It listens on this machine only. Apple, Google and Stripe need an https address that reaches it.\n')
    io.write(`Secrets: ${secretsPath} (readable only by you).\n`)
    io.write(backendEnv ? `Your server's REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN: ${resolve(backendEnv)}\n`
      : `Your server needs REVTILE_URL and the ENTITLEMENT_TOKEN in ${secretsPath} (or run again with --backend-env <its .env>).\n`)
    io.write('This CLI is logged in to it: `revtile phone --link` pairs your phone.\n')
    return 0
  },
}
