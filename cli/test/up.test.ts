/** revtile up and revtile down: the whole server side from the Worker this CLI carries, on a
 *  temporary Cloudflare account to claim, on the developer's own Cloudflare login, or under workerd
 *  on their own machine. npm, wrangler, workerd and the network are stood in for; the files, the
 *  merge of the owner's settings and the process bookkeeping are real. */
import { describe, expect, it } from 'bun:test'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseJsonc } from '../src/jsonc'
import { run } from '../src/main'
import { WORKER_RELEASE } from '../src/worker-release'
import { makeIo, plain, tempHome, type TestIo, type TestIoOptions } from './helpers'

const URL_ = 'https://revtile.brave-otter.workers.dev'
const CLAIM = 'https://dash.cloudflare.com/claim-preview?claimToken=claim-abc'
const HEX64 = /^[0-9a-f]{64}$/

function envFile(path: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const eq = line.indexOf('=')
    if (eq > 0) out[line.slice(0, eq)] = line.slice(eq + 1)
  }
  return out
}

interface World {
  io: TestIo
  home: string
  dir: string
  /** The secrets file as wrangler deploy read it. */
  atDeploy: Record<string, string> | null
  /** The instance each started workerd process was given. */
  instances: Map<number, string>
}

interface WorldOptions extends Pick<TestIoOptions, 'busyPorts' | 'stubborn' | 'now'> {
  signedIn?: boolean
  deployFails?: boolean
  /** Cloudflare keeps answering with the instance before this deploy. */
  staleEdge?: boolean
  /** The workerd process exits as soon as it starts. */
  crashes?: boolean
  globalWrangler?: string | null
  home?: string
}

