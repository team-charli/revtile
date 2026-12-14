/**
 * The RevTile servers this phone is paired with: name, URL and device token each, kept in the
 * secure store (expo-secure-store in the app; any KeyValue in tests). One key per server plus an
 * index, so no single value grows past the secure store's comfortable size. Nothing else is
 * written anywhere.
 */
export interface KeyValue {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  deleteItem(key: string): Promise<void>
}

export interface Server {
  id: string
  name: string
  url: string
  token: string
  demo: boolean
}

const INDEX = 'revtile.servers'
const ACTIVE = 'revtile.active'
const keyOf = (id: string) => `revtile.server.${id}`

function newId(): string {
  const bytes = new Uint8Array(8)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function isServer(v: unknown): v is Server {
  if (typeof v !== 'object' || v === null) return false
  const o = v as Record<string, unknown>
  return typeof o.id === 'string' && typeof o.name === 'string' && typeof o.url === 'string' && typeof o.token === 'string' && typeof o.demo === 'boolean'
}

export class ServerStore {
  constructor(private readonly kv: KeyValue) {}

  private async ids(): Promise<string[]> {
    try {
      const v: unknown = JSON.parse((await this.kv.getItem(INDEX)) ?? '[]')
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  }

  async list(): Promise<Server[]> {
    const out: Server[] = []
    for (const id of await this.ids()) {
      try {
        const v: unknown = JSON.parse((await this.kv.getItem(keyOf(id))) ?? 'null')
        if (isServer(v)) out.push(v)
      } catch {
        // a damaged entry is skipped
      }
    }
    return out
  }

  /** Pairs a server; the same URL again replaces its entry. The new one becomes active. */
  async add(s: Omit<Server, 'id'>): Promise<Server> {
    const existing = (await this.list()).find((x) => x.url === s.url)
    const server: Server = { ...s, id: existing?.id ?? newId() }
    await this.kv.setItem(keyOf(server.id), JSON.stringify(server))
    const ids = await this.ids()
    if (!ids.includes(server.id)) await this.kv.setItem(INDEX, JSON.stringify([...ids, server.id]))
    await this.kv.setItem(ACTIVE, server.id)
    return server
  }

  async remove(id: string): Promise<void> {
    await this.kv.deleteItem(keyOf(id))
    const ids = (await this.ids()).filter((x) => x !== id)
    await this.kv.setItem(INDEX, JSON.stringify(ids))
    if ((await this.kv.getItem(ACTIVE)) === id) {
      const next = ids.at(-1)
      if (next) await this.kv.setItem(ACTIVE, next)
      else await this.kv.deleteItem(ACTIVE)
    }
  }

  async active(): Promise<Server | null> {
    const list = await this.list()
    const id = await this.kv.getItem(ACTIVE)
    return list.find((s) => s.id === id) ?? list.at(-1) ?? null
  }

  async setActive(id: string): Promise<void> {
    await this.kv.setItem(ACTIVE, id)
  }
}
