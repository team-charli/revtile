/** Runs read-only SQL against RevTile's D1 database on Cloudflare (Raptor Mode), through wrangler,
 *  by its binding name (DB), since the database is named by wrangler when it creates it. A
 *  self-hosted RevTile (Triceratops Mode) is read through `revtile` and the admin API instead. */
export async function d1Query<T>(workerDir: string, database: string, sql: string): Promise<T[]> {
  const proc = Bun.spawn(['wrangler', 'd1', 'execute', database, '--remote', '--json', '--command', sql], { cwd: workerDir, stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
  if (code !== 0) throw new Error(`wrangler d1 execute exited ${code}: ${err || out}`)
  const parsed = JSON.parse(out) as { results: T[] }[]
  return parsed[0]?.results ?? []
}

/** The D1 behind `--worker-dir` (`--database` names another binding or database). */
export function queryFor(args: Record<string, string>): <T>(sql: string) => Promise<T[]> {
  const dir = args['worker-dir']
  if (!dir) throw new Error('pass --worker-dir <path>, the folder `revtile up` made (a self-hosted RevTile: use `revtile status` and `revtile doctor`)')
  return <T>(sql: string) => d1Query<T>(dir, args['database'] ?? 'DB', sql)
}
