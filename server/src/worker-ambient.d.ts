/**
 * The Cloudflare globals the Worker's sources name, declared for the Bun
 * compilation. `@cloudflare/workers-types` cannot be loaded next to Bun's own
 * types (both declare `fetch`, `Request`, `Response` and the rest), so this file
 * copies the signatures the Worker uses, as Cloudflare writes them. The Worker
 * itself is still checked against the real package by `cd worker && tsc`.
 *
 * `D1Database` here is Cloudflare's whole surface (sessions, dump, raw), not the
 * slice the SQLite adapter implements: env.ts crosses from one to the other once.
 */
export {}

declare global {
  interface D1Meta {
    duration: number
    size_after: number
    rows_read: number
    rows_written: number
    last_row_id: number
    changed_db: boolean
    changes: number
  }

  interface D1Response {
    success: true
    meta: D1Meta & Record<string, unknown>
    error?: never
  }

  type D1Result<T = unknown> = D1Response & { results: T[] }

  interface D1ExecResult {
    count: number
    duration: number
  }

  type D1SessionBookmark = string
  type D1SessionConstraint = 'first-primary' | 'first-unconstrained'

  abstract class D1PreparedStatement {
    bind(...values: unknown[]): D1PreparedStatement
    first<T = unknown>(colName: string): Promise<T | null>
    first<T = Record<string, unknown>>(): Promise<T | null>
    run<T = Record<string, unknown>>(): Promise<D1Result<T>>
    all<T = Record<string, unknown>>(): Promise<D1Result<T>>
    raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>
    raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>
  }

  abstract class D1DatabaseSession {
    prepare(query: string): D1PreparedStatement
    batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>
    getBookmark(): D1SessionBookmark | null
  }

  abstract class D1Database {
    prepare(query: string): D1PreparedStatement
    batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>
    exec(query: string): Promise<D1ExecResult>
    withSession(constraintOrBookmark?: D1SessionBookmark | D1SessionConstraint): D1DatabaseSession
    dump(): Promise<ArrayBuffer>
  }

  interface ExecutionContext<Props = unknown> {
    waitUntil(promise: Promise<unknown>): void
    passThroughOnException(): void
    readonly props: Props
  }

  interface ScheduledController {
    readonly scheduledTime: number
    readonly cron: string
    noRetry(): void
  }

  interface ExportedHandler<Env = unknown> {
    fetch?: (request: Request, env: Env, ctx: ExecutionContext) => Response | Promise<Response>
    scheduled?: (controller: ScheduledController, env: Env, ctx: ExecutionContext) => void | Promise<void>
  }
}
