/** What every command is: its name, its help, the flags it takes and what it does. */
import type { FlagSpec, Parsed } from './args'
import { Admin } from './client'
import { resolveTarget } from './config'
import type { Style } from './format'
import type { Io } from './io'

export interface Ctx {
  io: Io
  args: Parsed
  /** --json: raw JSON on stdout, no colour, no art. */
  json: boolean
  style: Style
}

export interface Command {
  name: string
  summary: string
  usage: string
  /** The rest of `revtile help <command>`: what it does and its flags, one per line. */
  details: string
  flags: FlagSpec
  run(ctx: Ctx): Promise<number>
}

/** The admin API of the RevTile this CLI is logged in to (or REVTILE_URL / REVTILE_ADMIN_TOKEN). */
export function adminFor(ctx: Ctx): Admin {
  return new Admin(ctx.io, resolveTarget(ctx.io))
}

export function printJson(ctx: Ctx, value: unknown): void {
  ctx.io.write(JSON.stringify(value, null, 2) + '\n')
}
