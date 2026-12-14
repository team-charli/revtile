#!/usr/bin/env bun
/**
 * build-docs: turns the dashboard's sources into the store documents of a Claude Dashboard
 * artifact, with the developer's ids filled in.
 *
 *   bun dashboard/build-docs.ts --account <cloudflare account id> --database <d1 database id>
 *     --stripe-prefix <posthog stripe source prefix> [--apple-prefix <prefix>] --out <dir>
 *
 * Sources (this folder): meta.json ({title}), params.json ({window}), datasets.template.json
 * (the D1 call template, the PostHog call template, every dataset's title and description and
 * the PostHog datasets' HogQL), datasets-sql.json (the D1 datasets' SQL, shared with the Worker's
 * admin API and the Triceratops server), index.html, revtile-logic.js, revtile-art.js (the pixel
 * sprites and the dinosaurs) and revtile.js.
 *
 * Output: one JSON file per store document, named after its path with the slash as an
 * underscore, each holding exactly what one artifact-store `set` takes:
 *
 *   <out>/dash_meta.json               {"path": "dash/meta", "data": {"title": "RevTile"}}
 *   <out>/dash_params.json             {"path": "dash/params", "data": {"window": 28}}
 *   <out>/datasets_<id>.json           {"path": "datasets/<id>", "data": {title, description, source, langs?}}
 *   <out>/files_index.html.json        {"path": "files/index.html", "data": {"text": "…"}}
 *   <out>/files_revtile-logic.js.json  {"path": "files/revtile-logic.js", "data": {"text": "…"}}
 *   <out>/files_revtile-art.js.json    {"path": "files/revtile-art.js", "data": {"text": "…"}}
 *   <out>/files_revtile.js.json        {"path": "files/revtile.js", "data": {"text": "…"}}
 *
 * The D1 datasets are live calls on the stock Cloudflare connector (tool `execute`, whose
 * `code` argument is JavaScript that calls the D1 query API); the money datasets are live
 * calls on the PostHog connector (tool `exec`). Every source is `kind: "call"`. PostHog names a
 * Stripe source's tables `<prefix>stripe_<table>` (prefix `stripe` gives `stripestripe_charge`)
 * and an App Store Connect source's `<prefix>appstoreconnect_<table>`.
 *
 * It fails loudly when an argument is missing or malformed, when a `{{…}}` placeholder is left
 * in a document (the Dashboard type would read it as a filter), when a query is not a single
 * read, or when a document is over 64 KB serialized (the most one store write may carry).
 * It prints one line per document with its size.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const MAX_BYTES = 64 * 1024
const FILES = ['index.html', 'revtile-logic.js', 'revtile-art.js', 'revtile.js'] as const

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }
type Doc = { path: string; data: Record<string, Json> }

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
function str(v: unknown, what: string): string {
  if (typeof v !== 'string' || !v) throw new Error(`${what} must be a non-empty string`)
  return v
}

interface Args { account: string; database: string; stripePrefix: string; applePrefix: string; out: string }

export function parseArgs(argv: string[]): Args {
  const rest = [...argv]
  const take = (flag: string): string | undefined => {
    const at = rest.indexOf(flag)
    if (at < 0) return undefined
    const value = rest[at + 1]
    if (value === undefined || value.startsWith('--')) throw new Error(`${flag} needs a value`)
    rest.splice(at, 2)
    return value
  }
  const account = take('--account')
  const database = take('--database')
  const stripePrefix = take('--stripe-prefix')
  const applePrefix = take('--apple-prefix') ?? ''
  const out = take('--out')
  if (rest.length) throw new Error(`unknown arguments: ${rest.join(' ')}`)
  const usage = 'usage: bun dashboard/build-docs.ts --account <id> --database <id> --stripe-prefix <prefix> [--apple-prefix <prefix>] --out <dir>'
  if (!account || !database || stripePrefix === undefined || !out) throw new Error(usage)
  if (!/^[A-Za-z0-9-]{1,64}$/.test(account)) throw new Error(`--account ${account} is not a Cloudflare account id`)
  if (!/^[A-Za-z0-9-]{1,64}$/.test(database)) throw new Error(`--database ${database} is not a D1 database id`)
  if (!/^[A-Za-z0-9_]{0,64}$/.test(stripePrefix)) throw new Error(`--stripe-prefix ${stripePrefix} is not a PostHog source prefix`)
  if (!/^[A-Za-z0-9_]{0,64}$/.test(applePrefix)) throw new Error(`--apple-prefix ${applePrefix} is not a PostHog source prefix`)
  return { account, database, stripePrefix, applePrefix, out }
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (whole, name: string) => {
    const v = values[name]
    if (v === undefined) throw new Error(`no value for the placeholder ${whole}`)
    return v
  })
}

/** One read: a single SELECT or WITH … SELECT, no statement separator, no write keyword. */
export function assertRead(sql: string, id: string): void {
  const s = sql.trim()
  if (!/^(SELECT|WITH)\b/i.test(s)) throw new Error(`dataset ${id}: the query must start with SELECT or WITH`)
  if (s.includes(';')) throw new Error(`dataset ${id}: the query must be one statement`)
  const scrubbed = s.replace(/'(?:[^']|'')*'/g, "''")
  if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|TRUNCATE|GRANT)\b/i.test(scrubbed)) {
    throw new Error(`dataset ${id}: the query must only read`)
  }
}