function world(o: WorldOptions = {}): World {
  const home = o.home ?? tempHome()
  const dir = join(home, 'revtile-worker')
  const w: World = { io: null as unknown as TestIo, home, dir, atDeploy: null, instances: new Map() }
  let edgeInstance: string | null = null
  w.io = makeIo({
    home,
    now: o.now,
    busyPorts: o.busyPorts,
    stubborn: o.stubborn,
    onSpawn: (pid, _cmd, args) => {
      if (o.crashes) {
        writeFileSync(join(dir, '.revtile-workerd.log'), 'workerd/server/server.c++:4321: error: Address already in use\n', { flag: 'a' })
        return false
      }
      const envPath = args[args.indexOf('--env-file') + 1] ?? ''
      w.instances.set(pid, envFile(envPath).REVTILE_INSTANCE ?? '')
      return true
    },
    fetch: async (input, init) => {
      const url = String(input)
      const auth = new Headers(init?.headers).get('Authorization')
      if (!url.endsWith('/admin/status')) return new Response('no', { status: 404 })
      let instance: string | null = null
      let admin: string | null = null
      const local = url.match(/^http:\/\/127\.0\.0\.1:(\d+)\//)
      if (local) {
        const pid = [...w.io.processes.entries()].find(([, c]) => c.includes(`127.0.0.1:${local[1]}`))?.[0]
        if (pid === undefined) throw new TypeError('fetch failed: connection refused')
        instance = w.instances.get(pid) ?? null
        admin = envFile(join(dir, '.revtile.env')).ADMIN_TOKEN ?? null
      } else {
        if (!w.atDeploy) throw new TypeError('fetch failed')
        instance = o.staleEdge ? edgeInstance : w.atDeploy.REVTILE_INSTANCE ?? null
        admin = w.atDeploy.ADMIN_TOKEN ?? null
      }
      if (auth !== `Bearer ${admin}`) return Response.json({ error: 'unauthorized' }, { status: 401 })
      return Response.json({ version: '1.3.0', mode: local ? 'triceratops' : 'raptor', instance })
    },
    exec: (cmd, args, cwd) => {
      if (cmd === 'wrangler' && args[0] === '--version') {
        return o.globalWrangler === null ? { code: 127, output: 'not found' } : { code: 0, output: ` ⛅️ wrangler ${o.globalWrangler ?? WORKER_RELEASE.wrangler}\n` }
      }
      if (cmd === 'npm' && args[0] === 'install') {
        const pkg = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')) as { dependencies: Record<string, string> }
        for (const [name, version] of Object.entries(pkg.dependencies)) {
          mkdirSync(join(cwd, 'node_modules', name, 'bin'), { recursive: true })
          writeFileSync(join(cwd, 'node_modules', name, 'package.json'), JSON.stringify({ name, version }))
        }
        return { code: 0, output: '' }
      }
      const wrangler = cmd === 'wrangler' || cmd.endsWith(join('node_modules', '.bin', 'wrangler'))
      if (wrangler && args[0] === 'whoami') {
        return o.signedIn ? { code: 0, output: '👋 You are logged in with an OAuth Token.\n' } : { code: 0, output: 'You are not authenticated. Please run `wrangler login`.\n' }
      }
      if (wrangler && args[0] === 'deploy') {
        const path = args[args.indexOf('--secrets-file') + 1] ?? ''
        edgeInstance = w.atDeploy?.REVTILE_INSTANCE ?? 'before'
        w.atDeploy = envFile(path)
        if (o.deployFails) return { code: 1, output: '✘ [ERROR] A request to the Cloudflare API failed.\n' }
        const claim = o.signedIn ? '' : `Temporary account ready:\n\tClaim within: 60 minutes\n\tClaim URL: ${CLAIM}\n`
        return { code: 0, output: `${claim}Uploaded revtile (1.2 sec)\nDeployed revtile triggers (0.9 sec)\n  ${URL_}\nCurrent Version ID: v1\n` }
      }
      return { code: 0, output: '' }
    },
  })
  return w
}

const savedLogin = (home: string) => JSON.parse(readFileSync(join(home, '.config', 'revtile', 'config.json'), 'utf8')) as { url: string; adminToken: string }
const said = (w: World) => plain(w.io.out() + w.io.errs())
const config = (dir: string) => parseJsonc(readFileSync(join(dir, 'wrangler.jsonc'), 'utf8')) as Record<string, any>

describe('revtile up, on Cloudflare', () => {
  it('with no Cloudflare login: installs the Worker this CLI carries, deploys it to a temporary account, checks the new instance answers, and never prints a token', async () => {
    const w = world()
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)

    // The released Worker, not a source checkout: its bundle, and a config that runs it as it is.
    expect(readFileSync(join(w.dir, 'revtile-worker.js'), 'utf8')).toBe(WORKER_RELEASE.bundle)
    expect(config(w.dir)).toMatchObject({ main: 'revtile-worker.js', no_bundle: true, name: 'revtile' })
    expect(JSON.parse(readFileSync(join(w.dir, '.revtile-release.json'), 'utf8'))).toMatchObject({ version: WORKER_RELEASE.version, sourceHash: WORKER_RELEASE.sourceHash })

    const deploys = w.io.runs.filter((r) => r.args[0] === 'deploy')
    expect(deploys.length).toBe(1)
    expect(deploys[0]!.args).toContain('--temporary')
    expect(deploys[0]!.args).toContain(join(w.dir, '.revtile.env'))
    expect(statSync(join(w.dir, '.revtile.env')).mode & 0o777).toBe(0o600)
    expect(w.atDeploy!.ENTITLEMENT_TOKEN).toMatch(HEX64)
    expect(w.atDeploy!.ADMIN_TOKEN).toMatch(HEX64)
    expect(w.atDeploy!.REVTILE_INSTANCE).toMatch(/^[0-9a-f]{16,}$/)
    expect(w.atDeploy!.REVTILE_KEY_SECRET).toMatch(HEX64)
    expect(w.atDeploy!.REVTILE_MODE).toBeUndefined()
    expect(readFileSync(join(w.dir, '.gitignore'), 'utf8')).toContain('.revtile.env')

    expect(savedLogin(w.home)).toEqual({ url: URL_, adminToken: w.atDeploy!.ADMIN_TOKEN! })
    expect(said(w)).toContain(URL_)
    expect(said(w)).toContain(CLAIM)
    expect(said(w)).toMatch(/60 minutes/)
    expect(said(w)).not.toContain(w.atDeploy!.ENTITLEMENT_TOKEN!)
    expect(said(w)).not.toContain(w.atDeploy!.ADMIN_TOKEN!)
  })

  it('uses the global wrangler when it is new enough, else installs the pinned one beside the Worker', async () => {
    const fresh = world({ signedIn: true })
    expect(await run(['up', '--dir', fresh.dir], fresh.io)).toBe(0)
    expect(fresh.io.runs.find((r) => r.args[0] === 'deploy')!.cmd).toBe('wrangler')

    const old = world({ signedIn: true, globalWrangler: '4.50.0' })
    expect(await run(['up', '--dir', old.dir], old.io)).toBe(0)
    expect(old.io.runs.find((r) => r.args[0] === 'deploy')!.cmd).toBe(join(old.dir, 'node_modules', '.bin', 'wrangler'))
    expect(JSON.parse(readFileSync(join(old.dir, 'package.json'), 'utf8')).dependencies.wrangler).toBe(WORKER_RELEASE.wrangler)

    const none = world({ signedIn: true, globalWrangler: null })
    expect(await run(['up', '--dir', none.dir], none.io)).toBe(0)
    expect(none.io.runs.find((r) => r.args[0] === 'deploy')!.cmd).toBe(join(none.dir, 'node_modules', '.bin', 'wrangler'))
  })

  it('a second run keeps the tokens and checks for the new instance', async () => {
    const w = world({ signedIn: true })
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)
    const first = w.atDeploy!
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)
    expect(w.atDeploy!.ENTITLEMENT_TOKEN).toBe(first.ENTITLEMENT_TOKEN!)
    expect(w.atDeploy!.ADMIN_TOKEN).toBe(first.ADMIN_TOKEN!)
    expect(w.atDeploy!.REVTILE_KEY_SECRET).toBe(first.REVTILE_KEY_SECRET!)
    expect(w.atDeploy!.REVTILE_INSTANCE).not.toBe(first.REVTILE_INSTANCE!)
  })

  it('says so when the deploy succeeded but the old version keeps answering', async () => {
    const w = world({ signedIn: true, staleEdge: true })
    expect(await run(['up', '--dir', w.dir], w.io)).not.toBe(0)
    expect(w.io.errs()).toMatch(/still answers with an earlier version/i)
  })

  it('updating an existing RevTile keeps the owner\'s settings, secrets and database, and says what changed', async () => {
    const w = world({ signedIn: true })
    mkdirSync(join(w.dir, 'src'), { recursive: true })
    writeFileSync(join(w.dir, 'src', 'entry.ts'), 'export default {}\n')
    writeFileSync(join(w.dir, 'wrangler.jsonc'), `{
  // an earlier RevTile, copied from source
  "name": "my-revtile",
  "main": "src/entry.ts",
  "compatibility_date": "2025-01-01",
  "d1_databases": [{ "binding": "DB", "database_name": "revtile", "database_id": "db-123", "migrations_dir": "migrations" }],
  "routes": [{ "pattern": "subs.example.com", "custom_domain": true }],
  "triggers": { "crons": ["17 */6 * * *"] },
  "vars": { "APPLE_BUNDLE_ID": "com.example.app", "POSTHOG_HOST": "https://eu.i.posthog.com", },
}
`)
    writeFileSync(join(w.dir, '.revtile.env'), 'ENTITLEMENT_TOKEN=keep-ent\nADMIN_TOKEN=keep-admin\nSTRIPE_SECRET_KEY=rk_live_x\n', { mode: 0o600 })
    writeFileSync(join(w.dir, '.revtile-release.json'), JSON.stringify({ version: '1.2.1', sourceHash: 'old' }))
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)

    const c = config(w.dir)
    expect(c.name).toBe('my-revtile')
    expect(c.main).toBe('revtile-worker.js')
    expect(c.d1_databases).toEqual([{ binding: 'DB', database_name: 'revtile', database_id: 'db-123' }])
    expect(c.routes).toEqual([{ pattern: 'subs.example.com', custom_domain: true }])
    expect(c.vars).toMatchObject({ APPLE_BUNDLE_ID: 'com.example.app', POSTHOG_HOST: 'https://eu.i.posthog.com', REVTILE_URL: '' })
    expect(c.triggers).toBeUndefined()
    expect(c.compatibility_date).toBe((parseJsonc(WORKER_RELEASE.config) as Record<string, unknown>).compatibility_date)
    expect(w.atDeploy).toMatchObject({ ENTITLEMENT_TOKEN: 'keep-ent', ADMIN_TOKEN: 'keep-admin', STRIPE_SECRET_KEY: 'rk_live_x' })
    expect(existsSync(join(w.dir, 'src', 'entry.ts'))).toBe(true)
    expect(said(w)).toContain(`1.2.1 → ${WORKER_RELEASE.version}`)
  })

  it('--backend-env gives the developer\'s server the URL and the entitlement token, readable only by its owner, keeping its other lines', async () => {
    const w = world()
    const backendEnv = join(w.home, 'app', '.env')
    mkdirSync(join(w.home, 'app'))
    writeFileSync(backendEnv, 'DATABASE_URL=postgres://x\nREVTILE_URL=https://old.example\n')
    expect(await run(['up', '--dir', w.dir, '--backend-env', backendEnv], w.io)).toBe(0)
    const env = envFile(backendEnv)
    expect(env).toMatchObject({ DATABASE_URL: 'postgres://x', REVTILE_URL: URL_, REVTILE_ENTITLEMENT_TOKEN: w.atDeploy!.ENTITLEMENT_TOKEN! })
    expect(statSync(backendEnv).mode & 0o777).toBe(0o600)
    expect(said(w)).not.toContain(w.atDeploy!.ENTITLEMENT_TOKEN!)
  })

  it('store keys go in as one-line secrets, read from their files by the CLI', async () => {
    const w = world()
    const p8 = join(w.home, 'AuthKey_ABC.p8')
    writeFileSync(p8, '-----BEGIN PRIVATE KEY-----\nMIGTAgEA\nAAAA\n-----END PRIVATE KEY-----\n')
    const sa = join(w.home, 'sa.json')
    writeFileSync(sa, JSON.stringify({ client_email: 'x@y.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nAB\n-----END PRIVATE KEY-----\n' }, null, 2))
    expect(await run(['up', '--dir', w.dir, '--apple-key', p8, '--google-service-account', sa], w.io)).toBe(0)
    expect(w.atDeploy!.APPLE_PRIVATE_KEY).toBe('-----BEGIN PRIVATE KEY-----\\nMIGTAgEA\\nAAAA\\n-----END PRIVATE KEY-----')
    expect(JSON.parse(w.atDeploy!.GOOGLE_SERVICE_ACCOUNT_JSON!)).toEqual(JSON.parse(readFileSync(sa, 'utf8')))
    expect(said(w)).not.toContain('MIGTAgEA')
  })

  it('after the claim hour, a signed-out rerun asks for a Cloudflare login instead of making a second temporary account', async () => {
    const w = world()
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)
    expect(await run(['up', '--dir', w.dir], w.io)).toBe(0)
    expect(w.io.runs.filter((r) => r.args[0] === 'deploy').length).toBe(2)
    const later = world({ home: w.home, now: Date.now() + 61 * 60_000 })
    expect(await run(['up', '--dir', w.dir], later.io)).not.toBe(0)
    expect(later.io.runs.some((r) => r.args[0] === 'deploy')).toBe(false)
    expect(later.io.errs()).toMatch(/wrangler login --device --browser=false/)
  })

  it('a failed deploy exits non-zero, shows wrangler\'s words and saves no login', async () => {
    const w = world({ deployFails: true })
    expect(await run(['up', '--dir', w.dir], w.io)).not.toBe(0)
    expect(w.io.errs()).toContain('A request to the Cloudflare API failed')
    expect(existsSync(join(w.home, '.config', 'revtile', 'config.json'))).toBe(false)
  })
})

