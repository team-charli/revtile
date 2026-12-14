/** Runs read-only SQL against RevTile's database: the remote D1 through
 *  wrangler (Raptor Mode), or a local SQLite file (Triceratops Mode). */
export async function d1Query<T>(workerDir: string, database: string, sql: string): Promise<T[]> {
  const proc = Bun.spawn(['wrangler', 'd1', 'execute', database, '--remote', '--json', '--command', sql], { cwd: workerDir, stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
  if (code !== 0) throw new Error(`wrangler d1 execute exited ${code}: ${err || out}`)
  const parsed = JSON.parse(out) as { results: T[] }[]
  return parsed[0]?.results ?? []
}

export async function sqliteQuery<T>(file: string, sql: string): Promise<T[]> {
  const { Database } = await import('bun:sqlite')
  const db = new Database(file, { readonly: true })
  try {
    return db.query(sql).all() as T[]
  } finally {
    db.close()
  }
}

/** `--sqlite <file>` reads the local file; otherwise `--worker-dir` and D1. */
export function queryFor(args: Record<string, string>): <T>(sql: string) => Promise<T[]> {
  const file = args['sqlite']
  if (file) return <T>(sql: string) => sqliteQuery<T>(file, sql)
  const dir = args['worker-dir']
  if (!dir) throw new Error('pass --worker-dir <path> (Raptor Mode) or --sqlite <file> (Triceratops Mode)')
  return <T>(sql: string) => d1Query<T>(dir, args['database'] ?? 'revtile', sql)
}
