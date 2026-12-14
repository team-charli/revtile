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

/** The words every setup starts from: the same lines as `revtile quickstart` (cli/src/commands/
 *  quickstart.ts SETUP_CORE; a CLI test keeps them identical), plus the phone's own line. */
const SETUP_CORE: readonly string[] = [
  "Set up RevTile for me (https://github.com/team-charli/revtile): my own subscription backend, the RevenueCat replacement I own. Nothing is hosted by RevTile.",
  "If you are Claude Code: /plugin marketplace add team-charli/revtile, /plugin install revtile@revtile, then /revtile setup. Any other agent: clone the repo and follow skills/revtile/SKILL.md, \"/revtile setup\", step by step.",
  "Use the defaults and do everything yourself. Ask me only for what only I can do (signing in, opening a link, one test purchase), one thing at a time. If I answer \"wd\", keep taking the defaults.",
  "Never ask me to paste a secret into this chat.",
  "Done means `revtile doctor` shows every item done: my stores, my app's purchases and access checks, a test purchase that unlocked my app, and a notification on my phone.",
]

const FROM_THE_PHONE = "I'm starting from my phone, with the RevTile app on it. Do the setup where you run; when you pair the phone, give me the revtile:// link to tap here."

/** The words the app hands over. */
export function setupPrompt(): string {
  return [SETUP_CORE[0], FROM_THE_PHONE, ...SETUP_CORE.slice(1)].join('\n\n')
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
