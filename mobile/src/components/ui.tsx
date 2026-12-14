/** Small 8-bit pieces the screens share. */
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { theme } from '../theme'

export function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={theme.card}>
      <Text style={theme.label}>{label}</Text>
      {children}
    </View>
  )
}

export function Big({ children }: { children: ReactNode }) {
  return <Text style={[theme.big, { marginTop: 6 }]}>{children}</Text>
}

export function Small({ children, tone = 'soft' }: { children: ReactNode; tone?: 'soft' | 'bad' | 'green' }) {
  const color = tone === 'bad' ? theme.colors.bad : tone === 'green' ? theme.colors.green : theme.colors.soft
  return <Text style={[theme.small, { color, marginTop: 4 }]}>{children}</Text>
}

export function Button({ title, onPress, tone = 'green', disabled = false }: { title: string; onPress: () => void; tone?: 'green' | 'bad' | 'soft'; disabled?: boolean }) {
  const color = tone === 'bad' ? theme.colors.bad : tone === 'soft' ? theme.colors.soft : theme.colors.green
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, { borderColor: color, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
      <Text style={[styles.buttonText, { color }]}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { borderWidth: 3, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10, alignItems: 'center' },
  buttonText: { fontFamily: theme.font, fontSize: 15, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
})
