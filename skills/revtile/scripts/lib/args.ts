import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** `--name value` flags into a record; `--flag` alone is "true". */
export function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a?.startsWith('--')) continue
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[a.slice(2)] = 'true'
    else { out[a.slice(2)] = next; i++ }
  }
  return out
}

export function need(args: Record<string, string>, name: string, envName?: string): string {
  const v = args[name] ?? (envName ? process.env[envName] : undefined)
  if (!v) throw new Error(`missing --${name}${envName ? ` (or ${envName})` : ''}`)
  return v
}

/** Puts a secret on the Worker through wrangler's stdin, never through argv or stdout. A self-hosted
 *  RevTile (`revtile up --self-host`: REVTILE_MODE=triceratops in its .revtile.env) keeps its secrets
 *  in that file instead, so it goes there; `revtile up --self-host` again applies it. */
export async function putWorkerSecret(workerDir: string, name: string, value: string): Promise<void> {
  const envPath = join(workerDir, '.revtile.env')
  if (existsSync(envPath)) {
    const lines = readFileSync(envPath, 'utf8').split('\n').filter((l) => l.trim() !== '')
    if (lines.includes('REVTILE_MODE=triceratops')) {
      const kept = lines.filter((l) => !l.startsWith(`${name}=`))
      writeFileSync(envPath, [...kept, `${name}=${value.replace(/\r?\n/g, '\\n')}`].join('\n') + '\n', { mode: 0o600 })
      chmodSync(envPath, 0o600)
      return
    }
  }
  const proc = Bun.spawn(['wrangler', 'secret', 'put', name], { cwd: workerDir, stdin: 'pipe', stdout: 'inherit', stderr: 'inherit' })
  proc.stdin.write(value)
  await proc.stdin.end()
  const code = await proc.exited
  if (code !== 0) throw new Error(`wrangler secret put ${name} exited ${code}`)
}
