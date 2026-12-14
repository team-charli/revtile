/**
 * The app's one piece of shared state: the paired servers (in the secure store) and the active
 * one. `guard` wraps every server call: a 401 means this phone was unpaired on the server, so
 * that server is forgotten here too and the app goes back to pairing.
 */
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DeviceApi, Unpaired } from './lib/api'
import type { PairTarget } from './lib/pair'
import { registerForPush, type PushState } from './lib/push'
import { type Server, ServerStore } from './lib/servers'

const store = new ServerStore({
  getItem: (k) => SecureStore.getItemAsync(k),
  setItem: (k, v) => SecureStore.setItemAsync(k, v),
  deleteItem: (k) => SecureStore.deleteItemAsync(k),
})

interface State {
  ready: boolean
  servers: Server[]
  active: Server | null
  api: DeviceApi | null
  pair(target: PairTarget, demo: boolean): Promise<PushState>
  setActive(id: string): Promise<void>
  update(id: string, patch: Partial<Pick<Server, 'notifyTypes' | 'includeSandbox'>>): Promise<void>
  forget(id: string): Promise<void>
  guard<T>(fn: (api: DeviceApi) => Promise<T>): Promise<T | null>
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

  const api = useMemo(() => (active ? new DeviceApi(active) : null), [active])

  const forget = useCallback(async (id: string) => {
    await store.remove(id)
    await reload()
  }, [reload])

  const guard = useCallback(async <T,>(fn: (api: DeviceApi) => Promise<T>): Promise<T | null> => {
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

  const pair = useCallback(async (target: PairTarget, demo: boolean): Promise<PushState> => {
    const server = await store.add({ name: target.name, url: target.url, token: target.token, demo })
    await reload()
    return registerForPush(new DeviceApi(server), server)
  }, [reload])

  const setActive = useCallback(async (id: string) => {
    await store.setActive(id)
    await reload()
  }, [reload])

  const update = useCallback(async (id: string, patch: Partial<Pick<Server, 'notifyTypes' | 'includeSandbox'>>) => {
    const next = await store.update(id, patch)
    await reload()
    // Re-register: the same Expo token, the new choices. Never send a null token from here, or the phone goes quiet.
    if (next) await registerForPush(new DeviceApi(next), next)
  }, [reload])

  const value: State = { ready, servers, active, api, pair, setActive, update, forget, guard }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useRevTile(): State {
  const v = useContext(Ctx)
  if (!v) throw new Error('useRevTile outside StateProvider')
  return v
}
