import { describe, expect, it } from 'bun:test'
import { ServerStore, type KeyValue } from './servers'

function memory(): KeyValue & { keys(): string[] } {
  const m = new Map<string, string>()
  return {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => { m.set(k, v) },
    deleteItem: async (k) => { m.delete(k) },
    keys: () => [...m.keys()],
  }
}

describe('ServerStore', () => {
  it('adds servers, makes the newest active, and lists them in order', async () => {
    const kv = memory()
    const s = new ServerStore(kv)
    const a = await s.add({ name: 'A', url: 'https://a.example', token: 'ta', demo: false })
    const b = await s.add({ name: 'B', url: 'https://b.example', token: 'tb', demo: true })
    expect((await s.list()).map((x) => x.name)).toEqual(['A', 'B'])
    expect((await s.active())?.id).toBe(b.id)
    await s.setActive(a.id)
    expect((await s.active())?.id).toBe(a.id)
    expect(kv.keys().every((k) => /^[A-Za-z0-9._-]+$/.test(k))).toBe(true)
  })

  it('removing the active server falls back to the next, then to none', async () => {
    const s = new ServerStore(memory())
    const a = await s.add({ name: 'A', url: 'https://a.example', token: 'ta', demo: false })
    const b = await s.add({ name: 'B', url: 'https://b.example', token: 'tb', demo: false })
    await s.remove(b.id)
    expect((await s.active())?.id).toBe(a.id)
    await s.remove(a.id)
    expect(await s.active()).toBeNull()
    expect(await s.list()).toEqual([])
  })

  it('re-pairing the same server URL replaces its entry instead of adding another', async () => {
    const s = new ServerStore(memory())
    await s.add({ name: 'A', url: 'https://a.example', token: 'old', demo: false })
    await s.add({ name: 'A', url: 'https://a.example', token: 'new', demo: false })
    const list = await s.list()
    expect(list).toHaveLength(1)
    expect(list[0]?.token).toBe('new')
  })
  it('keeps each server\'s notification choices, defaulting to the server defaults, and updates them', async () => {
    const s = new ServerStore(memory())
    const a = await s.add({ name: 'A', url: 'https://a.example', token: 'ta', demo: false })
    expect(a.notifyTypes).toEqual(['started', 'trial_started', 'converted', 'renewed', 'refunded'])
    expect(a.includeSandbox).toBe(false)
    const d = await s.add({ name: 'Demo', url: 'https://d.example', token: 'td', demo: true })
    expect(d.includeSandbox).toBe(true)
    await s.update(a.id, { notifyTypes: ['started'], includeSandbox: true })
    expect((await s.list()).find((x) => x.id === a.id)).toMatchObject({ notifyTypes: ['started'], includeSandbox: true, token: 'ta' })
  })
})
