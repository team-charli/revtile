/** revtile up: the whole server side in one command, from the Worker this CLI carries. It writes the
 *  released Worker into the developer's folder (keeping their settings, secrets and data), keeps
 *  its secrets in one file there, and then either deploys it to Cloudflare (on a temporary account
 *  the developer claims, when wrangler has no login) or runs it on this machine under workerd. It
 *  then checks that the instance answering is the one it just put up, and logs this CLI in. No
 *  token is ever printed: the agent that runs this never sees one.
 *  revtile down: stops the self-hosted RevTile `up --self-host` started. */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { bool, str } from '../args'
import type { Command } from '../command'
import { saveConfig } from '../config'
import { fg } from '../format'
import { CliError, type Io } from '../io'
import { ensurePackages, installRelease, oneLine, readEnv, SECRETS_FILE, writeEnv } from '../install/files'
import { forgetProcess, isOurs, LOG_FILE, logOffset, logSince, readProcess, serveArgs, stopOurs, workerdBinary, writeProcess } from '../install/selfhost'
import { WORKER_RELEASE } from '../worker-release'

/** What the last deploy from this folder was: { url, temporary, firstTemporaryAt }. No secrets. */
const DEPLOY_FILE = '.revtile-deploy.json'
/** A temporary account's claim window, less a margin: within it wrangler still holds its credentials. */
const TEMPORARY_WINDOW_MS = 55 * 60_000
/** Seconds to wait for the new instance to answer. */
const READY_TRIES = 45
const DEFAULT_PORT = 8787

interface DeployRecord { url: string; temporary: boolean; firstTemporaryAt: number | null }

function readDeploy(dir: string): DeployRecord | null {
  const path = join(dir, DEPLOY_FILE)
  if (!existsSync(path)) return null
  try {
    const o = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    return { url: String(o.url ?? ''), temporary: o.temporary === true, firstTemporaryAt: typeof o.firstTemporaryAt === 'number' ? o.firstTemporaryAt : null }
  } catch { return null }
}

const token = (): string => randomBytes(32).toString('hex')

/** [4, 173, 1] from wrangler's banner or a version string. */
function versionOf(output: string): number[] | null {
  const m = output.match(/(\d+)\.(\d+)\.(\d+)/)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}
const atLeast = (have: number[], want: number[]): boolean => {
  for (let i = 0; i < 3; i++) if ((have[i] ?? 0) !== (want[i] ?? 0)) return (have[i] ?? 0) > (want[i] ?? 0)
  return true
}

/** The global wrangler when it is this release's version or newer, else the pinned one, installed
 *  beside the Worker (its login is the same: wrangler keeps it in your user's config). */
async function wranglerFor(io: Io, dir: string): Promise<string> {
  const global = await io.exec('wrangler', ['--version'], { cwd: dir })
  const have = global.code === 0 ? versionOf(global.output) : null
  const want = versionOf(WORKER_RELEASE.wrangler) ?? [0, 0, 0]
  if (have && atLeast(have, want)) return 'wrangler'
  await ensurePackages(io, dir, { wrangler: WORKER_RELEASE.wrangler })
  return join(dir, 'node_modules', '.bin', 'wrangler')
}

type Ready = { ok: true } | { ok: false; why: 'stale' | 'silent' | 'exited' }

/** Waits until `url` answers /admin/status with this admin token and this instance. */
async function waitForInstance(io: Io, url: string, adminToken: string, instance: string, pid: number | null): Promise<Ready> {
  const signal = new AbortController().signal
  let answered = false
  for (let i = 0; i < READY_TRIES; i++) {
    if (pid !== null && !io.processAlive(pid)) return { ok: false, why: 'exited' }
    try {
      const res = await io.fetch(`${url}/admin/status`, { headers: { Authorization: `Bearer ${adminToken}` } })
      if (res.ok) {
        answered = true
        const body = (await res.json()) as { instance?: unknown }
        if (body.instance === instance) return { ok: true }
      }
    } catch { /* not up yet */ }
    await io.sleep(1000, signal)
  }
  return { ok: false, why: answered ? 'stale' : 'silent' }
}

