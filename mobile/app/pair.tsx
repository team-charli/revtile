/**
 * Pair: scan the code `revtile phone` shows, paste its link, or open a revtile:// link; or see
 * the demo, which runs on this phone with sample data and calls no server. A scanned or linked
 * pairing is confirmed first, naming the server, so no page or code can pair this phone with a
 * server you did not choose.
 */
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Button, Small } from '../src/components/ui'
import { AGENTS, type Agent, handoffUrl, setupPrompt } from '../src/lib/handoff'
import { parsePairUrl, type PairTarget } from '../src/lib/pair'
import { LINKS } from '../src/links'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

const hostOf = (url: string): string => { try { return new URL(url).host } catch { return url } }

export default function Pair() {
  const params = useLocalSearchParams<{ u?: string; t?: string; n?: string }>()
  const { pair, pairDemo } = useRevTile()
  const [perm, ask] = useCameraPermissions()
  const [scanning, setScanning] = useState(false)
  const [paste, setPaste] = useState('')
  const [pending, setPending] = useState<PairTarget | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState<null | 'demo' | 'pair'>(null)
  const [picking, setPicking] = useState(false)
  const done = useRef(false)

  const go = async (target: PairTarget | 'demo') => {
    if (done.current) return
    done.current = true
    setBusy(target === 'demo' ? 'demo' : 'pair')
    setNote(null)
    try {
      await (target === 'demo' ? pairDemo() : pair(target))
      router.replace('/')
    } catch (err) {
      done.current = false
      setNote(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  /** "Set up RevTile": the user's own coding agent does the setup. Prefilled where the agent documents
   *  a link for it; otherwise the prompt goes to the clipboard and the agent opens for pasting. */
  const handOff = async (agent: Agent) => {
    const prompt = setupPrompt()
    try {
      if (agent.opens === 'paste') {
        await Clipboard.setStringAsync(prompt)
        setNote(`The setup prompt is copied. Paste it into ${agent.name}.`)
      }
      await Linking.openURL(handoffUrl(agent, prompt))
    } catch {
      setNote(`Couldn't open ${agent.name}. Is it installed?`)
    }
  }

  /** A scanned code or a link: ask first. */
  const offer = (raw: string) => {
    const t = parsePairUrl(raw)
    if (!t) { setNote('That is not a RevTile pairing code.'); return }
    setScanning(false)
    setPending(t)
  }

  useEffect(() => {
    if (params.u && params.t) {
      const q = new URLSearchParams({ u: params.u, t: params.t, ...(params.n ? { n: params.n } : {}) })
      offer(`revtile://pair?${q.toString()}`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.u, params.t])

  if (pending) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.how}>Pair this phone with the RevTile server at</Text>
        <Text style={styles.host}>{hostOf(pending.url)}</Text>
        <Small>It will show this server's numbers and can send this phone sale notifications. Only pair with a server you run.</Small>
        <View style={{ height: 16 }} />
        <Button title={busy === 'pair' ? 'Pairing…' : 'Pair'} disabled={busy !== null} onPress={() => void go(pending)} />
        <Button title="Cancel" tone="soft" disabled={busy !== null} onPress={() => setPending(null)} />
        {note ? <Small tone="bad">{note}</Small> : null}
      </ScrollView>
    )
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.logo}>RevTile</Text>
      <Small>Only dinosaurs stand between you and your money.</Small>
      <Text style={styles.how}>
        RevTile is a free, open-source subscription tracker you run on your own accounts. This app shows your RevTile's numbers and puts every sale on your lock screen.
      </Text>
      <Button title="Set up RevTile" disabled={busy !== null} onPress={() => setPicking((v) => !v)} />
      {picking ? (
        <View style={styles.agents}>
          <Small>Your coding agent sets it all up on your own accounts. Pick the one you use:</Small>
          {AGENTS.map((a) => (
            <Button key={a.id} title={a.opens === 'prefill' ? a.name : `${a.name} (open and paste)`} tone="soft" onPress={() => void handOff(a)} />
          ))}
        </View>
      ) : null}
      <Button title="See the demo" tone="soft" disabled={busy !== null} onPress={() => void go('demo')} />
      {busy === 'demo' ? <ActivityIndicator color={theme.colors.green} style={{ marginBottom: 10 }} /> : null}
      <Text style={styles.how}>Have your own RevTile? On your computer, run <Text style={styles.code}>revtile phone</Text>, then scan the code it shows.</Text>
      {scanning && perm?.granted ? (
        <View style={styles.camera}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => offer(data)} />
        </View>
      ) : (
        <Button title="Scan the code" tone="soft" disabled={busy !== null} onPress={async () => {
          const p = perm?.granted ? perm : await ask()
          if (p.granted) setScanning(true)
          else setNote('RevTile needs the camera only to scan the code. You can paste the link instead.')
        }} />
      )}
      <TextInput
        style={styles.input} value={paste} onChangeText={setPaste} placeholder="or paste the revtile://pair link" placeholderTextColor={theme.colors.soft}
        autoCapitalize="none" autoCorrect={false} accessibilityLabel="Pairing link"
      />
      <Button title="Pair" tone="soft" disabled={busy !== null || !paste.trim()} onPress={() => offer(paste)} />
      {note ? <Small tone="bad">{note}</Small> : null}
      <Button title="What is RevTile?" tone="soft" onPress={() => void Linking.openURL(LINKS.site)} />
      <Button title="Privacy policy" tone="soft" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Small>No account. Paired with your own server, this app talks to it, and notifications come through Expo and Apple or Google. The demo runs on this phone with sample data and talks to no server.</Small>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  logo: { color: theme.colors.green, fontFamily: theme.font, fontSize: 40, fontWeight: '900', letterSpacing: 2, marginTop: 8 },
  how: { color: theme.colors.text, fontFamily: theme.font, fontSize: 15, marginVertical: 14, lineHeight: 22 },
  host: { color: theme.colors.green, fontFamily: theme.font, fontSize: 20, fontWeight: '700', marginBottom: 10 },
  code: { color: theme.colors.green },
  agents: { marginBottom: 12 },
  camera: { height: 300, borderColor: theme.colors.green, borderWidth: 3, marginBottom: 12, overflow: 'hidden' },
  input: { borderColor: theme.colors.green, borderWidth: 3, color: theme.colors.text, fontFamily: theme.font, fontSize: 14, padding: 12, marginVertical: 10 },
})
