/** The dashboard's 8-bit look: pure black, slime green, pixel borders, the dashboard's palette. */
import { Platform } from 'react-native'
import { COLORS } from './art/sprites.generated'

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' })

export const theme = {
  colors: {
    bg: '#000000',
    card: '#000000',
    green: COLORS.G ?? '#2bff3c',
    greenDark: COLORS.g ?? '#109a24',
    orange: COLORS.O ?? '#ff8a1f',
    purple: COLORS.P ?? '#b65cff',
    teal: COLORS.T ?? '#19d3b5',
    text: '#ffffff',
    soft: '#a9a9a9',
    bad: '#ff4d4d',
  },
  tilePad: 14,
  font: mono,
  card: { backgroundColor: '#000000', borderColor: COLORS.G ?? '#2bff3c', borderWidth: 3, padding: 14, marginBottom: 12 },
  label: { color: '#a9a9a9', fontFamily: mono, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase' as const },
  big: { color: '#ffffff', fontFamily: mono, fontSize: 38, fontWeight: '700' as const },
  small: { color: '#a9a9a9', fontFamily: mono, fontSize: 12 },
} as const
