/** Why `sql` is not one read, or null when it is: a single SELECT or WITH … SELECT, no
 *  statement separator outside a string, no write keyword. The dashboard's dataset SQL
 *  passes through this before it runs, on D1 (the admin API) and on SQLite (the
 *  Triceratops server, which also turns PRAGMA query_only on). */
export function readOnlyProblem(sql: string): string | null {
  const s = sql.trim()
  if (!/^(SELECT|WITH)\b/i.test(s)) return 'the query must start with SELECT or WITH'
  const scrubbed = s.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""')
  if (scrubbed.includes(';')) return 'the query must be one statement'
  if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|TRUNCATE|GRANT|UPSERT)\b/i.test(scrubbed)) {
    return 'the query must only read'
  }
  return null
}
