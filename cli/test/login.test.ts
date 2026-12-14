import { afterAll, describe, expect, it } from 'bun:test'
import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { run } from '../src/main'
import { fakeAdmin, TOKEN } from './fake-admin'
import { makeIo, tempHome } from './helpers'

const api = fakeAdmin()
afterAll(() => api.stop())

describe('revtile login', () => {
  it('reads the token at a hidden prompt, checks it on /admin/status, saves it with mode 600 and never prints it', async () => {
    const home = tempHome()
    const io = makeIo({ home, typed: TOKEN })
    const code = await run(['login', api.url], io)
    expect(code).toBe(0)
    expect(io.prompts.length).toBe(1)
    const file = join(home, '.config', 'revtile', 'config.json')
    expect(statSync(file).mode & 0o777).toBe(0o600)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ url: api.url, adminToken: TOKEN })
    const seen = api.requests.filter((r) => r.path === '/admin/status').pop()
    expect(seen?.auth).toBe(`Bearer ${TOKEN}`)
    expect(io.out() + io.errs()).not.toContain(TOKEN)
    expect(io.out()).toMatch(/raptor/i)
    expect(io.out()).toContain('1.2.0')
  })

  it('reads a piped token from stdin and respects XDG_CONFIG_HOME', async () => {
    const home = tempHome()
    const xdg = join(home, 'xdg')
    const io = makeIo({ home, stdin: TOKEN + '\n', env: { XDG_CONFIG_HOME: xdg } })
    expect(await run(['login', api.url + '/'], io)).toBe(0)
    const file = join(xdg, 'revtile', 'config.json')
    expect(statSync(file).mode & 0o777).toBe(0o600)
    expect(JSON.parse(readFileSync(file, 'utf8')).url).toBe(api.url)
    expect(io.out() + io.errs()).not.toContain(TOKEN)
  })

  it('refuses a token on the command line, as an argument or a flag, and writes nothing', async () => {
    for (const argv of [['login', api.url, TOKEN], ['login', api.url, '--token', TOKEN], ['login', api.url, `--token=${TOKEN}`]]) {
      const home = tempHome()
      const io = makeIo({ home, stdin: TOKEN })
      expect(await run(argv, io)).not.toBe(0)
      expect(io.errs()).toMatch(/never on the command line/)
      expect(io.out() + io.errs()).not.toContain(TOKEN)
      expect(existsSync(join(home, '.config', 'revtile', 'config.json'))).toBe(false)
    }
  })

  it('a refused token is not saved', async () => {
    const home = tempHome()
    const io = makeIo({ home, stdin: 'wrong-token' })
    expect(await run(['login', api.url], io)).not.toBe(0)
    expect(io.errs()).toMatch(/refused/)
    expect(existsSync(join(home, '.config', 'revtile', 'config.json'))).toBe(false)
  })

  it('logout removes the file', async () => {
    const home = tempHome()
    expect(await run(['login', api.url], makeIo({ home, stdin: TOKEN }))).toBe(0)
    const io = makeIo({ home })
    expect(await run(['logout'], io)).toBe(0)
    expect(existsSync(join(home, '.config', 'revtile', 'config.json'))).toBe(false)
  })
})

describe('where the CLI finds its RevTile', () => {
  it('says how to log in when there is no config and no env', async () => {
    const io = makeIo({ home: tempHome() })
    expect(await run(['status'], io)).not.toBe(0)
    expect(io.errs()).toContain('revtile login <url>')
    expect(io.errs()).toContain('REVTILE_URL')
  })

  it('REVTILE_URL and REVTILE_ADMIN_TOKEN work with no file and override one', async () => {
    const home = tempHome()
    const dir = join(home, '.config', 'revtile')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'config.json'), JSON.stringify({ url: 'http://127.0.0.1:1', adminToken: 'stale' }), { mode: 0o600 })
    const io = makeIo({ home, env: { REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN } })
    expect(await run(['status', '--json'], io)).toBe(0)
    expect(JSON.parse(io.out()).paying).toBe(1234)
    expect(api.requests[api.requests.length - 1]?.auth).toBe(`Bearer ${TOKEN}`)

    const bare = makeIo({ home: tempHome(), env: { REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN } })
    expect(await run(['status', '--json'], bare)).toBe(0)
  })
})
