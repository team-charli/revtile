/** Runs read-only SQL against the remote RevTile D1 through wrangler. */
export async function d1Query<T>(workerDir: string, database: string, sql: string): Promise<T[]> {
  const proc = Bun.spawn(['wrangler', 'd1', 'execute', database, '--remote', '--json', '--command', sql], { cwd: workerDir, stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
  if (code !== 0) throw new Error(`wrangler d1 execute exited ${code}: ${err || out}`)
  const parsed = JSON.parse(out) as { results: T[] }[]
  return parsed[0]?.results ?? []
}
