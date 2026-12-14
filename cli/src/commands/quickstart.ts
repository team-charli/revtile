/** revtile quickstart: a prompt to paste into your agent (Claude Code or any other) that sets RevTile up. */
import { str } from '../args'
import { printJson, type Command } from '../command'
import { bold, dim } from '../format'
import { CliError } from '../io'

export const MODES = ['raptor', 'triceratops', 'brontosaurus'] as const
export type Mode = (typeof MODES)[number]

const REPO = 'https://github.com/team-charli/revtile'

/** The words every setup starts from, on a computer (`revtile quickstart`) or from the phone app's
 *  hand-off (mobile/src/lib/handoff.ts carries the same lines; a test keeps them identical). */
export const SETUP_CORE: readonly string[] = [
  `Set up RevTile for me (${REPO}): my own subscription backend, the RevenueCat replacement I own. Nothing is hosted by RevTile.`,
  'If you are Claude Code: /plugin marketplace add team-charli/revtile, /plugin install revtile@revtile, then /revtile setup. Any other agent: clone the repo and follow skills/revtile/SKILL.md, "/revtile setup", step by step.',
  'Use the defaults and do everything yourself. Ask me only for what only I can do (signing in, opening a link, one test purchase), one thing at a time. If I answer "wd", keep taking the defaults.',
  'Never ask me to paste a secret into this chat.',
  'Done means `revtile doctor` shows every item done: my stores, my app\'s purchases and access checks, a test purchase that unlocked my app, and a notification on my phone.',
]

/** A choice the owner already made, said in their words. Raptor is the default and adds nothing. */
const CHOICE: Record<Mode, string | null> = {
  raptor: null,
  triceratops: 'Run it on my own machine instead of Cloudflare.',
  brontosaurus: 'I already have billing; keep it in charge and give me RevTile\'s numbers and phone notifications.',
}

export function quickstartPrompt(mode: Mode | null): string {
  const choice = mode ? CHOICE[mode] : null
  return [...SETUP_CORE.slice(0, 1), ...(choice ? [choice] : []), ...SETUP_CORE.slice(1)].join('\n\n')
}

export const quickstart: Command = {
  name: 'quickstart',
  summary: 'a prompt to paste into your agent (Claude Code or any other) that sets RevTile up',
  usage: 'revtile quickstart [--mode raptor|triceratops|brontosaurus] [--json]',
  details: [
    'Prints a ready-made prompt. Paste it into your coding agent and it walks the setup with you.',
    '  --mode <mode>   a choice you already made: triceratops (your own machine) or brontosaurus (you',
    '                  already have billing). Without it (or with raptor), the defaults: Cloudflare.',
    '  --json          { mode, prompt }',
  ].join('\n'),
  flags: { strings: ['mode'], booleans: ['json'] },
  async run(ctx) {
    const raw = str(ctx.args, 'mode')?.toLowerCase()
    const mode = raw === undefined ? null : MODES.find((m) => m === raw)
    if (mode === undefined) throw new CliError('--mode must be raptor, triceratops or brontosaurus')
    const prompt = quickstartPrompt(mode)
    if (ctx.json) { printJson(ctx, { mode, prompt }); return 0 }
    ctx.io.write(`${bold(ctx.style, 'Paste everything below into your agent to get started:')}\n${dim(ctx.style, '─'.repeat(60))}\n${prompt}\n${dim(ctx.style, '─'.repeat(60))}\n`)
    return 0
  },
}
