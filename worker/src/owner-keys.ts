/** Store keys the owner gives RevTile with their own hands: a one-time link (POST /admin/key-links)
 *  to a page this RevTile serves itself (GET/POST /keys/<token>), where they choose the file a store
 *  gave them or paste Stripe's key. The key goes straight here, never through a chat, an agent or a
 *  command line, and is kept encrypted (AES-GCM under REVTILE_KEY_SECRET) in `owner_keys`. Every
 *  route then reads it as if it were a Worker secret (withOwnerKeys); a secret set on the Worker
 *  itself wins. The page names the owner's action and nothing of how it works. */
import { Hono } from 'hono'
import type { Env } from './env'
import { serverUrl } from './pairing'
import { STRIPE_EVENTS } from './stripe/events'
import { isoUtc } from './types'

export type KeyKind = 'google' | 'apple' | 'stripe'
export const KEY_KINDS: readonly KeyKind[] = ['google', 'apple', 'stripe']
const NAMES = ['GOOGLE_SERVICE_ACCOUNT_JSON', 'APPLE_PRIVATE_KEY', 'APPLE_KEY_ID', 'APPLE_ISSUER_ID', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'] as const
type KeyName = (typeof NAMES)[number]

const LINK_MS = 15 * 60_000
const CACHE_MS = 60_000
const MAX_BYTES = 64 * 1024

// ---- Encryption ----

const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (s: string): Uint8Array => Uint8Array.from(s.match(/../g) ?? [], (h) => parseInt(h, 16))
const b64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes))
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function aesKey(secret: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`revtile-owner-keys:${secret}`))
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

async function seal(secret: string, name: string, value: string): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(name) }, await aesKey(secret), new TextEncoder().encode(value))
  return { ciphertext: b64(new Uint8Array(out)), iv: hex(iv) }
}

async function open(secret: string, name: string, ciphertext: string, iv: string): Promise<string> {
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(iv), additionalData: new TextEncoder().encode(name) }, await aesKey(secret), unb64(ciphertext))
  return new TextDecoder().decode(out)
}

async function sha256(s: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))))
}

// ---- Reading them as secrets ----

let cache: { at: number; values: Partial<Record<KeyName, string>> } | null = null

/** Forgets the stored keys this isolate read, so the next request reads them again. */
export function forgetOwnerKeys(): void {
  cache = null
}

async function storedKeys(env: Env): Promise<Partial<Record<KeyName, string>>> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.values
  const values: Partial<Record<KeyName, string>> = {}
  const secret = env.REVTILE_KEY_SECRET
  if (secret) {
    const { results } = await env.DB.prepare('SELECT name, ciphertext, iv FROM owner_keys').all<{ name: string; ciphertext: string; iv: string }>()
    for (const r of results) {
      if (!(NAMES as readonly string[]).includes(r.name)) continue
      try { values[r.name as KeyName] = await open(secret, r.name, r.ciphertext, r.iv) } catch {
        console.warn(`revtile: the stored ${r.name} could not be read with this REVTILE_KEY_SECRET; add it again`)
      }
    }
  }
  cache = { at: Date.now(), values }
  return values
}

/** `env` with the owner's stored keys filled in where the Worker has no secret of that name. */
export async function withOwnerKeys(env: Env): Promise<Env> {
  let stored: Partial<Record<KeyName, string>>
  try { stored = await storedKeys(env) } catch { return env } // before the migration has run
  const out: Env = { ...env }
  for (const name of NAMES) if (!out[name] && stored[name]) out[name] = stored[name]
  return out
}

// ---- Links ----

