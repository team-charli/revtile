import { describe, expect, it } from 'bun:test'
import { AGENTS, handoffUrl, setupPrompt } from './handoff'

const byId = (id: string) => {
  const a = AGENTS.find((x) => x.id === id)
  if (!a) throw new Error(`no agent ${id}`)
  return a
}

describe('handing setup to the user\'s coding agent', () => {
  it('lists the agents that can take it: two open prefilled, three open for pasting, none that is shutting down', () => {
    expect(AGENTS.filter((a) => a.opens === 'prefill').map((a) => a.id)).toEqual(['claude', 'copilot'])
    expect(AGENTS.filter((a) => a.opens === 'paste').map((a) => a.id)).toEqual(['codex', 'cursor', 'replit'])
    expect(AGENTS.some((a) => /jules|gemini/i.test(a.id))).toBe(false)
  })

  it('opens Claude Code\'s cloud composer with the prompt filled in', () => {
    expect(handoffUrl(byId('claude'), 'set it up & go')).toBe('https://claude.ai/code/new?q=set%20it%20up%20%26%20go&mode=code')
  })

  it('opens the GitHub Copilot app in autopilot through GitHub\'s launcher, the inner link encoded whole', () => {
    const url = handoffUrl(byId('copilot'), 'set it up')
    const inner = new URL(url).searchParams.get('open') ?? ''
    expect(url.startsWith('https://github.com/copilot/app/launch?open=')).toBe(true)
    expect(inner).toBe('ghapp://session/new?mode=autopilot&prompt=set%20it%20up')
  })

  it('for the rest, opens the agent without the prompt in the link (it goes to the clipboard)', () => {
    for (const id of ['codex', 'cursor', 'replit']) {
      const url = handoffUrl(byId(id), 'secret-free prompt')
      expect(url).not.toContain('prompt')
      expect(url.startsWith('https://')).toBe(true)
    }
  })

  it('the prompt takes the defaults, installs the skill, keeps secrets out of the chat, and pairs this phone', () => {
    const p = setupPrompt()
    expect(p).toMatch(/use the defaults/i)
    expect(p).toMatch(/"wd"/)
    expect(p).toContain('/plugin install revtile@revtile')
    expect(p).toContain('skills/revtile/SKILL.md')
    expect(p).toMatch(/starting from my phone/i)
    expect(p).toMatch(/revtile:\/\/ link to tap here/)
    expect(p).toMatch(/never ask me to paste a secret/i)
    expect(p).toContain('revtile doctor')
    expect(p.length).toBeLessThan(1800)
  })
})