/** The D1 datasets' SQL by id, from datasets-sql.json: the one copy the Worker's admin API
 *  and the Triceratops server read too. */
export function readDatasetSql(dir: string = HERE): Record<string, string> {
  const raw: unknown = JSON.parse(readFileSync(join(dir, '..', 'worker', 'src', 'datasets-sql.json'), 'utf8'))
  if (!isRecord(raw) || !isRecord(raw.datasets)) throw new Error('datasets-sql.json needs datasets')
  const out: Record<string, string> = {}
  for (const [id, sql] of Object.entries(raw.datasets)) out[id] = str(sql, `datasets-sql.json ${id}`)
  return out
}

export function buildDocs(args: Omit<Args, 'out'>, dir: string = HERE): Doc[] {
  const read = (name: string): string => readFileSync(join(dir, name), 'utf8')
  const meta: unknown = JSON.parse(read('meta.json'))
  const params: unknown = JSON.parse(read('params.json'))
  const template: unknown = JSON.parse(read('datasets.template.json'))
  const sqlById = readDatasetSql(dir)
  if (!isRecord(meta) || typeof meta.title !== 'string') throw new Error('meta.json needs a title')
  if (!isRecord(params) || typeof params.window !== 'number') throw new Error('params.json needs a numeric window')
  if (!isRecord(template) || !isRecord(template.cloudflare) || !isRecord(template.posthog) || !isRecord(template.datasets)) {
    throw new Error('datasets.template.json needs cloudflare, posthog and datasets')
  }
  const cf = template.cloudflare
  const ph = template.posthog
  if (!isRecord(cf.args) || !isRecord(cf.langs)) throw new Error('datasets.template.json: cloudflare needs args and langs')
  const ids = { ACCOUNT_ID: args.account, DATABASE_ID: args.database, STRIPE_PREFIX: args.stripePrefix, APPLE_PREFIX: args.applePrefix }
  const cfAccount = fill(str(cf.args.account_id, 'cloudflare.args.account_id'), ids)
  const cfCode = str(cf.args.code, 'cloudflare.args.code')
  const cfLangs: Record<string, Json> = {}
  for (const [k, v] of Object.entries(cf.langs)) cfLangs[k] = str(v, `cloudflare.langs.${k}`)

  const docs: Doc[] = [
    { path: 'dash/meta', data: { title: meta.title } },
    { path: 'dash/params', data: { window: params.window } },
  ]
  for (const [id, raw] of Object.entries(template.datasets)) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error(`dataset id ${id} is not [A-Za-z0-9_-]`)
    if (!isRecord(raw)) throw new Error(`dataset ${id} is not an object`)
    const title = str(raw.title, `dataset ${id} title`)
    const description = str(raw.description, `dataset ${id} description`)
    let data: Record<string, Json>
    if (raw.connector === 'Cloudflare') {
      const sql = fill(str(sqlById[id], `dataset ${id} sql (datasets-sql.json)`), ids)
      assertRead(sql, id)
      const code = fill(cfCode, { ...ids, SQL: JSON.stringify(sql) })
      data = {
        title, description,
        source: { kind: 'call', connector: str(cf.connector, 'cloudflare.connector'), tool: str(cf.tool, 'cloudflare.tool'), args: { account_id: cfAccount, code } },
        langs: cfLangs,
      }
    } else if (raw.connector === 'PostHog') {
      const query = fill(str(raw.query, `dataset ${id} query`), ids)
      assertRead(query, id)
      const command = fill(str(ph.command, 'posthog.command'), { QUERY: JSON.stringify(query) })
      data = {
        title, description,
        source: { kind: 'call', connector: str(ph.connector, 'posthog.connector'), tool: str(ph.tool, 'posthog.tool'), args: { command, context: str(ph.context, 'posthog.context'), llm_model: 'unknown' } },
      }
    } else {
      throw new Error(`dataset ${id}: connector ${String(raw.connector)} is not Cloudflare or PostHog`)
    }
    docs.push({ path: `datasets/${id}`, data })
  }
  for (const name of FILES) docs.push({ path: `files/${name}`, data: { text: read(name) } })

  for (const d of docs) {
    if (d.path.startsWith('files/')) continue
    const left = /\{\{[^}]*\}\}/.exec(JSON.stringify(d.data))
    if (left) throw new Error(`${d.path}: the placeholder ${left[0]} was left in`)
  }
  return docs
}

export function fileNameOf(path: string): string {
  return path.replace('/', '_') + '.json'
}

function main(): void {
  const args = parseArgs(process.argv.slice(2))
  const docs = buildDocs(args)
  mkdirSync(args.out, { recursive: true })
  const lines: string[] = []
  const over: string[] = []
  for (const d of docs) {
    const body = JSON.stringify(d)
    const bytes = Buffer.byteLength(body)
    if (bytes > MAX_BYTES) over.push(`${d.path} is ${bytes} bytes, over the ${MAX_BYTES} one store write may carry`)
    const file = join(args.out, fileNameOf(d.path))
    writeFileSync(file, body + '\n')
    lines.push(`${String(bytes).padStart(6)}  ${d.path}  ${file}`)
  }
  for (const l of lines) console.log(l)
  if (over.length) throw new Error(over.join('\n'))
}

if (import.meta.main) {
  try {
    main()
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
}
