#!/usr/bin/env bun
/** Single-file `revtile` binaries (the Bun runtime plus the CLI and the dashboard's files) into
 *  cli/bin/. `bun run compile` builds every platform; `bun run compile -- darwin-arm64 linux-x64`
 *  builds those; `bun run compile -- current` builds this machine's. */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const TARGETS = ['darwin-arm64', 'darwin-x64', 'linux-x64', 'linux-arm64', 'windows-x64'] as const
const here = `${process.platform === 'win32' ? 'windows' : process.platform}-${process.arch}`

const asked = process.argv.slice(2).map((a) => (a === 'current' ? here : a))
for (const a of asked) if (!(TARGETS as readonly string[]).includes(a)) throw new Error(`unknown target ${a}; one of ${TARGETS.join(', ')} or current`)
const targets = asked.length ? asked : [...TARGETS]

const root = join(import.meta.dir, '..')
mkdirSync(join(root, 'bin'), { recursive: true })
for (const t of targets) {
  const out = join(root, 'bin', `revtile-${t}${t.startsWith('windows') ? '.exe' : ''}`)
  const proc = Bun.spawnSync(['bun', 'build', join(root, 'src', 'cli.ts'), '--compile', '--minify', `--target=bun-${t}`, `--outfile=${out}`], { stdout: 'inherit', stderr: 'inherit' })
  if (proc.exitCode !== 0) process.exit(proc.exitCode ?? 1)
}
