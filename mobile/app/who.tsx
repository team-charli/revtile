/** Who: one user's entitlement and history. */
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, TextInput } from 'react-native'
import { Big, Button, Small, Tile } from '../src/components/ui'
import type { UserAnswer } from '../src/lib/api'
import { EVENT_NAMES, formatDay, relTime, STORE_NAMES } from '../src/lib/format'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

export default function Who() {
  const { guard } = useRevTile()
  const params = useLocalSearchParams<{ id?: string }>()
  const [id, setId] = useState(params.id ?? '')
  const [answer, setAnswer] = useState<(UserAnswer & { id: string }) | null>(null)
  const [error, setError] = useState<string | null>(null)

  const look = async (which = id) => {
    if (!which.trim()) return
    try {
      const a = await guard((api) => api.user(which.trim()))
      if (a) { setAnswer({ ...a, id: which.trim() }); setError(null) }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (params.id) { setId(params.id); void look(params.id) } }, [params.id])
  const now = Date.now()
  const ent = answer?.entitlement
  // The product's display name, where any of this user's events carries one.
  const nameOf = (productId: string | null) => answer?.events.find((e) => e.productId === productId && e.productName)?.productName ?? productId

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput
        style={styles.input} value={id} onChangeText={setId} onSubmitEditing={() => void look()} placeholder="user id" placeholderTextColor={theme.colors.soft}
        autoCapitalize="none" autoCorrect={false} returnKeyType="search" accessibilityLabel="User id"
      />
      <Button title="Look up" onPress={() => void look()} />
      {error ? <Small tone="bad">{error}</Small> : null}
      {answer && ent ? (
        <>
          <Tile label={answer.id}>
            <Big>{ent.paying ? 'Paying' : 'Not paying'}</Big>
            {ent.paying ? <Small tone="green">{STORE_NAMES[ent.store ?? ''] ?? ent.store} · {nameOf(ent.productId)} · until {formatDay(ent.until)}</Small> : null}
            {!answer.subscriptions.length ? <Small>RevTile has no subscription for this user id.</Small> : null}
          </Tile>
          {answer.events.map((e) => (
            <Small key={e.id}>{EVENT_NAMES[e.type] ?? e.type} · {e.productName || e.productId} · {STORE_NAMES[e.store] ?? e.store}{e.environment === 'sandbox' ? ' · sandbox' : ''} · {relTime(e.occurredAt, now)}</Small>
          ))}
        </>
      ) : null}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  input: { borderColor: theme.colors.green, borderWidth: 3, color: theme.colors.text, fontFamily: theme.font, fontSize: 16, padding: 12, marginBottom: 10 },
})
