/** A small argument parser: positionals, `--name value`, `--name=value`, boolean flags, `-h`,
 *  and `--` to end the flags. Every command names the flags it takes; anything else is an error. */
import { CliError } from './io'

export interface FlagSpec {
  /** Flags that take a value. */
  strings?: readonly string[]
  /** Flags that are on or off. */
  booleans?: readonly string[]
}

export interface Parsed {
  positionals: string[]
  flags: Map<string, string | true>
}

const SHORT: Record<string, string> = { h: 'help', v: 'version' }

export function parseArgs(argv: readonly string[], spec: FlagSpec): Parsed {
  const strings = new Set(spec.strings ?? [])
  const booleans = new Set(spec.booleans ?? [])
  const positionals: string[] = []
  const flags = new Map<string, string | true>()
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? ''
    if (a === '--') { positionals.push(...argv.slice(i + 1)); break }
    if (/^-[a-z]$/i.test(a)) {
      const long = SHORT[a.slice(1)]
      if (!long || !booleans.has(long)) throw new CliError(`Unknown option ${a}.`)
      flags.set(long, true)
      continue
    }
    if (!a.startsWith('--') || a === '--') { positionals.push(a); continue }
    const eq = a.indexOf('=')
    const name = eq < 0 ? a.slice(2) : a.slice(2, eq)
    if (strings.has(name)) {
      const value = eq < 0 ? argv[++i] : a.slice(eq + 1)
      if (value === undefined || (eq < 0 && value.startsWith('--'))) throw new CliError(`--${name} needs a value.`)
      flags.set(name, value)
    } else if (booleans.has(name)) {
      if (eq >= 0) throw new CliError(`--${name} takes no value.`)
      flags.set(name, true)
    } else {
      throw new CliError(`Unknown option --${name}.`)
    }
  }
  return { positionals, flags }
}

export function str(p: Parsed, name: string): string | undefined {
  const v = p.flags.get(name)
  return typeof v === 'string' ? v : undefined
}

export function bool(p: Parsed, name: string): boolean {
  return p.flags.get(name) === true
}

/** A whole number flag within bounds, or the default. */
export function int(p: Parsed, name: string, dflt: number, min: number, max: number): number {
  const v = str(p, name)
  if (v === undefined) return dflt
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) throw new CliError(`--${name} must be a whole number from ${min} to ${max}.`)
  return n
}
