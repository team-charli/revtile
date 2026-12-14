/** Settings: which server, which sales notify, sandbox, a test notification, unpair. */
import { router } from 'expo-router'
import { LINKS } from '../src/links'
import { useState } from 'react'
import { Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { Button, Small, Tile } from '../src/components/ui'
import { EVENT_TYPES, type EventType } from '../src/lib/api'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

const NAMES: Record<EventType, string> = {
  started: 'New subscriber', trial_started: 'Trial started', converted: 'Trial converted', renewed: 'Renewal',
  canceled: 'Auto-renew off', uncanceled: 'Auto-renew back on', billing_issue: 'Billing problem', recovered: 'Billing recovered',
  expired: 'Expired', refunded: 'Refund',
}

export default function Settings() {
  const { servers, active, setActive, update, forget, guard } = useRevTile()
  const [note, setNote] = useState<string | null>(null)
  if (!active) return <View style={styles.screen} />

  const save = async (change: Parameters<typeof update>[1]) => {
    try {
      await update(active.id, change)
      setNote(null)
    } catch {
      setNote("Couldn't reach your RevTile, so nothing changed. Try again.")
    }
  }
  const toggle = (t: EventType, on: boolean) => save((cur) => {
    const types = on ? [...new Set([...cur.notifyTypes, t])] : cur.notifyTypes.filter((x) => x !== t)
    return { notifyTypes: EVENT_TYPES.filter((x) => types.includes(x)) }
  })
  const test = async () => {
    try {
      const r = await guard((api) => api.test())
      setNote(r ? (r.ok ? 'Sent. It should land in a moment.' : r.error ?? 'Not sent.') : null)
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err))
    }
  }
  const unpair = async () => {
    await guard((api) => api.unpair()).catch(() => null)
    await forget(active.id)
    router.replace('/')
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Tile label="Servers">
        {servers.map((s) => (
          <Button key={s.id} title={`${s.id === active.id ? '▶ ' : ''}${s.name}`} tone={s.id === active.id ? 'green' : 'soft'} onPress={() => setActive(s.id)} />
        ))}
        <Button title="Pair another server" tone="soft" onPress={() => router.push('/pair')} />
      </Tile>
      <Tile label={`Notifications from ${active.name}`}>
        {EVENT_TYPES.map((t) => (
          <View key={t} style={styles.row}>
            <Text style={styles.rowText}>{NAMES[t]}</Text>
            <Switch value={active.notifyTypes.includes(t)} onValueChange={(on) => void toggle(t, on)} trackColor={{ true: theme.colors.greenDark, false: '#333' }} thumbColor={theme.colors.green} accessibilityLabel={NAMES[t]} />
          </View>
        ))}
        <View style={styles.row}>
          <Text style={styles.rowText}>Sandbox too</Text>
          <Switch value={active.includeSandbox} onValueChange={(on) => void save(() => ({ includeSandbox: on }))} trackColor={{ true: theme.colors.greenDark, false: '#333' }} thumbColor={theme.colors.green} accessibilityLabel="Sandbox too" />
        </View>
        <Button title="Send a test notification" onPress={test} />
        {note ? <Small>{note}</Small> : null}
      </Tile>
      <Button title={`Unpair ${active.name}`} tone="bad" onPress={unpair} />
      <Button title="Help" tone="soft" onPress={() => void Linking.openURL(LINKS.help)} />
      <Button title="Privacy policy" tone="soft" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Small>This phone talks to the RevTile servers you pair it with. Notifications reach it through Expo and Apple or Google. The demo is run by Charli Family Corporation and keeps this phone's record until you unpair it, or 30 days after you stop using it.</Small>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowText: { color: theme.colors.text, fontFamily: theme.font, fontSize: 14 },
})
