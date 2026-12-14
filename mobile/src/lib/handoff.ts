/**
 * Handing RevTile's setup to the user's own coding agent (docs/specs/2026_12_14_agent_handoff_design.md).
 * Two agents document a link that opens them with a prompt filled in (Claude Code, the GitHub Copilot
 * app); the rest are opened with the prompt on the clipboard. No link carries a secret: the only
 * secret in the whole walk is the pairing link the user's agent prints at the end.
 */

export interface Agent {
  id: string
  name: string
  /** `prefill`: the link carries the prompt. `paste`: the prompt goes to the clipboard first. */
  opens: 'prefill' | 'paste'
  /** Where it opens when the prompt can't ride in the link. */
  url: string
}

export const AGENTS: readonly Agent[] = [
  { id: 'claude', name: 'Claude Code', opens: 'prefill', url: 'https://claude.ai/code' },
  { id: 'copilot', name: 'GitHub Copilot', opens: 'prefill', url: 'https://github.com/copilot/app/launch' },
  { id: 'codex', name: 'Codex', opens: 'paste', url: 'https://chatgpt.com/codex' },
  { id: 'cursor', name: 'Cursor', opens: 'paste', url: 'https://cursor.com/agents' },
  { id: 'replit', name: 'Replit', opens: 'paste', url: 'https://replit.com' },
]

const REPO = 'https://github.com/team-charli/revtile'

/** The words the app hands over. The same rules as `revtile quickstart`, plus the phone's own ending. */
export function setupPrompt(): string {
  return [
    `Set up RevTile for me (${REPO}): the self-hosted RevenueCat replacement. It runs on my own accounts; nothing is hosted by RevTile.`,
    '',
    "I'm wd (whatever dude): at every choice, take whatever needs the fewest moves from me, tell me in one line what you chose, and keep going. Do everything you can yourself; ask me only for what only I can do, and never ask me to paste a secret into this chat.",
    '',
    'If you are Claude Code: /plugin marketplace add team-charli/revtile, /plugin install revtile@revtile, then /revtile setup. Any other agent: clone the repo and follow skills/revtile/SKILL.md step by step.',
    '',
    "If a step needs a real computer (macOS, Windows or Linux) and you can't do it here, hand off: tell me the one line to run there (brew install team-charli/tap/revtile && revtile quickstart) and I'll paste what it prints into the agent on that computer.",
    '',
    'Then set up my app\'s side as the README\'s "Your app\'s side" says (account tokens, verify through my server, gate on access).',
    '',
    "Last, connect this phone: run revtile phone --link and give me the revtile://pair link to tap here, or show me the QR code if we finished on a computer.",
  ].join('\n')
}

export function handoffUrl(agent: Agent, prompt: string): string {
  const q = encodeURIComponent(prompt)
  switch (agent.id) {
    case 'claude':
      return `https://claude.ai/code/new?q=${q}&mode=code`
    case 'copilot':
      return `https://github.com/copilot/app/launch?open=${encodeURIComponent(`ghapp://session/new?mode=autopilot&prompt=${q}`)}`
    default:
      return agent.url
  }
}