export const up: Command = {
  name: 'up',
  summary: 'put your RevTile up (or update it): on Cloudflare, or on this machine',
  usage: 'revtile up [--dir <folder>] [--self-host [--port <n>]] [--backend-env <file>] [--apple-key <.p8>] [--google-service-account <.json>]',
  details: [
    'Installs the RevTile Worker this CLI carries into --dir (default ~/revtile-worker), or updates',
    'it there, keeping your settings (name, vars, routes in wrangler.jsonc), your secrets and your data.',
    'Its secrets live in <dir>/.revtile.env, readable only by you and ignored by git: two random tokens',
    '(ENTITLEMENT_TOKEN for your server, ADMIN_TOKEN for this CLI and your phone) and the store keys',
    'you name. A later run keeps the tokens.',
    '',
    'On Cloudflare (the default): `wrangler deploy --secrets-file`. With no Cloudflare login, wrangler',
    'deploys to a temporary account and prints a claim link: open it within 60 minutes to sign up or',
    'sign in, and the account, the Worker and its database are yours.',
    '--self-host: runs the same Worker on this machine under workerd, on 127.0.0.1 only (--port,',
    '  default 8787), its data in <dir>/.revtile-state. Run it again to restart it with changed',
    '  settings; `revtile down` stops it. It stops when the machine restarts: run `revtile up',
    '  --self-host` again then, or run it as a service (docs/triceratops.md).',
    '',
    'Then it checks the RevTile answering is the one it just put up, logs this CLI in (so',
    '`revtile phone --link` works) and, with --backend-env, writes REVTILE_URL and',
    'REVTILE_ENTITLEMENT_TOKEN into your server\'s .env file. No token is ever printed.',
    '--apple-key        the App Store Server API key (.p8) → APPLE_PRIVATE_KEY',
    '--google-service-account  the Play service account (.json) → GOOGLE_SERVICE_ACCOUNT_JSON',
  ].join('\n'),
  flags: { strings: ['dir', 'port', 'backend-env', 'apple-key', 'google-service-account'], booleans: ['self-host'] },
  async run({ io, args, style }) {
    const dir = resolve(str(args, 'dir') ?? join(io.homedir, 'revtile-worker'))
    const selfHost = bool(args, 'self-host')
    const port = Number(str(args, 'port') ?? DEFAULT_PORT)
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new CliError('--port takes a port number.')

    // The released Worker, and its secrets.
    const installed = installRelease(dir, WORKER_RELEASE)
    if (installed.from === null) io.write(`Installed the RevTile ${WORKER_RELEASE.version} Worker in ${dir}.\n`)
    else if (installed.from !== WORKER_RELEASE.version) io.write(`Updated the RevTile Worker in ${dir}: ${installed.from} → ${WORKER_RELEASE.version}.\n`)
    if (installed.fromSource) io.write('It now runs the released Worker (revtile-worker.js); the old src/ folder is no longer used and can be deleted.\n')
    const secretsPath = join(dir, SECRETS_FILE)
    const have = readEnv(secretsPath)
    const instance = randomBytes(12).toString('hex')
    const secrets: Record<string, string> = {
      ENTITLEMENT_TOKEN: have.get('ENTITLEMENT_TOKEN') || token(),
      ADMIN_TOKEN: have.get('ADMIN_TOKEN') || token(),
      // Encrypts the store keys the owner adds from RevTile's own page (`revtile key-link`).
      REVTILE_KEY_SECRET: have.get('REVTILE_KEY_SECRET') || token(),
      REVTILE_INSTANCE: instance,
    }
    const appleKey = str(args, 'apple-key')
    if (appleKey) secrets.APPLE_PRIVATE_KEY = oneLine(resolve(appleKey), 'pem')
    const google = str(args, 'google-service-account')
    if (google) secrets.GOOGLE_SERVICE_ACCOUNT_JSON = oneLine(resolve(google), 'json')
    // A self-hosted RevTile says so in its status ("Triceratops Mode"); on Cloudflare the key is absent.
    if (selfHost) secrets.REVTILE_MODE = 'triceratops'
    writeEnv(secretsPath, secrets, selfHost ? [] : ['REVTILE_MODE'])
    const adminToken = secrets.ADMIN_TOKEN!

    let url: string
    let claim: string | null = null
    let restarted = false
    if (selfHost) {
      url = `http://127.0.0.1:${port}`
      await ensurePackages(io, dir, { workerd: WORKER_RELEASE.workerd })
      const busy = (): CliError => new CliError(`Port ${port} is in use by another program (not this RevTile). Stop that program, or run \`revtile up --self-host --port <another port>\`.`)
      // A move to another port checks that port before stopping the running RevTile, so a refusal
      // leaves it running.
      const running = readProcess(dir)
      const ours = running !== null && (await isOurs(io, dir, running.pid))
      if (!(ours && running.port === port) && !(await io.portFree(port))) throw busy()
      restarted = (await stopOurs(io, dir)) === 'stopped'
      if (!(await io.portFree(port))) throw busy()
      const offset = logOffset(dir)
      const pid = io.spawnDetached(workerdBinary(dir), serveArgs(dir, port, secretsPath), { cwd: dir, log: join(dir, LOG_FILE) })
      writeProcess(dir, { pid, port, instance, startedAt: new Date(io.now()).toISOString() })
      const ready = await waitForInstance(io, url, adminToken, instance, pid)
      if (!ready.ok) {
        if (await isOurs(io, dir, pid)) io.kill(pid, 'SIGTERM')
        forgetProcess(dir)
        const log = logSince(dir, offset)
        const what = ready.why === 'exited' ? 'workerd stopped as it started' : `RevTile did not answer at ${url} within ${READY_TRIES} seconds`
        throw new CliError(`${what}. Its log (${join(dir, LOG_FILE)}):\n${log || '(empty)'}`)
      }
    } else {
      const wrangler = await wranglerFor(io, dir)
      const who = await io.exec(wrangler, ['whoami'], { cwd: dir })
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
      const deploy = await io.exec(wrangler, ['deploy', ...(signedOut ? ['--temporary'] : []), '--secrets-file', secretsPath], { cwd: dir })
      if (deploy.code !== 0) throw new CliError(`wrangler deploy failed:\n${deploy.output.trim()}`)
      const found = deploy.output.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/)
      if (!found) throw new CliError(`wrangler deployed, but its output named no workers.dev address:\n${deploy.output.trim()}`)
      url = found[0]
      claim = deploy.output.match(/https:\/\/dash\.cloudflare\.com\/claim-preview\?\S+/)?.[0] ?? null
      const firstTemporaryAt = signedOut ? (last?.temporary && last.firstTemporaryAt !== null ? last.firstTemporaryAt : io.now()) : null
      writeFileSync(join(dir, DEPLOY_FILE), JSON.stringify({ url, temporary: signedOut, firstTemporaryAt } satisfies DeployRecord, null, 2) + '\n')
      const ready = await waitForInstance(io, url, adminToken, instance, null)
      if (!ready.ok) {
        throw new CliError(ready.why === 'stale'
          ? `The deploy finished, but ${url} still answers with an earlier version after ${READY_TRIES} seconds. Run \`revtile up\` again in a minute.`
          : `The deploy finished, but ${url} did not answer within ${READY_TRIES} seconds. Run \`revtile doctor\` in a minute.`)
      }
    }

    saveConfig(io, { url, token: adminToken })
    const backendEnv = str(args, 'backend-env')
    if (backendEnv) writeEnv(resolve(backendEnv), { REVTILE_URL: url, REVTILE_ENTITLEMENT_TOKEN: secrets.ENTITLEMENT_TOKEN! })

    io.write(`${fg(style, 'green', restarted ? 'RevTile restarted' : 'RevTile is up')} at ${url} (RevTile ${WORKER_RELEASE.version}).\n`)
    if (claim) io.write(`Claim it (open within 60 minutes, sign up or sign in, and it is yours): ${claim}\n`)
    if (selfHost) {
      io.write('It listens on this machine only, and stops when this machine restarts: run `revtile up --self-host` again then (your data stays). Apple, Google and Stripe need an https address that reaches it.\n')
    }
    io.write(`Secrets: ${secretsPath} (readable only by you).\n`)
    io.write(backendEnv ? `Your server's REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN: ${resolve(backendEnv)}\n`
      : `Your server needs REVTILE_URL and the ENTITLEMENT_TOKEN in ${secretsPath} (or run again with --backend-env <its .env>).\n`)
    io.write('This CLI is logged in to it. Next: `revtile doctor` says what is working.\n')
    return 0
  },
}

export const down: Command = {
  name: 'down',
  summary: 'stop the RevTile `revtile up --self-host` started on this machine',
  usage: 'revtile down [--dir <folder>]',
  details: 'Stops the workerd process this folder\'s RevTile runs as, and only that one. Its data and secrets stay; `revtile up --self-host` starts it again.',
  flags: { strings: ['dir'] },
  async run({ io, args }) {
    const dir = resolve(str(args, 'dir') ?? join(io.homedir, 'revtile-worker'))
    const record = readProcess(dir)
    const result = await stopOurs(io, dir)
    io.write(result === 'stopped' ? `Stopped the RevTile on 127.0.0.1:${record?.port ?? '?'}. Its data stays in ${dir}.\n` : `RevTile is not running from ${dir}.\n`)
    return 0
  },
}
