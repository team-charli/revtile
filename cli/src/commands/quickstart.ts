/** revtile quickstart: a prompt to paste into your agent (Claude Code or any other) that sets RevTile up. */
import { str } from '../args'
import { printJson, type Command } from '../command'
import { bold, dim } from '../format'
import { CliError } from '../io'

export const MODES = ['raptor', 'triceratops', 'brontosaurus'] as const
export type Mode = (typeof MODES)[number]

const REPO = 'https://github.com/team-charli/revtile'

const SETUP: Record<Mode, { name: string; claude: string; section: string; what: string }> = {
  raptor: {
    name: 'Raptor Mode',
    claude: '/revtile setup',
    section: '"/revtile setup (Raptor Mode)"',
    what: 'on my own Cloudflare account: my own Worker and D1 database, each store pointed at it, PostHog, and the dashboard in Claude',
  },
  triceratops: {
    name: 'Triceratops Mode',
    claude: '/revtile setup --anywhere',
    section: '"/revtile setup --anywhere (Triceratops Mode)"',
    what: 'on my own machine: the same Worker under workerd (Cloudflare\'s open-source Workers runtime), no Cloudflare account, and the dashboard in my browser',
  },
  brontosaurus: {
    name: 'Brontosaurus Mode',
    claude: '/revtile brontosaurus',
    section: '"/revtile brontosaurus"',
    what: 'over the subscriptions my own backend already keeps: the dashboard on my data, and, for the phone app, a RevTile my backend tells about each sale',
  },
}

export function quickstartPrompt(mode: Mode | null): string {
  const lines: string[] = [
    `Set up RevTile for me (${REPO}): the self-hosted RevenueCat replacement. It runs on my own accounts; nothing is hosted by RevTile.`,
    '',
  ]
  if (mode) {
    const m = SETUP[mode]
    lines.push(
      `Use ${m.name}: ${m.what}.`,
      '',
      `If you are Claude Code, run:`,
      `/plugin marketplace add team-charli/revtile`,
      `/plugin install revtile@revtile`,
      `${m.claude}`,
      '',
      `Any other agent: clone ${REPO} and follow skills/revtile/SKILL.md, section ${m.section}, step by step.`,
    )
  } else {
    lines.push(
      'First, ask me which mode I want:',
      `- Raptor: ${SETUP.raptor.what}.`,
      `- Triceratops: ${SETUP.triceratops.what}.`,
      `- Brontosaurus: ${SETUP.brontosaurus.what}.`,
      '',
      'If you are Claude Code, run `/plugin marketplace add team-charli/revtile` and `/plugin install revtile@revtile`, then `/revtile setup` (Raptor), `/revtile setup --anywhere` (Triceratops) or `/revtile brontosaurus` (Brontosaurus).',
      `Any other agent: clone ${REPO} and follow the matching section of skills/revtile/SKILL.md, step by step.`,
    )
  }
  lines.push(
    '',
    'Work out which stores I sell on (App Store, Google Play, Stripe) from my app\'s code, ask me only if it doesn\'t say, and skip the rest.',
    'If I answer any question with "wd" (whatever dude), choose whatever leaves me the absolute minimum total moves, tell me in one line what you chose, and keep going; a wd stands for the rest of the setup. Do everything you can yourself; ask me only for what only I can do.',
    'Never ask me to paste a secret into this chat: `revtile up` makes the tokens and reads the key files I name itself; any other key I type into its own prompt.',
    "Prove each store with a test notification, then tell me in a few lines: my RevTile's address, the dashboard link, and how my app asks whether a user is paying.",
    'Last, the phone: run `revtile phone --link` and give me the link to tap on my phone (or show me `revtile phone`\'s QR code on a computer); then check `revtile phone list` and send a test notification.',
  )
  return lines.join('\n')
}

export const quickstart: Command = {
  name: 'quickstart',
  summary: 'a prompt to paste into your agent (Claude Code or any other) that sets RevTile up',
  usage: 'revtile quickstart [--mode raptor|triceratops|brontosaurus] [--json]',
  details: [
    'Prints a ready-made prompt. Paste it into your coding agent and it walks the setup with you.',
    '  --mode <mode>   raptor (Cloudflare), triceratops (your own server) or brontosaurus (your own backend);',
    '                  without it, the agent asks you which',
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
