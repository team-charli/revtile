/** revtile up: the whole server side in one command, on a temporary Cloudflare account to claim,
 *  on the developer's own Cloudflare login, or on workerd on their own machine. Wrangler, npm and
 *  workerd are stood in for; the files are real. */
import { describe, expect, it } from 'bun:test'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { run } from '../src/main'
import { makeIo, plain, tempHome, type TestIo } from './helpers'

const URL_ = 'https://revtile.brave-otter.workers.dev'
const CLAIM = 'https://dash.cloudflare.com/claim-preview?claimToken=claim-abc'
const HEX64 = /^[0-9a-f]{64}$/

/** A stand-in for the Worker source the CLI copies from. */
function workerSource(): string {
  const dir = join(tempHome(), 'worker-src')
  mkdirSync(join(dir, 'src'), { recursive: true })
  mkdirSync(join(dir, 'node_modules', 'x'), { recursive: true })
  writeFileSync(join(dir, 'wrangler.jsonc'), '{ "name": "revtile" }\n')
  writeFileSync(join(dir, 'package.json'), '{ "name": "@revtile/worker" }\n')
  writeFileSync(join(dir, 'src', 'entry.ts'), 'export default {}\n')
  writeFileSync(join(dir, 'node_modules', 'x', 'index.js'), '')
  return dir
}

/** Reads a .env file into a map. */
function envFile(path: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const eq = line.indexOf('=')
    if (eq > 0) out[line.slice(0, eq)] = line.slice(eq + 1)
  }
  return out
}

interface Setup {
  io: TestIo
  home: string
  dir: string
  /** The secrets file as it was when wrangler deploy read it. */
  atDeploy: { path: string; mode: number; values: Record<string, string> } | null
}

function setup(o: { signedIn?: boolean; deployFails?: boolean; healthy?: boolean } = {}): Setup {
  const home = tempHome()
  const dir = join(home, 'revtile-worker')
  const s: Setup = { io: null as unknown as TestIo, home, dir, atDeploy: null }
  s.io = makeIo({
    home,
    env: { REVTILE_WORKER_SOURCE: workerSource() },
    fetch: async (input) => {
      if (String(input).endsWith('/health') && o.healthy !== false) return Response.json({ ok: true, name: 'revtile' })
      return new Response('no', { status: 503 })
    },
    exec: (cmd, args) => {
      if (cmd === 'wrangler' && args[0] === 'whoami') {
        return o.signedIn ? { code: 0, output: '👋 You are logged in with an OAuth Token, associated with the email dev@example.com.\n' }
          : { code: 0, output: 'You are not authenticated. Please run `wrangler login`.\n' }
      }
      if (cmd === 'wrangler' && args[0] === 'deploy') {
        const i = args.indexOf('--secrets-file')
        const path = args[i + 1] ?? ''
        s.atDeploy = { path, mode: statSync(path).mode & 0o777, values: envFile(path) }
        if (o.deployFails) return { code: 1, output: '✘ [ERROR] A request to the Cloudflare API failed.\n' }
        const claim = o.signedIn ? '' : `Temporary account ready:\n\tClaim within: 60 minutes\n\tClaim URL: ${CLAIM}\n`
        return { code: 0, output: `${claim}Uploaded revtile (1.2 sec)\nDeployed revtile triggers (0.9 sec)\n  ${URL_}\nCurrent Version ID: v1\n` }
      }
      return { code: 0, output: '' }
    },
  })
  return s
}

const savedLogin = (home: string) => JSON.parse(readFileSync(join(home, '.config', 'revtile', 'config.json'), 'utf8')) as { url: string; adminToken: string }

