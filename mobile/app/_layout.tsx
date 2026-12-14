import * as Notifications from 'expo-notifications'
import { type ErrorBoundaryProps, router, Stack } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { Button } from '../src/components/ui'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { reportDelivered, StateProvider } from '../src/state'
import { theme } from '../src/theme'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

/** A screen that throws shows this instead of closing the app. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingTop: 80 }}>
      <Text style={{ color: theme.colors.green, fontFamily: theme.font, fontSize: 24, fontWeight: '900', marginBottom: 12 }}>A dinosaur tripped.</Text>
      <Text style={{ color: theme.colors.text, fontFamily: theme.font, fontSize: 14, marginBottom: 20 }}>{error.message}</Text>
      <Button title="Try again" onPress={() => void retry()} />
    </ScrollView>
  )
}

export default function Layout() {
  useEffect(() => {
    // A notification that reached this phone, shown while the app is open or tapped, is reported to
    // the RevTile that sent it: setup's proof that notifications arrive.
    const tapped = Notifications.addNotificationResponseReceivedListener((r) => {
      void reportDelivered(r.notification.request.content.data)
      router.push('/feed')
    })
    const shown = Notifications.addNotificationReceivedListener((n) => { void reportDelivered(n.request.content.data) })
    return () => { tapped.remove(); shown.remove() }
  }, [])
  return (
    <StateProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bg },
          headerTintColor: theme.colors.green,
          headerTitleStyle: { fontFamily: theme.font, fontWeight: '700' },
          contentStyle: { backgroundColor: theme.colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'RevTile', headerShown: false }} />
        <Stack.Screen name="feed" options={{ title: 'Sales' }} />
        <Stack.Screen name="who" options={{ title: 'Who' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="pair" options={{ title: 'Pair' }} />
      </Stack>
    </StateProvider>
  )
}