/** A new one-time link for one kind of key, good for 15 minutes. */
export async function createKeyLink(env: Env, base: string, kind: KeyKind, nowMs: number): Promise<{ url: string; expiresAt: string }> {
  const token = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const expiresAt = isoUtc(nowMs + LINK_MS)
  await env.DB.prepare('INSERT INTO key_links (token_hash, kind, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), kind, expiresAt).run()
  return { url: `${base}/keys/${token}`, expiresAt }
}

type Link = { hash: string; kind: KeyKind } | { gone: true } | null

async function linkFor(env: Env, token: string, nowMs: number): Promise<Link> {
  if (!/^[A-Za-z0-9_-]{30,64}$/.test(token)) return null
  const hash = await sha256(token)
  const row = await env.DB.prepare('SELECT kind, expires_at, used_at FROM key_links WHERE token_hash = ?').bind(hash).first<{ kind: KeyKind; expires_at: string; used_at: string | null }>()
  if (!row) return null
  if (row.used_at || row.expires_at <= isoUtc(nowMs)) return { gone: true }
  return { hash, kind: row.kind }
}

// ---- What each kind accepts ----

class Refused extends Error {}

async function fileText(form: FormData): Promise<string> {
  const f = form.get('file')
  if (!f || typeof f === 'string') throw new Refused('Choose the file first.')
  if (f.size > MAX_BYTES) throw new Refused('That file is too big to be the right one.')
  return (await f.text()).trim()
}

async function valuesFrom(kind: KeyKind, form: FormData): Promise<Partial<Record<KeyName, string>>> {
  if (kind === 'google') {
    let o: unknown
    try { o = JSON.parse(await fileText(form)) } catch (e) { if (e instanceof Refused) throw e; throw new Refused('That file is not the one Google gave you (it is not JSON).') }
    const sa = typeof o === 'object' && o !== null ? o as Record<string, unknown> : {}
    if (sa.type !== 'service_account' || typeof sa.client_email !== 'string' || typeof sa.private_key !== 'string') {
      throw new Refused('That file is not a service account key. In Google Cloud, open the service account, then Keys → Add key → JSON, and choose the file it downloads.')
    }
    return { GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify(o) }
  }
  if (kind === 'apple') {
    const f = form.get('file')
    const pem = await fileText(form)
    if (!/-----BEGIN PRIVATE KEY-----[\s\S]+-----END PRIVATE KEY-----/.test(pem)) throw new Refused('That file is not an App Store key. It is the AuthKey_….p8 file App Store Connect gave you.')
    const fromName = typeof f !== 'string' && f ? /AuthKey_([A-Z0-9]{8,12})\.p8$/i.exec(f.name)?.[1] : undefined
    const keyId = (String(form.get('keyId') ?? '').trim() || fromName || '').toUpperCase()
    if (!/^[A-Z0-9]{8,12}$/.test(keyId)) throw new Refused('Type the key ID App Store Connect shows next to this key.')
    const issuer = String(form.get('issuer') ?? '').trim().toLowerCase()
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(issuer)) throw new Refused('Type the issuer ID shown at the top of App Store Connect → Users and Access → Integrations.')
    return { APPLE_PRIVATE_KEY: `${pem}\n`, APPLE_KEY_ID: keyId, APPLE_ISSUER_ID: issuer }
  }
  const key = String(form.get('key') ?? '').trim()
  if (!/^(sk|rk)_(live|test)_[A-Za-z0-9]{6,}$/.test(key)) throw new Refused('That is not a Stripe secret or restricted key (it starts with sk_ or rk_).')
  return { STRIPE_SECRET_KEY: key }
}

// ---- The page ----

const STORE: Record<KeyKind, string> = { google: 'Google Play', apple: 'App Store', stripe: 'Stripe' }

function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;background:#000;color:#e8ffe8;font:16px/1.5 ui-monospace,Menlo,monospace;padding:28px 20px}main{max-width:480px;margin:0 auto}h1{color:#2bff3c;font-size:22px}label{display:block;margin:18px 0 6px}input{width:100%;box-sizing:border-box;padding:12px;background:#0b1a0b;color:#e8ffe8;border:2px solid #2bff3c;font:inherit}button{margin-top:22px;width:100%;padding:14px;background:#2bff3c;color:#000;border:0;font:inherit;font-weight:700}p.note{color:#9fbf9f;font-size:14px}p.err{color:#ff8a1f}</style></head>
<body><main>${body}</main></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } })
}

function form(kind: KeyKind, error?: string): Response {
  const err = error ? `<p class="err">${error.replace(/</g, '&lt;')}</p>` : ''
  const note = '<p class="note">It goes straight to your RevTile, and only once: this page stops working after it.</p>'
  if (kind === 'stripe') {
    return page('Add Stripe to RevTile', `<h1>🦖 Add Stripe</h1><p>Paste your Stripe secret key (Developers → API keys → Secret key).</p>${err}
<form method="post"><label for="key">Stripe key</label><input id="key" name="key" type="password" autocomplete="off" required><button>Add Stripe</button></form>${note}`, error ? 400 : 200)
  }
  if (kind === 'apple') {
    return page('Add the App Store to RevTile', `<h1>🦖 Add the App Store</h1><p>Choose the AuthKey_….p8 file App Store Connect gave you.</p>${err}
<form method="post" enctype="multipart/form-data"><label for="file">Key file</label><input id="file" name="file" type="file" accept=".p8" required>
<label for="issuer">Issuer ID (top of Users and Access → Integrations)</label><input id="issuer" name="issuer" autocomplete="off" required>
<label for="keyId">Key ID (if the file was renamed)</label><input id="keyId" name="keyId" autocomplete="off"><button>Add the App Store</button></form>${note}`, error ? 400 : 200)
  }
  return page('Add Google Play to RevTile', `<h1>🦖 Add Google Play</h1><p>Choose the file Google gave you for RevTile (it ends in .json).</p>${err}
<form method="post" enctype="multipart/form-data"><label for="file">Key file</label><input id="file" name="file" type="file" accept=".json,application/json" required><button>Add Google Play</button></form>${note}`, error ? 400 : 200)
}

// ---- Stripe's webhook, set up by RevTile itself ----

