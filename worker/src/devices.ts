/**
 * Paired phones. A device is created by POST /admin/devices (or /demo/pair on
 * the proof server) and gets a random token, shown once; only its sha256 is
 * stored. The app calls the /device routes with that token, registers its Expo
 * push token there, and chooses which event types reach its lock screen.
 */
import { sha256Hex } from './store'
import { isoUtc, type Environment, type EventType } from './types'

export const EVENT_TYPES: readonly EventType[] = [
  'started', 'trial_started', 'converted', 'renewed', 'canceled', 'uncanceled',
  'billing_issue', 'recovered', 'expired', 'refunded',
]
export const DEFAULT_NOTIFY_TYPES: readonly EventType[] = ['started', 'trial_started', 'converted', 'renewed', 'refunded']

export interface DeviceRow {
  id: string
  name: string
  pushToken: string | null
  notifyTypes: EventType[]
  includeSandbox: boolean
  demo: boolean
  createdAt: string
  lastSeenAt: string | null
  lastPushAt: string | null
  lastPushError: string | null
}

interface Row {
  id: string
  name: string
  push_token: string | null
  notify_types: string
  include_sandbox: number
  demo: number
  created_at: string
  last_seen_at: string | null
  last_push_at: string | null
  last_push_error: string | null
}

const COLUMNS = 'id, name, push_token, notify_types, include_sandbox, demo, created_at, last_seen_at, last_push_at, last_push_error'

export function isEventType(v: unknown): v is EventType {
  return typeof v === 'string' && (EVENT_TYPES as readonly string[]).includes(v)
}

function typesOf(json: string): EventType[] {
  try {
    const v: unknown = JSON.parse(json)
    return Array.isArray(v) ? v.filter(isEventType) : []
  } catch {
    return []
  }
}

function deviceOf(r: Row): DeviceRow {
  return {
    id: r.id,
    name: r.name,
    pushToken: r.push_token,
    notifyTypes: typesOf(r.notify_types),
    includeSandbox: r.include_sandbox === 1,
    demo: r.demo === 1,
    createdAt: r.created_at,
    lastSeenAt: r.last_seen_at,
    lastPushAt: r.last_push_at,
    lastPushError: r.last_push_error,
  }
}

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function createDevice(
  db: D1Database,
  input: { name: string; demo?: boolean; includeSandbox?: boolean },
  now: number,
): Promise<{ id: string; token: string }> {
  const id = crypto.randomUUID()
  const token = newToken()
  await db
    .prepare(`INSERT INTO devices (id, name, token_hash, notify_types, include_sandbox, demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, input.name, await sha256Hex(token), JSON.stringify(DEFAULT_NOTIFY_TYPES), input.includeSandbox ? 1 : 0, input.demo ? 1 : 0, isoUtc(now))
    .run()
  return { id, token }
}

/** The device a token belongs to, with its last_seen_at stamped; null for an unknown or empty token. */
export async function deviceForToken(db: D1Database, token: string, now: number): Promise<DeviceRow | null> {
  if (!token) return null
  const hash = await sha256Hex(token)
  const row = await db.prepare(`SELECT ${COLUMNS} FROM devices WHERE token_hash = ?`).bind(hash).first<Row>()
  if (!row) return null
  const seen = isoUtc(now)
  await db.prepare('UPDATE devices SET last_seen_at = ? WHERE id = ?').bind(seen, row.id).run()
  return deviceOf({ ...row, last_seen_at: seen })
}

export async function getDevice(db: D1Database, id: string): Promise<DeviceRow | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM devices WHERE id = ?`).bind(id).first<Row>()
  return row ? deviceOf(row) : null
}

export async function listDevices(db: D1Database): Promise<DeviceRow[]> {
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM devices ORDER BY created_at, id`).all<Row>()
  return results.map(deviceOf)
}

export async function deleteDevice(db: D1Database, id: string): Promise<boolean> {
  const r = await db.prepare('DELETE FROM devices WHERE id = ?').bind(id).run()
  return (r.meta.changes ?? 0) > 0
}

export async function setPush(
  db: D1Database,
  id: string,
  p: { pushToken: string | null; notifyTypes: readonly EventType[]; includeSandbox: boolean },
): Promise<void> {
  await db
    .prepare('UPDATE devices SET push_token = ?, notify_types = ?, include_sandbox = ? WHERE id = ?')
    .bind(p.pushToken, JSON.stringify(p.notifyTypes.filter(isEventType)), p.includeSandbox ? 1 : 0, id)
    .run()
}

/** Devices that want a push for this event: a push token, the type chosen, and sandbox only when asked for. */
export async function pushTargets(db: D1Database, type: EventType, environment: Environment): Promise<DeviceRow[]> {
  const sandbox = environment === 'sandbox' ? ' AND include_sandbox = 1' : ''
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM devices WHERE push_token IS NOT NULL AND push_token != ''${sandbox} ORDER BY created_at, id`)
    .all<Row>()
  return results.map(deviceOf).filter((d) => d.notifyTypes.includes(type))
}

export async function recordPushResult(
  db: D1Database,
  id: string,
  r: { at: number; error: string | null; clearToken: boolean },
): Promise<void> {
  if (r.error === null) {
    await db.prepare('UPDATE devices SET last_push_at = ?, last_push_error = NULL WHERE id = ?').bind(isoUtc(r.at), id).run()
    return
  }
  const clear = r.clearToken ? ', push_token = NULL' : ''
  await db.prepare(`UPDATE devices SET last_push_error = ?${clear} WHERE id = ?`).bind(r.error, id).run()
}

/** Removes demo devices idle longer than idleDays, then the least recently seen demo devices past
 *  the cap (so a reviewer in the middle of a session is the last to go). Never an owner's device. */
export async function sweepDemo(db: D1Database, now: number, o: { idleDays: number; cap: number }): Promise<number> {
  const cutoff = isoUtc(now - o.idleDays * 86_400_000)
  const idle = await db
    .prepare('DELETE FROM devices WHERE demo = 1 AND COALESCE(last_seen_at, created_at) < ?')
    .bind(cutoff)
    .run()
  const over = await db
    .prepare(
      `DELETE FROM devices WHERE demo = 1 AND id IN (
         SELECT id FROM devices WHERE demo = 1 ORDER BY COALESCE(last_seen_at, created_at) DESC, id DESC LIMIT -1 OFFSET ?
       )`,
    )
    .bind(o.cap)
    .run()
  return (idle.meta.changes ?? 0) + (over.meta.changes ?? 0)
}
