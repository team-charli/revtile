import type { ExpoConfig } from 'expo/config'

/** BACKEND_URL: where the sample backend answers (a public HTTPS address for TestFlight builds). */
export default (): ExpoConfig => ({
  name: 'RevTile Sample',
  slug: 'revtile-sample',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  ios: {
    bundleIdentifier: 'chat.charli.revtile.sample',
    supportsTablet: false,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: { package: 'chat.charli.revtile.sample' },
  plugins: ['expo-iap'],
  extra: {
    backendUrl: process.env.BACKEND_URL ?? 'http://localhost:8788',
    ...(process.env.EAS_PROJECT_ID ? { eas: { projectId: process.env.EAS_PROJECT_ID } } : {}),
  },
  owner: process.env.EXPO_OWNER ?? 'charli_expo',
})
