/**
 * The app's one piece of shared state: the paired servers (in the secure store) and the active
 * one. `guard` wraps every server call: a 401 means this phone was unpaired on the server, so
 * that server is forgotten here too and the app goes back to pairing.
 */
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceApi, type RevTileApi, Unpaired } from './lib/api'
import { DEMO_SERVER, DemoApi } from './lib/demo'
import type { PairTarget } from './lib/pair'
import { registerForPush, type PushState } from './lib/push'
import { type Server, ServerStore } from './lib/servers'

/** Whether the phone lets RevTile show notifications right now. */
export async function notificationsAllowed(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted
}

/** The demo's test notification, shown on this phone at once. */
async function localNotify(title: string, body: string): Promise<void> {
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null })
}

/** The built-in demo answers from the phone; every other server over the network. */
export function apiFor(server: Server): RevTileApi {
  return server.demo
    ? new DemoApi(Date.now, localNotify, { types: () => server.notifyTypes, allowed: notificationsAllowed })
    : new DeviceApi(server)
}

/** A notification from a RevTile reached this phone (shown in the app, or tapped): tell the RevTiles
 *  this phone is paired with. Only the one whose device id the push carried records it. Never throws. */
export async function reportDelivered(data: unknown): Promise<void> {
  const device = typeof data === 'object' && data !== null && typeof (data as { revtileDevice?: unknown }).revtileDevice === 'string'
    ? (data as { revtileDevice: string }).revtileDevice
    : null
  if (!device) return
  for (const s of await store.list()) {
    if (s.demo) continue
    try { if (await apiFor(s).delivered(device)) return } catch { /* offline, or unpaired: the next one */ }
  }
}

const store = new ServerStore({
  getItem: (k) => SecureStore.getItemAsync(k),
  setItem: (k, v) => SecureStore.setItemAsync(k, v),
  deleteItem: (k) => SecureStore.deleteItemAsync(k),
})

interface State {
  ready: boolean
  servers: Server[]
  active: Server | null
  api: RevTileApi | null
  pair(target: PairTarget): Promise<PushState>
  /** "See the demo": sample data on this phone; no server. */
  pairDemo(): Promise<PushState>
  setActive(id: string): Promise<void>
  /** Saves a server's choices only after the server has taken them; throws (and changes nothing) if it has not. */
  update(id: string, change: (cur: Server) => Partial<Pick<Server, 'notifyTypes' | 'includeSandbox'>>): Promise<void>
  forget(id: string): Promise<void>
  guard<T>(fn: (api: RevTileApi) => Promise<T>): Promise<T | null>
}

const Ctx = createContext<State | null>(null)

export function StateProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [servers, setServers] = useState<Server[]>([])
  const [active, setActiveServer] = useState<Server | null>(null)

  const reload = useCallback(async () => {
    setServers(await store.list())
    setActiveServer(await store.active())
    setReady(true)
  }, [])
  useEffect(() => { void reload() }, [reload])

  // Every launch, and whenever Expo rotates the token, each paired server gets this phone's current token
  // (Expo's guidance): a phone that allowed notifications later in iOS Settings, or was reinstalled, comes back.
  const refreshAll = useCallback(async () => {
    for (const s of await store.list()) {
      try {
        await registerForPush(apiFor(s), s)
      } catch (err) {
        if (err instanceof Unpaired) await store.remove(s.id)
      }
    }
    await reload()
  }, [reload])
  useEffect(() => {
    if (ready) void refreshAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])
  useEffect(() => {
    const sub = Notifications.addPushTokenListener(() => { void refreshAll() })
    return () => sub.remove()
  }, [refreshAll])

  const api = useMemo(() => (active ? apiFor(active) : null), [active])

  const forget = useCallback(async (id: string) => {
    await store.remove(id)
    await reload()
  }, [reload])

  const guard = useCallback(async <T,>(fn: (api: RevTileApi) => Promise<T>): Promise<T | null> => {
    if (!api || !active) return null
    try {
      return await fn(api)
    } catch (err) {
      if (err instanceof Unpaired) {
        await forget(active.id)
        router.replace('/pair')
        return null
      }
      throw err
    }
  }, [api, active, forget])

  const pair = useCallback(async (target: PairTarget): Promise<PushState> => {
    const server = await store.add({ name: target.name, url: target.url, token: target.token, demo: false })
    await reload()
    return registerForPush(new DeviceApi(server), server, { prompt: true })
  }, [reload])

  const pairDemo = useCallback(async (): Promise<PushState> => {
    const server = await store.add({ ...DEMO_SERVER, demo: true, includeSandbox: true })
    await reload()
    return registerForPush(apiFor(server), server, { prompt: true })
  }, [reload])

  const setActive = useCallback(async (id: string) => {
    await store.setActive(id)
    await reload()
  }, [reload])

  // One change at a time, each read from the store, so two quick taps never lose one.
  const queue = useRef<Promise<void>>(Promise.resolve())
  const update = useCallback((id: string, change: (cur: Server) => Partial<Pick<Server, 'notifyTypes' | 'includeSandbox'>>) => {
    const run = queue.current.then(async () => {
      const cur = (await store.list()).find((x) => x.id === id)
      if (!cur) return
      const next: Server = { ...cur, ...change(cur) }
      try {
        // The server first; the phone's copy only once the server has it.
        await registerForPush(apiFor(next), next, { strict: true })
      } catch (err) {
        if (err instanceof Unpaired) {
          await forget(id)
          router.replace('/pair')
          return
        }
        throw err
      }
      await store.update(id, change(cur))
      await reload()
    })
    queue.current = run.catch(() => {})
    return run
  }, [reload, forget])

  const value: State = { ready, servers, active, api, pair, pairDemo, setActive, update, forget, guard }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useRevTile(): State {
  const v = useContext(Ctx)
  if (!v) throw new Error('useRevTile outside StateProvider')
  return v
}
