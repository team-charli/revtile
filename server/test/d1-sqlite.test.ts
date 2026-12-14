import { beforeEach, describe, expect, it } from 'bun:test'
import type { Database } from 'bun:sqlite'
import { d1Store } from '../../worker/src/store'
import { d1FromSqlite } from '../src/d1-sqlite'
import { d1, ev, freshDb, sub } from './helpers'

// The Worker's own store cases (worker/test/store.test.ts), run through the
// SQLite adapter instead of D1.

let db: Database
beforeEach(() => {
  db = freshDb()
})

function count(table: string): number {
  return db.query<{ n: number }, []>(`SELECT count(*) AS n FROM ${table}`).get()?.n ?? -1
}

describe('d1Store over d1FromSqlite: applyChange', () => {
  it('writes one row and one event, and a resent notification writes nothing', async () => {
    const store = d1Store(d1(db))
    const first = await store.applyChange(sub(), ev())
    expect(first.duplicate).toBe(false)
    expect(first.subscription.autoRenew).toBe(true)
    const again = await store.applyChange(sub({ status: 'expired' }), ev())
    expect(again.duplicate).toBe(true)
    expect(again.subscription.status).toBe('active')
    expect(count('subscriptions')).toBe(1)
    expect(count('events')).toBe(1)
  })

  it('never moves a subscription back to an older period, but keeps the event', async () => {
    const store = d1Store(d1(db))
    await store.applyChange(sub({ periodEnd: '2027-02-01T00:00:00Z' }), ev({ payloadHash: 'h-new', type: 'renewed' }))
    const late = await store.applyChange(sub({ periodEnd: '2027-01-01T00:00:00Z', status: 'past_due' }), ev({ payloadHash: 'h-old', type: 'billing_issue' }))
    expect(late.duplicate).toBe(false)
    expect(late.subscription.periodEnd).toBe('2027-02-01T00:00:00Z')
    expect(late.subscription.status).toBe('active')
    expect(count('events')).toBe(2)
  })

  it('fills a missing user id but never overwrites one', async () => {
    const store = d1Store(d1(db))
    await store.applyChange(sub({ userId: null }), ev({ payloadHash: 'h1' }))
    const filled = await store.applyChange(sub({ userId: 'user-9' }), ev({ payloadHash: 'h2', type: 'renewed' }))
    expect(filled.subscription.userId).toBe('user-9')
    const kept = await store.applyChange(sub({ userId: 'someone-else' }), ev({ payloadHash: 'h3', type: 'renewed' }))
    expect(kept.subscription.userId).toBe('user-9')
  })

  it('stores autoRenew false as 0 and reads it back as false', async () => {
    const store = d1Store(d1(db))
    const r = await store.applyChange(sub({ autoRenew: false }), ev())
    expect(r.subscription.autoRenew).toBe(false)
    expect(db.query<{ auto_renew: number }, []>('SELECT auto_renew FROM subscriptions').get()?.auto_renew).toBe(0)
  })
})

describe('d1Store over d1FromSqlite: attachUser', () => {
  it('gives an unattributed row its user once, and never overwrites', async () => {
    const store = d1Store(d1(db))
    await store.applyChange(sub({ userId: null }), ev())
    expect((await store.attachUser('stripe', 'sub_A', 'user-7'))?.userId).toBe('user-7')
    expect((await store.attachUser('stripe', 'sub_A', 'user-8'))?.userId).toBe('user-7')
    expect(count('events')).toBe(1)
  })

  it('fills the user on a resent notification that carries one', async () => {
    const store = d1Store(d1(db))
    await store.applyChange(sub({ userId: null }), ev())
    const again = await store.applyChange(sub({ userId: 'user-3' }), ev())
    expect(again.duplicate).toBe(true)
    expect(again.subscription.userId).toBe('user-3')
  })
})

