/** Sales: every event, newest first, scrolling back in time. */
import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { Small } from '../src/components/ui'
import type { FeedEvent } from '../src/lib/api'
import { formatMoney, relTime, STORE_NAMES } from '../src/lib/format'
import { useRevTile } from '../src/state'
import { theme } from '../src/theme'

const LABELS: Record<string, string> = {
  started: 'New subscriber', trial_started: 'Trial started', converted: 'Trial converted', renewed: 'Renewal',
  canceled: 'Auto-renew off', uncanceled: 'Auto-renew on', billing_issue: 'Billing problem', recovered: 'Billing recovered',
  expired: 'Expired', refunded: 'Refund',
}

export default function Feed() {
  const { guard, active } = useRevTile()
  const [items, setItems] = useState<FeedEvent[]>([])
  const [next, setNext] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (before?: string) => {
    setBusy(true)
    try {
      const page = await guard((api) => api.events(before))
      if (page) {
        setItems((cur) => (before ? [...cur, ...page.items] : page.items))
        setNext(page.nextBefore)
        setError(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }, [guard])

  useEffect(() => { void load() }, [load, active?.id])
  const now = Date.now()

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(e) => e.id}
      refreshControl={<RefreshControl refreshing={busy && !items.length} onRefresh={() => load()} tintColor={theme.colors.green} />}
      onEndReachedThreshold={0.5}
      onEndReached={() => { if (next && !busy) void load(next) }}
      ListHeaderComponent={error ? <Small tone="bad">{error}</Small> : null}
      ListEmptyComponent={busy ? null : <Small>No sales yet. They land here, and on your lock screen.</Small>}
      renderItem={({ item: e }) => (
        <Pressable
          style={styles.row}
          disabled={!e.userId}
          onPress={() => { if (e.userId) router.push({ pathname: '/who', params: { id: e.userId } }) }}
          accessibilityHint={e.userId ? 'Opens this user' : undefined}
        >
          <View style={styles.line}>
            <Text style={styles.type}>{LABELS[e.type] ?? e.type}{e.environment === 'sandbox' ? ' · sandbox' : ''}</Text>
            <Text style={styles.price}>{e.priceMicros !== null && e.currency ? formatMoney(e.priceMicros, e.currency) : ''}</Text>
          </View>
          <Small>{e.productName || e.productId} · {STORE_NAMES[e.store] ?? e.store} · {relTime(e.occurredAt, now)}</Small>
          {e.userId ? <Small tone="green">{e.userId} ›</Small> : null}
        </Pressable>
      )}
    />
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 16 },
  row: { borderBottomColor: theme.colors.greenDark, borderBottomWidth: 2, paddingVertical: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  type: { color: theme.colors.text, fontFamily: theme.font, fontSize: 15, fontWeight: '700' },
  price: { color: theme.colors.green, fontFamily: theme.font, fontSize: 15, fontWeight: '700' },
})
