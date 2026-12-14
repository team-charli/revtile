/** `revtile`: put up and operate your own RevTile, on Cloudflare (Raptor) or self-hosted (Triceratops).
 *  `run(argv, io)` is the whole CLI; src/cli.ts hands it the process. */
import { bool, parseArgs } from './args'
import type { Command, Ctx } from './command'
import { COMMANDS } from './commands/index'
import { bold, fg, styleFor, type Style } from './format'
import { CliError, type Io } from './io'
import { VERSION } from './version'

function find(name: string): Command | undefined {
  return COMMANDS.find((c) => c.name === name)
}

function overview(style: Style): string {
  const width = Math.max(...COMMANDS.map((c) => c.name.length), 'help'.length) + 2
  return [
    `${bold(style, fg(style, 'green', 'revtile'))} ${VERSION}: operate your own RevTile. Only dinosaurs stand between you and your money.`,
    '',
    'Usage: revtile <command> [options]',
    '',
    ...COMMANDS.map((c) => `  ${c.name.padEnd(width)}${c.summary}`),
    `  ${'help'.padEnd(width)}this list, or \`revtile help <command>\` for one command and its options`,
    '',
    'Start with `revtile login <url>`. Read commands take --json for the raw answer. REVTILE_URL and',
    'REVTILE_ADMIN_TOKEN override the saved login. Colour is off with NO_COLOR, off a terminal, or',
    'with --json. `revtile --version` prints the version.',
    '',
  ].join('\n')
}

function commandHelp(c: Command): string {
  return [`Usage: ${c.usage}`, '', c.summary.charAt(0).toUpperCase() + c.summary.slice(1) + '.', '', c.details.trimEnd(), ''].join('\n')
}

export async function run(argv: readonly string[], io: Io): Promise<number> {
  const style = styleFor(io, false)
  try {
    const [first, ...rest] = argv
    if (first === undefined || first === '--help' || first === '-h') { io.write(overview(style)); return 0 }
    if (first === '--version' || first === '-v' || first === 'version') { io.write(`revtile ${VERSION}\n`); return 0 }
    if (first === 'help') {
      const name = rest[0]
      if (!name) { io.write(overview(style)); return 0 }
      const c = find(name)
      if (!c) throw new CliError(`There is no command ${name}. See \`revtile help\`.`, 2)
      io.write(commandHelp(c))
      return 0
    }
    const command = find(first)
    if (!command) throw new CliError(`There is no command ${first}. See \`revtile help\`.`, 2)
    const flags = { strings: command.flags.strings ?? [], booleans: [...(command.flags.booleans ?? []), 'help'] }
    const args = parseArgs(rest, flags)
    if (bool(args, 'help')) { io.write(commandHelp(command)); return 0 }
    const json = bool(args, 'json')
    const ctx: Ctx = { io, args, json, style: styleFor(io, json) }
    return await command.run(ctx)
  } catch (err) {
    if (err instanceof CliError) {
      io.error(`revtile: ${err.message}\n`)
      return err.code
    }
    io.error(`revtile: ${err instanceof Error ? err.message : String(err)}\n`)
    return 1
  }
}
