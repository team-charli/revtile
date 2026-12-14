/**
 * Account tokens: one lowercase UUID per developer user, issued by RevTile to the developer's server
 * (POST /accounts/token) and put by the app into Apple's appAccountToken and Play's
 * obfuscatedAccountId. A purchase then carries the token, and RevTile resolves it back to the
 * developer's own user id, whatever shape that id has (Firebase uid, Clerk id, integer).
 */
import type { Context } from 'hono'
import { tokensMatch } from './entitlement'
import type { Env } from './env'
import { isoUtc } from './types'

export async function tokenFor(db: D1Database, userId: string, now: number): Promise<string> {
  await db.prepare('INSERT OR IGNORE INTO account_tokens (user_id, token, created_at) VALUES (?, ?, ?)')
    .bind(userId, crypto.randomUUID().toLowerCase(), isoUtc(now)).run()
  const row = await db.prepare('SELECT token FROM account_tokens WHERE user_id = ?').bind(userId).first<{ token: string }>()
  if (!row) throw new Error('account token was not stored')
  return row.token
}

/** The developer user an account token was issued to, or null when RevTile never issued it. */
export async function ownerOfToken(db: D1Database, token: string): Promise<string | null> {
  const row = await db.prepare('SELECT user_id FROM account_tokens WHERE token = ?').bind(token.toLowerCase()).first<{ user_id: string }>()
  return row?.user_id ?? null
}

/** Whether a purchase carrying `accountToken` may be bound to `userId`. A token RevTile never issued
 *  is taken as the developer's own id (the older UUID-as-user-id setup), compared case-insensitively. */
export async function mayBind(db: D1Database, accountToken: string | null | undefined, userId: string): Promise<boolean> {
  if (!accountToken) return true
  const owner = await ownerOfToken(db, accountToken)
  return owner !== null ? owner === userId : accountToken.toLowerCase() === userId.toLowerCase()
}

/** Who is calling a verify route: the developer's server (with the entitlement token), the device
 *  (no Authorization header), or someone with a wrong token. */
export function callerOf(c: Context<{ Bindings: Env }>): 'server' | 'device' | 'refused' {
  const header = c.req.header('Authorization')
  if (!header) return 'device'
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  return tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? '') ? 'server' : 'refused'
}