describe('revtile up, on Cloudflare', () => {
  it('with no Cloudflare login: deploys to a temporary account with both tokens, saves the login, prints the claim link and never a token', async () => {
    const s = setup()
    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)

    // The Worker was copied (without node_modules) and its packages installed there.
    expect(existsSync(join(s.dir, 'wrangler.jsonc'))).toBe(true)
    expect(existsSync(join(s.dir, 'node_modules', 'x'))).toBe(false)
    expect(s.io.runs.some((r) => r.cmd === 'npm' && r.args[0] === 'install' && r.cwd === s.dir)).toBe(true)

    // One deploy, on a temporary account, reading the secrets file kept beside it, readable only by its owner.
    const deploys = s.io.runs.filter((r) => r.cmd === 'wrangler' && r.args[0] === 'deploy')
    expect(deploys.length).toBe(1)
    expect(deploys[0]!.args).toContain('--temporary')
    expect(s.atDeploy!.path).toBe(join(s.dir, '.revtile.env'))
    expect(s.atDeploy!.mode).toBe(0o600)
    expect(s.atDeploy!.values.ENTITLEMENT_TOKEN).toMatch(HEX64)
    expect(s.atDeploy!.values.ADMIN_TOKEN).toMatch(HEX64)
    expect(s.atDeploy!.values.ENTITLEMENT_TOKEN).not.toBe(s.atDeploy!.values.ADMIN_TOKEN)
    expect(s.atDeploy!.values.REVTILE_MODE).toBeUndefined()
    expect(readFileSync(join(s.dir, '.gitignore'), 'utf8')).toContain('.revtile.env')

    // The CLI is logged in to it with the admin token, so `revtile phone --link` needs nothing typed.
    expect(savedLogin(s.home)).toEqual({ url: URL_, adminToken: s.atDeploy!.values.ADMIN_TOKEN! })

    const said = plain(s.io.out() + s.io.errs())
    expect(said).toContain(URL_)
    expect(said).toContain(CLAIM)
    expect(said).toMatch(/60 minutes/)
    expect(said).not.toContain(s.atDeploy!.values.ENTITLEMENT_TOKEN!)
    expect(said).not.toContain(s.atDeploy!.values.ADMIN_TOKEN!)
  })

  it('signed in to Cloudflare: deploys to that account, and a second run keeps the same tokens', async () => {
    const s = setup({ signedIn: true })
    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)
    const first = s.atDeploy!.values
    expect(s.io.runs.find((r) => r.args[0] === 'deploy')!.args).not.toContain('--temporary')
    expect(plain(s.io.out())).not.toContain('claim')

    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)
    expect(s.atDeploy!.values.ENTITLEMENT_TOKEN).toBe(first.ENTITLEMENT_TOKEN!)
    expect(s.atDeploy!.values.ADMIN_TOKEN).toBe(first.ADMIN_TOKEN!)
  })

  it('--backend-env gives the developer\'s server the URL and the entitlement token, readable only by its owner, keeping its other lines', async () => {
    const s = setup()
    const backendEnv = join(s.home, 'app', '.env')
    mkdirSync(join(s.home, 'app'))
    writeFileSync(backendEnv, 'DATABASE_URL=postgres://x\nREVTILE_URL=https://old.example\n')
    expect(await run(['up', '--dir', s.dir, '--backend-env', backendEnv], s.io)).toBe(0)
    const env = envFile(backendEnv)
    expect(env.DATABASE_URL).toBe('postgres://x')
    expect(env.REVTILE_URL).toBe(URL_)
    expect(env.REVTILE_ENTITLEMENT_TOKEN).toBe(s.atDeploy!.values.ENTITLEMENT_TOKEN!)
    expect(statSync(backendEnv).mode & 0o777).toBe(0o600)
    expect(plain(s.io.out() + s.io.errs())).not.toContain(s.atDeploy!.values.ENTITLEMENT_TOKEN!)
  })

  it('store keys go in as one-line secrets, read from their files by the CLI', async () => {
    const s = setup()
    const p8 = join(s.home, 'AuthKey_ABC.p8')
    writeFileSync(p8, '-----BEGIN PRIVATE KEY-----\nMIGTAgEA\nAAAA\n-----END PRIVATE KEY-----\n')
    const sa = join(s.home, 'sa.json')
    writeFileSync(sa, JSON.stringify({ client_email: 'x@y.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nAB\n-----END PRIVATE KEY-----\n' }, null, 2))
    expect(await run(['up', '--dir', s.dir, '--apple-key', p8, '--google-service-account', sa], s.io)).toBe(0)
    const v = s.atDeploy!.values
    expect(v.APPLE_PRIVATE_KEY).toBe('-----BEGIN PRIVATE KEY-----\\nMIGTAgEA\\nAAAA\\n-----END PRIVATE KEY-----')
    expect(JSON.parse(v.GOOGLE_SERVICE_ACCOUNT_JSON!)).toEqual(JSON.parse(readFileSync(sa, 'utf8')))
    expect(v.GOOGLE_SERVICE_ACCOUNT_JSON).not.toContain('\n')
    expect(plain(s.io.out() + s.io.errs())).not.toContain('MIGTAgEA')
  })

  it('after the claim hour, a signed-out rerun asks for a Cloudflare login instead of making a second temporary account', async () => {
    const s = setup()
    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)
    // Within the hour, wrangler still holds the temporary account: the rerun deploys there again.
    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)
    expect(s.io.runs.filter((r) => r.args[0] === 'deploy').length).toBe(2)
    // An hour later the account is claimed (or gone); wrangler is signed out.
    const later = makeIo({ home: s.home, now: Date.now() + 61 * 60_000, env: { REVTILE_WORKER_SOURCE: workerSource() }, exec: (cmd, args) => (args[0] === 'whoami' ? { code: 0, output: 'You are not authenticated.' } : { code: 0, output: '' }) })
    expect(await run(['up', '--dir', s.dir], later)).not.toBe(0)
    expect(later.runs.some((r) => r.args[0] === 'deploy')).toBe(false)
    expect(later.errs()).toMatch(/wrangler login --device --browser=false/)
  })

  it('a failed deploy exits non-zero, shows wrangler\'s words and saves no login', async () => {
    const s = setup({ deployFails: true })
    expect(await run(['up', '--dir', s.dir], s.io)).not.toBe(0)
    expect(s.io.errs()).toContain('A request to the Cloudflare API failed')
    expect(existsSync(join(s.home, '.config', 'revtile', 'config.json'))).toBe(false)
  })
})

