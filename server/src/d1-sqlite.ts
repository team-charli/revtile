import type { Database, SQLQueryBindings, Statement } from 'bun:sqlite'

/**
 * The slice of Cloudflare's D1 API the RevTile Worker calls, over a
 * `bun:sqlite` database: `prepare(sql).bind(...)` then `first`, `all` or
 * `run`; `batch` in one transaction; `exec` for several statements at once.
 * Nothing else of D1 (sessions, `raw`, `dump`) is here, because nothing in the
 * Worker uses it. env.ts hands this to the Worker as its `D1Database`.
 *
 * Binding follows D1: a boolean is stored as 1 or 0, `undefined` as NULL
 * (D1 refuses `undefined`; the Worker never sends one, and NULL is the safe
 * reading). Numbers come back as JS numbers, as D1 returns them.
 */

export interface SqliteD1Meta {
  /** Rows inserted, updated or deleted by the statement. */
  changes: number
  last_row_id: number
  changed_db: boolean
  /** Milliseconds the statement took. */
  duration: number
}

export interface SqliteD1Result<T> {
  success: true
  results: T[]
  meta: SqliteD1Meta
}

export interface SqliteD1Statement {
  bind(...values: unknown[]): SqliteD1Statement
  first<T = unknown>(colName: string): Promise<T | null>
  first<T = Record<string, unknown>>(): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<SqliteD1Result<T>>
  run<T = Record<string, unknown>>(): Promise<SqliteD1Result<T>>
}

export interface SqliteD1 {
  prepare(query: string): SqliteD1Statement
  /** Runs every statement in one transaction: all land or none do. */
  batch<T = unknown>(statements: SqliteD1Statement[]): Promise<SqliteD1Result<T>[]>
  /** Runs one or more `;`-separated statements, with no bindings. */
  exec(query: string): Promise<{ count: number; duration: number }>
}

type Binding = string | number | bigint | null | Uint8Array

function toBinding(value: unknown, index: number): Binding {
  if (value === undefined || value === null) return null
  if (typeof value === 'boolean') return value ? 1 : 0
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') return value
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  throw new TypeError(`d1FromSqlite: binding ${index + 1} has a type SQLite cannot store (${typeof value})`)
}

class Prepared implements SqliteD1Statement {
  constructor(
    private readonly db: Database,
    private readonly sql: string,
    private readonly params: readonly Binding[] = [],
  ) {}

  bind(...values: unknown[]): SqliteD1Statement {
    return new Prepared(this.db, this.sql, values.map(toBinding))
  }

  /** Runs the statement now. Readers (anything that returns columns, an
   *  `INSERT ... RETURNING` included) give their rows; `changes` is counted
   *  from SQLite's running total either way. */
  execute<T>(): SqliteD1Result<T> {
    const started = performance.now()
    const stmt: Statement<T, SQLQueryBindings[]> = this.db.query<T, SQLQueryBindings[]>(this.sql)
    const params = this.params as SQLQueryBindings[]
    let results: T[] = []
    let changes: number
    let lastRowId = 0
    if (stmt.columnNames.length === 0) {
      const r = stmt.run(...params)
      changes = r.changes
      lastRowId = Number(r.lastInsertRowid)
    } else {
      const before = totalChanges(this.db)
      results = stmt.all(...params)
      changes = totalChanges(this.db) - before
    }
    return { success: true, results, meta: { changes, last_row_id: lastRowId, changed_db: changes > 0, duration: performance.now() - started } }
  }

  first<T = unknown>(colName: string): Promise<T | null>
  first<T = Record<string, unknown>>(): Promise<T | null>
  async first<T>(colName?: string): Promise<T | null> {
    const row = this.execute<Record<string, unknown>>().results[0]
    if (!row) return null
    if (colName === undefined) return row as T
    if (!(colName in row)) throw new Error(`d1FromSqlite: no column ${colName} in the result`)
    return row[colName] as T
  }

  async all<T = Record<string, unknown>>(): Promise<SqliteD1Result<T>> {
    return this.execute<T>()
  }

  async run<T = Record<string, unknown>>(): Promise<SqliteD1Result<T>> {
    return this.execute<T>()
  }
}

function totalChanges(db: Database): number {
  return db.query<{ n: number }, []>('SELECT total_changes() AS n').get()?.n ?? 0
}

/** Statements in `sql`, for `exec`'s count: `;`-separated, empty ones and
 *  comment-only ones left out. Informational, as in D1. */
function statementCount(sql: string): number {
  return sql
    .split(';')
    .map((part) => part.replace(/--[^\n]*/g, '').trim())
    .filter((part) => part.length > 0).length
}

export function d1FromSqlite(db: Database): SqliteD1 {
  return {
    prepare(query) {
      return new Prepared(db, query)
    },

    async batch<T = unknown>(statements: SqliteD1Statement[]): Promise<SqliteD1Result<T>[]> {
      const prepared = statements.map((s) => {
        if (!(s instanceof Prepared)) throw new TypeError('d1FromSqlite: batch() takes statements from this database\'s prepare()')
        return s
      })
      return db.transaction(() => prepared.map((s) => s.execute<T>()))()
    },

    async exec(query) {
      const started = performance.now()
      db.run(query)
      return { count: statementCount(query), duration: performance.now() - started }
    },
  }
}
