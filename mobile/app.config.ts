/**
 * RevTile for iPhone and Android. One build, published by Charli Family Corporation for Raptor,
 * Triceratops and Brontosaurus owners; a Trilobite Mode owner builds their own copy by setting
 * REVTILE_BUNDLE_ID, EAS_PROJECT_ID and EXPO_OWNER (docs/trilobite.md). The app is called RevTile
 * in every build.
 *
 * Review lessons from charli-mobile are encoded here: export compliance answered, a privacy
 * manifest that collects nothing, iPhone only (the iPad runs it in compatibility mode), no
 * advertising id on Android, and only the camera and notification permissions.
 */
import { existsSync } from 'node:fs'
import type { ExpoConfig } from 'expo/config'

const BUNDLE_ID = process.env.REVTILE_BUNDLE_ID ?? 'chat.charli.revtile'
/** RevTile's Expo project (charli_expo); a Trilobite build sets its own. */
const PROJECT_ID = process.env.EAS_PROJECT_ID ?? (process.env.EXPO_OWNER ? undefined : '76962892-eb07-480e-a8d6-a951ab695005')
const OWNER = process.env.EXPO_OWNER ?? 'charli_expo'
/** The proof server's demo pairing (POST /demo/pair); a Trilobite build may point at its own or none. */
const DEMO_URL = process.env.REVTILE_DEMO_URL ?? 'https://revtile-proof.zach-greco.workers.dev'
/** Firebase's Android app config, for FCM. Not a secret, but each owner's own: kept out of git. */
const GOOGLE_SERVICES = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'

const CAMERA_WHY = 'RevTile uses the camera only to scan the pairing code from your own RevTile server.'

export default (): ExpoConfig => ({
  name: 'RevTile',
  slug: 'revtile',
  owner: OWNER,
  scheme: 'revtile',
  version: '1.3.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#000000',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    icon: { light: './assets/icon.png', dark: './assets/icon-dark.png' },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSCameraUsageDescription: CAMERA_WHY,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      // The push token (via Expo, and kept by the demo server for demo pairings): a device id,
      // not linked to the person, never used for tracking, only to deliver notifications.
      NSPrivacyCollectedDataTypes: [
        {
          NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeDeviceID',
          NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
        },
      ],
      // Every required-reason category the app and its prebuilt Expo modules use, declared here
      // so the app's manifest never depends on pod-install aggregation (ExpoFileSystem ships
      // prebuilt and its own manifest is not merged).
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1', '0A2A.1', '3B52.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1', '85F4.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
      ],
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      monochromeImage: './assets/adaptive-icon-monochrome.png',
      backgroundColor: '#000000',
    },
    permissions: ['android.permission.CAMERA', 'android.permission.POST_NOTIFICATIONS'],
    blockedPermissions: ['com.google.android.gms.permission.AD_ID', 'android.permission.RECORD_AUDIO'],
    ...(existsSync(GOOGLE_SERVICES) ? { googleServicesFile: GOOGLE_SERVICES } : {}),
  },
  plugins: [
    'expo-router',
    ['expo-secure-store', { faceIDPermission: false }],
    'expo-font',
    ['expo-camera', { cameraPermission: CAMERA_WHY, microphonePermission: false, recordAudioAndroid: false }],
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#2bff3c' }],
    ['expo-splash-screen', { image: './assets/splash-icon.png', backgroundColor: '#000000', imageWidth: 200 }],
  ],
  experiments: { typedRoutes: true },
  extra: {
    demoUrl: DEMO_URL,
    ...(PROJECT_ID ? { eas: { projectId: PROJECT_ID } } : {}),
  },
})
