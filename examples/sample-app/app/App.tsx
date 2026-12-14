/**
 * RevTile's sample app: one subscription, end to end.
 *
 * Sign in (a stand-in for your auth) → the backend gives this user's account token → buy with it →
 * the backend verifies with RevTile for this user → finish the transaction → the Pro screen asks the
 * backend, which asks RevTile for `access`. Restore sends what the store already holds through the
 * same path. The app never holds RevTile's token and never decides access on its own.
 */
import Constants from 'expo-constants'
import {
  type Purchase, ErrorCode, endConnection, fetchProducts, finishTransaction,
  getAvailablePurchases, initConnection, purchaseErrorListener, purchaseUpdatedListener, requestPurchase,
} from 'expo-iap'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

const SKU = 'sample_pro_monthly'
const extra = Constants.expoConfig?.extra
const BACKEND = typeof extra?.backendUrl === 'string' ? extra.backendUrl.replace(/\/+$/, '') : ''

type Access = { access: boolean; productId?: string | null; until?: string | null; environment?: string | null }

export default function App() {
  const [session, setSession] = useState<string | null>(null)
  const [user, setUser] = useState<string | null>(null)
  const [accountToken, setAccountToken] = useState<string | null>(null)
  const [price, setPrice] = useState<string | null>(null)
  const [access, setAccess] = useState<Access | null>(null)
  const [pro, setPro] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const sessionRef = useRef<string | null>(null)
  sessionRef.current = session

  const call = useCallback(async (path: string, init: { method?: string; body?: unknown } = {}) => {
    const res = await fetch(`${BACKEND}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(sessionRef.current ? { Authorization: `Bearer ${sessionRef.current}` } : {}) },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    })
    return { status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, unknown> }
  }, [])

  const refresh = useCallback(async () => {
    const a = await call('/me/access')
    if (a.status === 200) setAccess(a.body as Access)
    const p = await call('/me/pro')
    setPro(p.status === 200 && typeof p.body.pro === 'string' ? p.body.pro : null)
  }, [call])

  /** Every purchase the store reports goes to the backend first; finish only after RevTile has it. */
  const deliver = useCallback(async (purchase: Purchase) => {
    if (purchase.purchaseState === 'pending') { setNote('Waiting for approval (Ask to Buy or a pending payment). Nothing is unlocked yet.'); return }
    const token = purchase.purchaseToken
    if (!token) { setNote('The store gave no purchase token.'); return }
    const path = Platform.OS === 'ios' ? '/me/purchases/apple' : '/me/purchases/google'
    const body = Platform.OS === 'ios' ? { signedTransaction: token } : { purchaseToken: token }
    const r = await call(path, { method: 'POST', body })
    if (r.status === 409) {
      setNote('This subscription belongs to another account. Sign in as the account that bought it.')
      await finishTransaction({ purchase, isConsumable: false })
      return
    }
    if (r.status !== 200) { setNote(`Couldn't verify the purchase (${r.status}). It will be tried again on the next launch.`); return }
    await finishTransaction({ purchase, isConsumable: false })
    setNote(null)
    await refresh()
  }, [call, refresh])

  useEffect(() => {
    const ok = purchaseUpdatedListener((p) => { void deliver(p) })
    const bad = purchaseErrorListener((e) => {
      setNote(e.code === ErrorCode.UserCancelled ? 'Purchase cancelled.' : `Purchase failed: ${e.message}`)
      setBusy(false)
    })
    return () => { ok.remove(); bad.remove(); void endConnection() }
  }, [deliver])

  const signIn = async (name: string) => {
    setNote(null)
    const s = await call('/session', { method: 'POST', body: { user: name } })
    if (s.status !== 200 || typeof s.body.session !== 'string') { setNote('Sign-in failed. Is the sample backend running?'); return }
    sessionRef.current = s.body.session
    setSession(s.body.session)
    setUser(name)
    const t = await call('/me/account-token')
    setAccountToken(typeof t.body.appAccountToken === 'string' ? t.body.appAccountToken : null)
    await initConnection()
    const products = await fetchProducts({ skus: [SKU], type: 'subs' })
    const product = products?.find((p) => p.id === SKU)
    setPrice(product ? product.displayPrice : null)
    // Anything bought earlier on this device and not yet delivered.
    for (const p of await getAvailablePurchases()) await deliver(p)
    await refresh()
  }

  const buy = async () => {
    if (!accountToken) return
    setBusy(true)
    setNote(null)
    try {
      await requestPurchase({
        type: 'subs',
        request: {
          apple: { sku: SKU, appAccountToken: accountToken },
          google: { skus: [SKU], obfuscatedAccountId: accountToken },
        },
      })
    } finally {
      setBusy(false)
    }
  }

  const restore = async () => {
    setNote('Restoring…')
    const owned = await getAvailablePurchases()
    if (!owned.length) { setNote('Nothing to restore on this store account.'); return }
    for (const p of owned) await deliver(p)
  }

  const signOut = () => {
    sessionRef.current = null
    setSession(null); setUser(null); setAccountToken(null); setAccess(null); setPro(null); setNote(null)
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <StatusBar style="light" />
      <Text style={styles.title}>RevTile Sample</Text>
      {!session ? (
        <>
          <Text style={styles.text}>Sign in as a test user.</Text>
          <Btn title="Alice" onPress={() => void signIn('alice')} />
          <Btn title="Bob" onPress={() => void signIn('bob')} />
        </>
      ) : (
        <>
          <Text style={styles.text}>Signed in as {user}.</Text>
          <View style={styles.box}>
            <Text style={styles.label}>Pro</Text>
            <Text style={styles.big}>{pro ?? '🔒 Locked'}</Text>
            {access?.access ? <Text style={styles.small}>{access.productId} · {access.environment} · until {access.until?.slice(0, 10)}</Text> : null}
          </View>
          {!access?.access ? <Btn title={busy ? 'Opening the store…' : `Subscribe${price ? ` · ${price}/month` : ''}`} onPress={() => void buy()} /> : null}
          <Btn title="Restore purchases" onPress={() => void restore()} />
          <Btn title="Check again" onPress={() => void refresh()} />
          <Btn title="Sign out" onPress={signOut} />
        </>
      )}
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </ScrollView>
  )
}

function Btn({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable style={styles.btn} onPress={onPress} accessibilityRole="button"><Text style={styles.btnText}>{title}</Text></Pressable>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  content: { padding: 24, paddingTop: 80 },
  title: { color: '#2bff3c', fontSize: 32, fontWeight: '900', marginBottom: 16 },
  text: { color: '#e8e8e8', fontSize: 16, marginBottom: 12 },
  box: { borderColor: '#2bff3c', borderWidth: 3, padding: 16, marginVertical: 12 },
  label: { color: '#9a9a9a', fontSize: 13, letterSpacing: 1 },
  big: { color: '#fff', fontSize: 26, fontWeight: '800', marginVertical: 6 },
  small: { color: '#9a9a9a', fontSize: 13 },
  btn: { borderColor: '#2bff3c', borderWidth: 3, padding: 14, marginVertical: 6, alignItems: 'center' },
  btnText: { color: '#2bff3c', fontWeight: '800', fontSize: 15 },
  note: { color: '#ffcc66', fontSize: 14, marginTop: 14 },
})
