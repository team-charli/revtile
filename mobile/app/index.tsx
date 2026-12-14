/** Home: the dashboard's live numbers for the active server, the dinosaurs on the money. */
import { Redirect, router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { ChompTile } from '../src/components/ChompTile'
import { Big, Button, Small, Tile } from '../src/components/ui'
import type { Environment, Status } from '../src/lib/api'
import { formatBooked, formatCount } from '../src/lib/format'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

const n = (s: Status | null, k: string): number | null => (s && typeof s[k] === 'number' ? (s[k] as number) : null)

export default function Home() {
  const { ready, active, guard } = useRevTile()
  const [env, setEnv] = useState<Environment>(() => (active?.demo ? 'sandbox' : 'production'))
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setEnv(active?.demo ? 'sandbox' : 'production'); setStatus(null) }, [active?.id, active?.demo])

  const load = useCallback(async () => {
    if (!active) return
    setBusy(true)
    try {
      const s = await guard((api) => api.status(env))
      // An answer for the other side (the switch moved while it was in flight) is dropped.
      if (s && (s.environment ?? 'production') === env) { setStatus(s); setError(null) }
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

  const h24 = formatBooked(status?.booked?.h24 ?? [])
  const d30 = formatBooked(status?.booked?.d30 ?? [])
  // "—" until the server has answered; "$0.00" only when it says nothing was booked.
  const none = status ? '$0.00' : '—'

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={theme.colors.green} />}>
      <Text style={styles.logo}>RevTile</Text>
      <Small>{active.name}{env === 'sandbox' ? ' · sandbox' : ''}</Small>
      {active.includeSandbox ? (
        <View style={styles.switch}>
          <Button title="Production" tone={env === 'production' ? 'green' : 'soft'} onPress={() => setEnv('production')} />
          <Button title="Sandbox" tone={env === 'sandbox' ? 'green' : 'soft'} onPress={() => setEnv('sandbox')} />
        </View>
      ) : null}
      {error ? <Small tone="bad">{error}</Small> : null}

      <ChompTile label="Booked, 24 h" value={h24.main ?? none} others={h24.others} kind="stego" />
      <ChompTile label="Booked, 30 days" value={d30.main ?? none} others={d30.others} kind="raptor" />

      <Tile label="Paying">
        <Big>{formatCount(n(status, 'paying'))}</Big>
        <Small>App Store {formatCount(n(status, 'paying_apple'))} · Play {formatCount(n(status, 'paying_play'))} · Stripe {formatCount(n(status, 'paying_stripe'))}</Small>
      </Tile>
      <Tile label="New subscribers">
        <Big>{formatCount(n(status, 'new_24h'))}</Big>
        <Small>{formatCount(n(status, 'new_5h'))} in 5 h · {formatCount(n(status, 'new_12h'))} in 12 h · {formatCount(n(status, 'new_24h'))} in 24 h</Small>
      </Tile>
      <Tile label="Trials in flight">
        <Big>{formatCount(n(status, 'trials_active'))}</Big>
        <Small>{formatCount(n(status, 'trials_end_7d'))} end within 7 days</Small>
      </Tile>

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
  switch: { flexDirection: 'row', gap: 8, marginTop: 10 },
})
