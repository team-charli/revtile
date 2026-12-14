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

/** Puts a secret on the Worker through wrangler's stdin, never through argv or stdout. */
export async function putWorkerSecret(workerDir: string, name: string, value: string): Promise<void> {
  const proc = Bun.spawn(['wrangler', 'secret', 'put', name], { cwd: workerDir, stdin: 'pipe', stdout: 'inherit', stderr: 'inherit' })
  proc.stdin.write(value)
  await proc.stdin.end()
  const code = await proc.exited
  if (code !== 0) throw new Error(`wrangler secret put ${name} exited ${code}`)
}