type Webhook = { ok: true; secret: string } | { ok: false; why: 'not reachable' | 'not allowed' | 'failed' }

/** Creates RevTile's webhook in the owner's Stripe with their key (replacing RevTile's own earlier
 *  one, whose secret Stripe never shows again) and returns its signing secret. */
async function ensureStripeWebhook(key: string, base: string, fetcher: typeof fetch): Promise<Webhook> {
  if (!base.startsWith('https://')) return { ok: false, why: 'not reachable' }
  const url = `${base}/stripe/webhook`
  const auth = { Authorization: `Bearer ${key}` }
  try {
    const list = await fetcher('https://api.stripe.com/v1/webhook_endpoints?limit=100', { headers: auth })
    if (list.status === 401 || list.status === 403) return { ok: false, why: 'not allowed' }
    if (!list.ok) return { ok: false, why: 'failed' }
    for (const e of ((await list.json()) as { data?: { id: string; url: string }[] }).data ?? []) {
      if (e.url === url) await fetcher(`https://api.stripe.com/v1/webhook_endpoints/${e.id}`, { method: 'DELETE', headers: auth })
    }
    const form = new URLSearchParams({ url, description: 'RevTile' })
    for (const ev of STRIPE_EVENTS) form.append('enabled_events[]', ev)
    const made = await fetcher('https://api.stripe.com/v1/webhook_endpoints', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() })
    if (made.status === 401 || made.status === 403) return { ok: false, why: 'not allowed' }
    const body = (await made.json()) as { secret?: unknown }
    return made.ok && typeof body.secret === 'string' ? { ok: true, secret: body.secret } : { ok: false, why: 'failed' }
  } catch {
    return { ok: false, why: 'failed' }
  }
}

const gone = (): Response => page('This link has been used', '<h1>This link has been used</h1><p>It worked once, or it is more than 15 minutes old. Ask for a new one.</p>', 410)

/** GET and POST /keys/<token>: the page, and what it sends. */
export function ownerKeyRoutes(opts: { now?: () => number; fetcher?: typeof fetch } = {}): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()
  const now = opts.now ?? Date.now
  const fetcher = opts.fetcher ?? fetch

  app.get('/:token', async (c) => {
    const l = await linkFor(c.env, c.req.param('token'), now())
    if (!l) return page('Not found', '<h1>Not found</h1>', 404)
    if ('gone' in l) return gone()
    return form(l.kind)
  })

  app.post('/:token', async (c) => {
    const l = await linkFor(c.env, c.req.param('token'), now())
    if (!l) return page('Not found', '<h1>Not found</h1>', 404)
    if ('gone' in l) return gone()
    const secret = c.env.REVTILE_KEY_SECRET
    if (!secret) return page('Not ready', '<h1>Not ready</h1><p>This RevTile needs an update first.</p>', 409)
    let values: Partial<Record<KeyName, string>>
    try {
      values = await valuesFrom(l.kind, await c.req.formData())
    } catch (err) {
      if (err instanceof Refused) return form(l.kind, err.message)
      return form(l.kind, 'That did not arrive. Try again.')
    }
    // Spend the link first: a second submission of the same link stores nothing.
    const spent = await c.env.DB.prepare('UPDATE key_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL').bind(isoUtc(now()), l.hash).run()
    if (!spent.meta.changes) return gone()
    const at = isoUtc(now())
    // Stripe: RevTile sets up its own webhook with the key, so the owner has nothing more to do there.
    let stripeNote = ''
    if (l.kind === 'stripe' && values.STRIPE_SECRET_KEY) {
      const hook = await ensureStripeWebhook(values.STRIPE_SECRET_KEY, serverUrl(c.env, c.req.url), fetcher)
      if (hook.ok) values.STRIPE_WEBHOOK_SECRET = hook.secret
      else if (hook.why === 'not allowed') stripeNote = '<p>This key can read your subscriptions but cannot tell Stripe to send RevTile new ones. To finish, paste your secret key (Developers → API keys → Secret key) on a new link from your setup.</p>'
      else if (hook.why === 'not reachable') stripeNote = '<p>Stripe will send RevTile new subscriptions once your RevTile has a public address.</p>'
      else stripeNote = '<p>Stripe did not answer when RevTile asked it to send new subscriptions. Try again with a new link from your setup.</p>'
    }
    for (const [name, value] of Object.entries(values)) {
      const sealed = await seal(secret, name, value)
      await c.env.DB.prepare('INSERT INTO owner_keys (name, ciphertext, iv, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET ciphertext = excluded.ciphertext, iv = excluded.iv, updated_at = excluded.updated_at')
        .bind(name, sealed.ciphertext, sealed.iv, at).run()
    }
    forgetOwnerKeys()
    return page(`${STORE[l.kind]} added`, `<h1>🦖 ${STORE[l.kind]} added</h1><p>Your RevTile has it. You can close this page.</p>${stripeNote}`)
  })

  return app
}