describe('d1Store over d1FromSqlite: forUser, staleActive, lastEventType', () => {
  it("finds a user's subscriptions and the stale active ones", async () => {
    const store = d1Store(d1(db))
    await store.applyChange(sub({ periodEnd: '2026-12-10T00:00:00Z' }), ev({ payloadHash: 'a' }))
    await store.applyChange(sub({ storeRef: 'sub_B', periodEnd: '2026-12-13T20:00:00Z' }), ev({ storeRef: 'sub_B', payloadHash: 'b' }))
    expect((await store.forUser('user-1')).length).toBe(2)
    expect(await store.forUser('nobody')).toEqual([])
    const stale = await store.staleActive('2026-12-14T00:00:00Z', { apple: 48, google_play: 48, stripe: 24 })
    expect(stale.map((s) => s.storeRef)).toEqual(['sub_A'])
  })

  it('reads the latest event of the asked types (spread bindings)', async () => {
    const store = d1Store(d1(db))
    const first = await store.applyChange(sub(), ev({ payloadHash: 'e1', type: 'started', occurredAt: '2026-12-01T00:00:00Z' }))
    await store.applyChange(sub({ periodEnd: '2027-02-01T00:00:00Z' }), ev({ payloadHash: 'e2', type: 'renewed', occurredAt: '2027-01-01T00:00:00Z' }))
    expect(await store.lastEventType(first.subscription.id, ['started', 'renewed'])).toBe('renewed')
    expect(await store.lastEventType(first.subscription.id, ['started'])).toBe('started')
    expect(await store.lastEventType(first.subscription.id, ['refunded'])).toBeNull()
  })
})

describe('d1Store over d1FromSqlite: markPipeSeen', () => {
  it('keeps one row per store, the latest sighting and its kind', async () => {
    const store = d1Store(d1(db))
    await store.markPipeSeen('stripe', 'customer.created', '2026-12-14T00:00:00Z')
    await store.markPipeSeen('stripe', 'invoice.paid', '2026-12-14T01:00:00Z')
    await store.markPipeSeen('apple', 'TEST', '2026-12-14T02:00:00Z')
    const { results } = await d1(db).prepare('SELECT store, last_seen_at, last_kind FROM pipe_seen ORDER BY store').all()
    expect(results).toEqual([
      { store: 'apple', last_seen_at: '2026-12-14T02:00:00Z', last_kind: 'TEST' },
      { store: 'stripe', last_seen_at: '2026-12-14T01:00:00Z', last_kind: 'invoice.paid' },
    ])
  })
})

describe('d1FromSqlite itself', () => {
  it('first() answers null when no row matches, and a row when one does', async () => {
    const a = d1FromSqlite(db)
    expect(await a.prepare('SELECT * FROM subscriptions WHERE id = ?').bind('none').first()).toBeNull()
    expect(await a.prepare('SELECT 1 AS hit').first<{ hit: number }>()).toEqual({ hit: 1 })
  })

  it('binds booleans as 0/1 and undefined as null', async () => {
    const a = d1FromSqlite(db)
    const row = await a.prepare('SELECT ? AS t, ? AS f, ? AS u, ? AS n').bind(true, false, undefined, null).first<{ t: number; f: number; u: null; n: null }>()
    expect(row).toEqual({ t: 1, f: 0, u: null, n: null })
  })

  it('run() reports success and the number of changed rows', async () => {
    const a = d1FromSqlite(db)
    const r = await a.prepare("INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES ('apple', 'x', 'y')").run()
    expect(r.success).toBe(true)
    expect(r.meta.changes).toBe(1)
    const none = await a.prepare("UPDATE pipe_seen SET last_kind = 'z' WHERE store = 'stripe'").run()
    expect(none.meta.changes).toBe(0)
  })

  it('a statement can run unbound, and a bound statement can be reused', async () => {
    const a = d1FromSqlite(db)
    expect((await a.prepare('SELECT count(*) AS n FROM events').all<{ n: number }>()).results).toEqual([{ n: 0 }])
    const q = a.prepare('SELECT ? AS v')
    expect(await q.bind('one').first()).toEqual({ v: 'one' })
    expect(await q.bind('two').first()).toEqual({ v: 'two' })
  })

  it('batch() runs every statement in one transaction and rolls all back on failure', async () => {
    const a = d1FromSqlite(db)
    const ok = await a.batch([
      a.prepare('INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)').bind('apple', 't1', 'k1'),
      a.prepare('INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)').bind('stripe', 't2', 'k2'),
    ])
    expect(ok.map((r) => r.meta.changes)).toEqual([1, 1])
    await expect(
      a.batch([
        a.prepare('INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)').bind('google_play', 't3', 'k3'),
        a.prepare('INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)').bind('apple', 't4', 'dup'),
      ]),
    ).rejects.toThrow()
    expect(count('pipe_seen')).toBe(2)
  })

  it('exec() runs several statements', async () => {
    const a = d1FromSqlite(db)
    await a.prepare("INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES ('apple', 'x', 'y')").run()
    const r = await a.exec('DELETE FROM events; DELETE FROM pipe_seen;')
    expect(r.count).toBe(2)
    expect(count('pipe_seen')).toBe(0)
  })
})
