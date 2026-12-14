/** Settings: which server, which sales notify, sandbox, a test notification, unpair. */
import { router } from 'expo-router'
import { LINKS } from '../src/links'
import { useState } from 'react'
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { notificationsAllowed } from '../src/state'
import { Button, Small, Tile } from '../src/components/ui'
import { EVENT_TYPES, type EventType } from '../src/lib/api'
import { EVENT_NAMES } from '../src/lib/format'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'


export default function Settings() {
  const { servers, active, setActive, update, forget, guard } = useRevTile()
  const [note, setNote] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false)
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
  // The phone's own switch first: with notifications off nothing can arrive, so say so plainly.
  const test = async () => {
    if (!(await notificationsAllowed().catch(() => false))) {
      setBlocked(true)
      setNote('Notifications are off for RevTile. Turn them on in Settings, then try again.')
      return
    }
    setBlocked(false)
    try {
      const r = await guard((api) => api.test())
      setNote(r ? (r.ok ? 'Sent. It should land in a moment.' : r.error ?? 'Not sent.') : null)
    } catch {
      setNote("Couldn't send the test. Try again in a moment.")
    }
  }
  const unpair = async () => {
    const { name, demo, id } = active
    const reached = await guard((api) => api.unpair()).then(() => true, () => false)
    await forget(id)
    // Unpairing is how a user withdraws: if the server never heard it, say so rather than pretend.
    if (!reached && !demo) {
      Alert.alert(`${name} still has this phone`, `This phone forgot ${name}, but couldn't reach it. Remove the phone there with "revtile phone revoke", or turn notifications off for RevTile in Settings.`)
    }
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
            <Text style={styles.rowText}>{EVENT_NAMES[t]}</Text>
            <Switch value={active.notifyTypes.includes(t)} onValueChange={(on) => void toggle(t, on)} trackColor={{ true: theme.colors.greenDark, false: '#333' }} thumbColor={theme.colors.green} accessibilityLabel={EVENT_NAMES[t]} />
          </View>
        ))}
        <View style={styles.row}>
          <Text style={styles.rowText}>Sandbox too</Text>
          <Switch value={active.includeSandbox} onValueChange={(on) => void save(() => ({ includeSandbox: on }))} trackColor={{ true: theme.colors.greenDark, false: '#333' }} thumbColor={theme.colors.green} accessibilityLabel="Sandbox too" />
        </View>
        <Button title="Send a test notification" onPress={test} />
        {note ? <Small>{note}</Small> : null}
        {blocked ? <Button title="Open Settings" tone="soft" onPress={() => void Linking.openSettings()} /> : null}
      </Tile>
      <Button title={`Unpair ${active.name}`} tone="bad" onPress={unpair} />
      <Button title="Help" tone="soft" onPress={() => void Linking.openURL(LINKS.help)} />
      <Button title="Privacy policy" tone="soft" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Small>This phone talks to the RevTile servers you pair it with. Notifications reach it through Expo and Apple or Google. The demo runs on this phone with sample data; its test notification never leaves the phone.</Small>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowText: { color: theme.colors.text, fontFamily: theme.font, fontSize: 14 },
})
