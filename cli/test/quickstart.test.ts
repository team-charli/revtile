/** revtile quickstart: a prompt to paste into an agent. No server, no login needed. */
import { describe, expect, it } from 'bun:test'
import { quickstartPrompt } from '../src/commands/quickstart'
import { run } from '../src/main'
import { makeIo, tempHome } from './helpers'

const go = async (argv: string[]) => {
  const io = makeIo({ home: tempHome() })
  const code = await run(['quickstart', ...argv], io)
  return { code, out: io.out(), err: io.errs() }
}

describe('revtile quickstart', () => {
  it('tells the agent that wd (whatever dude) takes the recommended default, in every mode', () => {
    for (const mode of [null, 'raptor', 'triceratops', 'brontosaurus'] as const) {
      expect(quickstartPrompt(mode)).toMatch(/"wd" \(whatever dude\), choose whatever leaves me the absolute minimum total moves/)
    }
  })

  it('says to paste the prompt into an agent, then prints the prompt', async () => {
    const { code, out } = await go([])
    expect(code).toBe(0)
    expect(out.split('\n')[0]).toMatch(/paste.*into your agent/i)
    expect(out).toContain('https://github.com/team-charli/revtile')
    expect(out).toContain('/plugin marketplace add team-charli/revtile')
    expect(out).toContain('skills/revtile/SKILL.md')
  })

  it('without --mode, the agent asks which mode, with all three described', async () => {
    const { out } = await go([])
    expect(out).toMatch(/ask me which mode/i)
    for (const m of ['Raptor', 'Triceratops', 'Brontosaurus']) expect(out).toContain(m)
  })

  it('--mode picks the setup command for that mode', async () => {
    expect((await go(['--mode', 'raptor'])).out).toContain('/revtile setup\n')
    expect((await go(['--mode', 'triceratops'])).out).toContain('/revtile setup --anywhere')
    expect((await go(['--mode', 'brontosaurus'])).out).toContain('/revtile brontosaurus')
    expect((await go(['--mode', 'raptor'])).out).not.toMatch(/ask me which mode/i)
  })

  it('always carries the secrets rule and ends with the phone', async () => {
    const { out } = await go(['--mode', 'raptor'])
    expect(out).toMatch(/never ask me to paste a secret/i)
    expect(out).toContain('revtile phone')
    expect(out).toContain('revtile up')
    expect(out).toMatch(/from my app's code/i)
    expect(out).not.toMatch(/Bun or Docker/)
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
