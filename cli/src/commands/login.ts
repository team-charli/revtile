/** revtile login <url> / revtile logout. The admin token comes from a hidden prompt or piped stdin,
 *  never the command line (it would land in shell history and `ps`). */
import { Admin } from '../client'
import type { Command } from '../command'
import { configPath, normalizeUrl, removeConfig, saveConfig } from '../config'
import { fg } from '../format'
import { CliError } from '../io'
import { field, isRecord, text } from '../records'

const NEVER_ARGV =
  'The admin token goes in at the prompt or through stdin, never on the command line (it would land in your shell history).\n' +
  '  revtile login <url>                      # asks for it, without echoing it\n' +
  '  printf %s "$TOKEN" | revtile login <url>'

/** "Raptor Mode" from "raptor"; any other mode as the server named it. */
export function modeName(mode: string | null): string {
  if (!mode) return 'an unnamed mode'
  const m = mode.toLowerCase()
  if (m === 'raptor' || m === 'triceratops') return `${m.charAt(0).toUpperCase()}${m.slice(1)} Mode`
  return mode
}

export const login: Command = {
  name: 'login',
  summary: 'log in to your RevTile with its admin token',
  usage: 'revtile login <url>',
  details: [
    'Asks for the admin token (ADMIN_TOKEN on your Worker or server) without echoing it, or reads it',
    'from stdin when piped. Checks it against <url>/admin/status, then saves { url, adminToken } to',
    '$XDG_CONFIG_HOME/revtile/config.json (~/.config/revtile/config.json), readable only by you.',
    'REVTILE_URL and REVTILE_ADMIN_TOKEN, when set, win over the saved login.',
  ].join('\n'),
  flags: { strings: ['token'] },
  async run({ io, args, style }) {
    if (args.flags.has('token') || args.positionals.length > 1) throw new CliError(NEVER_ARGV)
    const raw = args.positionals[0]
    if (!raw) throw new CliError('Usage: revtile login <url>')
    const url = normalizeUrl(raw)
    const token = (io.stdinIsTTY ? await io.promptHidden('RevTile admin token (not shown): ') : await io.readStdin()).trim()
    if (!token) throw new CliError('No token given. Paste the admin token at the prompt, or pipe it in.')
    const status = await new Admin(io, { url, token }).get('/admin/status')
    const o = isRecord(status) ? status : {}
    const mode = text(field(o, 'mode'))
    const version = text(field(o, 'version'))
    const path = saveConfig(io, { url, token })
    io.write(`${fg(style, 'green', 'Logged in')} to ${url}: ${modeName(mode)}, RevTile ${version ?? '(version unknown)'}.\n`)
    io.write(`Saved to ${path} (readable only by you).\n`)
    if (io.env.REVTILE_URL || io.env.REVTILE_ADMIN_TOKEN) io.write('Note: REVTILE_URL / REVTILE_ADMIN_TOKEN are set in this shell and win over the saved login.\n')
    return 0
  },
}

export const logout: Command = {
  name: 'logout',
  summary: 'forget the saved login',
  usage: 'revtile logout',
  details: 'Deletes the saved config file. The admin token itself stays valid on your RevTile until you change ADMIN_TOKEN.',
  flags: {},
  async run({ io }) {
    const removed = removeConfig(io)
    io.write(removed ? `Logged out: removed ${removed}.\n` : `Not logged in (no ${configPath(io)}).\n`)
    return 0
  },
}