describe('revtile up --self-host', () => {
  it('moving a self-hosted RevTile to Cloudflare drops the self-host mode from its secrets', async () => {
    const s = setup()
    expect(await run(['up', '--dir', s.dir, '--self-host'], s.io)).toBe(0)
    expect(await run(['up', '--dir', s.dir], s.io)).toBe(0)
    expect(s.atDeploy!.values.REVTILE_MODE).toBeUndefined()
  })

  it('starts workerd on this machine only, with the same secrets file, and logs the CLI in to it', async () => {
    const s = setup()
    expect(await run(['up', '--dir', s.dir, '--self-host', '--port', '8799'], s.io)).toBe(0)
    expect(s.io.runs.some((r) => r.cmd === 'wrangler')).toBe(false)
    const started = s.io.runs.find((r) => r.detached)!
    expect(started.cwd).toBe(s.dir)
    expect(started.args).toContain('serve')
    expect(started.args.join(' ')).toContain('http=127.0.0.1:8799')
    expect(started.args.join(' ')).toContain(`--env-file ${join(s.dir, '.revtile.env')}`)
    const values = envFile(join(s.dir, '.revtile.env'))
    expect(statSync(join(s.dir, '.revtile.env')).mode & 0o777).toBe(0o600)
    expect(values.REVTILE_MODE).toBe('triceratops')
    expect(savedLogin(s.home)).toEqual({ url: 'http://127.0.0.1:8799', adminToken: values.ADMIN_TOKEN! })
    expect(plain(s.io.out())).toContain('http://127.0.0.1:8799')
  })

  it('says so when the Worker never answers, and saves no login', async () => {
    const s = setup({ healthy: false })
    expect(await run(['up', '--dir', s.dir, '--self-host'], s.io)).not.toBe(0)
    expect(s.io.errs()).toMatch(/did not answer/i)
    expect(existsSync(join(s.home, '.config', 'revtile', 'config.json'))).toBe(false)
  })
})
