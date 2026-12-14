/** revtile quickstart: a prompt to paste into an agent. No server, no login needed. */
import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { quickstartPrompt, SETUP_CORE } from '../src/commands/quickstart'
import { run } from '../src/main'
import { makeIo, tempHome } from './helpers'

const go = async (argv: string[]) => {
  const io = makeIo({ home: tempHome() })
  const code = await run(['quickstart', ...argv], io)
  return { code, out: io.out(), err: io.errs() }
}

describe('revtile quickstart', () => {
  it('a bare prompt takes the defaults: no question about modes, everything done by the agent', () => {
    const p = quickstartPrompt(null)
    expect(p).not.toMatch(/which mode/i)
    expect(p).toMatch(/use the defaults/i)
    expect(p).toMatch(/ask me only for what only I can do/i)
    expect(p).toMatch(/"wd".*keep taking the defaults/)
  })

  it('says to paste the prompt into an agent, then prints the prompt', async () => {
    const { code, out } = await go([])
    expect(code).toBe(0)
    expect(out.split('\n')[0]).toMatch(/paste.*into your agent/i)
    expect(out).toContain('https://github.com/team-charli/revtile')
    expect(out).toContain('/plugin marketplace add team-charli/revtile')
    expect(out).toContain('skills/revtile/SKILL.md')
  })

  it('--mode names a choice the owner already made, in their words', async () => {
    expect((await go(['--mode', 'raptor'])).out).not.toMatch(/own machine|already have billing/)
    expect((await go(['--mode', 'triceratops'])).out).toMatch(/on my own machine/i)
    expect((await go(['--mode', 'brontosaurus'])).out).toMatch(/already have billing/i)
  })

  it('carries the secrets rule and says what done means: a purchase that unlocked the app, and the phone', async () => {
    const { out } = await go([])
    expect(out).toMatch(/never ask me to paste a secret/i)
    expect(out).toContain('revtile doctor')
    expect(out).toMatch(/test purchase/i)
    expect(out).toMatch(/phone/i)
  })

  it('the phone app hands the same words to the agent it opens', () => {
    const handoff = readFileSync(join(import.meta.dir, '..', '..', 'mobile', 'src', 'lib', 'handoff.ts'), 'utf8')
    for (const line of SETUP_CORE) expect(handoff).toContain(JSON.stringify(line))
  })

  it('refuses an unknown mode', async () => {
    const { code, err } = await go(['--mode', 'stegosaurus'])
    expect(code).toBe(1)
    expect(err).toMatch(/raptor, triceratops or brontosaurus/)
  })

  it('--json prints { mode, prompt } only', async () => {
    const { out } = await go(['--mode', 'triceratops', '--json'])
    const body = JSON.parse(out) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(['mode', 'prompt'])
    expect(body.mode).toBe('triceratops')
  })
})