describe('revtile up --self-host', () => {
  const workerd = (dir: string) => join(dir, 'node_modules', 'workerd', 'bin', 'workerd')
  const pidfile = (dir: string) => JSON.parse(readFileSync(join(dir, '.revtile-workerd.json'), 'utf8')) as { pid: number; port: number; instance: string }

  it('installs the pinned workerd and starts the Worker on this machine only, with absolute paths it can recognise later', async () => {
    const w = world()
    expect(await run(['up', '--dir', w.dir, '--self-host', '--port', '8799'], w.io)).toBe(0)
    expect(w.io.runs.some((r) => r.args[0] === 'deploy')).toBe(false)
    expect(JSON.parse(readFileSync(join(w.dir, 'package.json'), 'utf8')).dependencies).toEqual({ workerd: WORKER_RELEASE.workerd })
    const started = w.io.runs.find((r) => r.detached)!
    expect(started.cmd).toBe(workerd(w.dir))
    expect(started.args.join(' ')).toContain('http=127.0.0.1:8799')
    expect(started.args.join(' ')).toContain(`--env-file ${join(w.dir, '.revtile.env')}`)
    expect(started.args.join(' ')).toContain(`--data-dir ${join(w.dir, '.revtile-state')}`)
    const values = envFile(join(w.dir, '.revtile.env'))
    expect(values.REVTILE_MODE).toBe('triceratops')
    expect(pidfile(w.dir)).toMatchObject({ port: 8799, instance: values.REVTILE_INSTANCE })
    expect(savedLogin(w.home)).toEqual({ url: 'http://127.0.0.1:8799', adminToken: values.ADMIN_TOKEN! })
    expect(said(w)).toMatch(/stops when this machine restarts/i)
  })

  it('a rerun stops the RevTile it started, then starts it again with the new settings', async () => {
    const w = world()
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    const firstPid = pidfile(w.dir).pid
    const c = config(w.dir)
    c.vars.RENEWAL_LAG_HOURS = '12'
    writeFileSync(join(w.dir, 'wrangler.jsonc'), JSON.stringify(c))
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    expect(w.io.signals).toContainEqual({ pid: firstPid, signal: 'SIGTERM' })
    expect(w.io.processAlive(firstPid)).toBe(false)
    const now = pidfile(w.dir)
    expect(now.pid).not.toBe(firstPid)
    expect(w.instances.get(now.pid)).toBe(now.instance)
    expect(config(w.dir).vars.RENEWAL_LAG_HOURS).toBe('12')
    expect(said(w)).toMatch(/restarted/i)
  })

  it('a process that ignores SIGTERM is stopped with SIGKILL', async () => {
    const w = world({ stubborn: true })
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    const firstPid = pidfile(w.dir).pid
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    expect(w.io.signals.filter((s) => s.pid === firstPid).map((s) => s.signal)).toEqual(['SIGTERM', 'SIGKILL'])
  })

  it('never signals a process it did not start, even under a recorded process id', async () => {
    const w = world()
    mkdirSync(w.dir, { recursive: true })
    w.io.processes.set(777, '/usr/bin/some-other-program --port 9000')
    writeFileSync(join(w.dir, '.revtile-workerd.json'), JSON.stringify({ pid: 777, port: 8787, instance: 'old' }))
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    expect(w.io.signals.some((s) => s.pid === 777)).toBe(false)
    expect(w.io.processAlive(777)).toBe(true)
  })

  it('refuses a port another program holds, and starts nothing', async () => {
    const w = world({ busyPorts: [8787] })
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).not.toBe(0)
    expect(w.io.errs()).toMatch(/8787 is in use by another program[\s\S]*--port/)
    expect(w.io.runs.some((r) => r.detached)).toBe(false)
  })

  it('a refused new port leaves the running RevTile running', async () => {
    const w = world({ busyPorts: [9100] })
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    const pid = pidfile(w.dir).pid
    expect(await run(['up', '--dir', w.dir, '--self-host', '--port', '9100'], w.io)).not.toBe(0)
    expect(w.io.processAlive(pid)).toBe(true)
    expect(w.io.signals.some((s) => s.pid === pid)).toBe(false)
    expect(pidfile(w.dir).pid).toBe(pid)
  })

  it('reports a start that fails, with workerd\'s own words, and saves no login', async () => {
    const w = world({ crashes: true })
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).not.toBe(0)
    expect(w.io.errs()).toMatch(/workerd stopped as it started/i)
    expect(w.io.errs()).toContain('Address already in use')
    expect(existsSync(join(w.home, '.config', 'revtile', 'config.json'))).toBe(false)
    expect(existsSync(join(w.dir, '.revtile-workerd.json'))).toBe(false)
  })

  it('revtile down stops it and keeps its data; with nothing running it says so', async () => {
    const w = world()
    expect(await run(['up', '--dir', w.dir, '--self-host'], w.io)).toBe(0)
    const pid = pidfile(w.dir).pid
    expect(await run(['down', '--dir', w.dir], w.io)).toBe(0)
    expect(w.io.processAlive(pid)).toBe(false)
    expect(existsSync(join(w.dir, '.revtile-workerd.json'))).toBe(false)
    expect(existsSync(join(w.dir, '.revtile.env'))).toBe(true)
    expect(await run(['down', '--dir', w.dir], w.io)).toBe(0)
    expect(plain(w.io.out())).toMatch(/not running/i)
  })
})
