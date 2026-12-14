/** Home: the dashboard's live numbers for the active server, the dinosaurs on the money. */
import { Redirect, router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChompTile } from '../src/components/ChompTile'
import { Big, Button, Small, Tile } from '../src/components/ui'
import { Volcano } from '../src/components/Volcano'
import type { Environment, Status } from '../src/lib/api'
import { formatBooked, formatCount } from '../src/lib/format'
import { sideFor, startSide } from '../src/lib/side'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

const n = (s: Status | null, k: string): number | null => (s && typeof s[k] === 'number' ? (s[k] as number) : null)

export default function Home() {
  const { ready, active, guard } = useRevTile()
  const insets = useSafeAreaInsets()
  const [picked, setEnv] = useState<Environment>(() => startSide(active))
  // A phone that turned sandbox off sees production, whatever was picked before.
  const env = sideFor(active, picked)
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setEnv(startSide(active)); setStatus(null) }, [active?.id, active?.demo, active?.includeSandbox])
  // The side on screen now, for answers that land after the switch moved.
  const current = useRef(env)
  useEffect(() => { current.current = env; setStatus(null) }, [env])

  const load = useCallback(async () => {
    if (!active) return
    setBusy(true)
    try {
      const s = await guard((api) => api.status(env))
      // An answer for a side no longer on screen (the switch moved while it was in flight) is dropped.
      if (s && (s.environment ?? 'production') === current.current) { setStatus(s); setError(null) }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }, [active, env, guard])

  useFocusEffect(useCallback(() => { void load() }, [load]))
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void load() })
    return () => sub.remove()
  }, [load])

  if (!ready) return <View style={styles.screen} />
  if (!active) return <Redirect href="/pair" />

  // Only numbers for the side on screen: a late answer for the other side is never shown under this label.
  const shown = status && (status.environment ?? 'production') === env ? status : null
  const h24 = formatBooked(shown?.booked?.h24 ?? [])
  const d30 = formatBooked(shown?.booked?.d30 ?? [])
  // "—" until the server has answered; "$0.00" only when it says nothing was booked.
  const none = shown ? '$0.00' : '—'

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={theme.colors.green} />}>
      <Text style={styles.logo}>RevTile</Text>
      <Small>{active.name}{env === 'sandbox' ? ' · sandbox' : ''}</Small>
      {/* The switch, and the volcano to its right (owner, 2026-12-14); the volcano stays when there is no switch. */}
      <View style={styles.switch}>
        {active.includeSandbox ? (
          <>
            <Button title="Production" tone={env === 'production' ? 'green' : 'soft'} onPress={() => setEnv('production')} />
            <Button title="Sandbox" tone={env === 'sandbox' ? 'green' : 'soft'} onPress={() => setEnv('sandbox')} />
          </>
        ) : null}
        <View style={styles.volcano}><Volcano /></View>
      </View>
      {error ? <Small tone="bad">{error}</Small> : null}

      {/* One dinosaur goes straight for the money; the others mostly wander (owner, 2026-12-14). */}
      <ChompTile label="Booked, 24 h" value={h24.main ?? none} others={h24.others} kind="stego" temperament="eager" />
      <ChompTile label="Booked, 30 days" value={d30.main ?? none} others={d30.others} kind="raptor" temperament="wanderer" />

      <Tile label="Paying">
        <Big>{formatCount(n(shown, 'paying'))}</Big>
        <Small>App Store {formatCount(n(shown, 'paying_apple'))} · Play {formatCount(n(shown, 'paying_play'))} · Stripe {formatCount(n(shown, 'paying_stripe'))}</Small>
      </Tile>
      <Tile label="New subscribers">
        <Big>{formatCount(n(shown, 'new_24h'))}</Big>
        <Small>{formatCount(n(shown, 'new_5h'))} in 5 h · {formatCount(n(shown, 'new_12h'))} in 12 h · {formatCount(n(shown, 'new_24h'))} in 24 h</Small>
      </Tile>
      {/* A head count: the triceratops has nothing to eat here and only wanders. */}
      <ChompTile label="Trials in flight" value={formatCount(n(shown, 'trials_active'))} others={[`${formatCount(n(shown, 'trials_end_7d'))} end within 7 days`]} kind="trike" edible={false} />

      <Button title="Sales" onPress={() => router.push('/feed')} />
      <Button title="Who" onPress={() => router.push('/who')} />
      <Button title="Settings" tone="soft" onPress={() => router.push('/settings')} />
      <Small>Booked is the sticker price, before the store's cut and tax.</Small>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  logo: { color: theme.colors.green, fontFamily: theme.font, fontSize: 34, fontWeight: '900', letterSpacing: 2 },
  switch: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: -40, marginBottom: 10 },
  volcano: { marginLeft: 'auto', marginBottom: 10 },
})
