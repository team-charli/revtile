/** Notification permission, the Expo push token, and telling the server. Never throws. */
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import type { DeviceApi } from './api'
import type { Server } from './servers'

export type PushState = 'on' | 'denied' | 'unavailable'

export async function registerForPush(api: DeviceApi, server: Server): Promise<PushState> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Sales', importance: Notifications.AndroidImportance.MAX })
    }
    let perm = await Notifications.getPermissionsAsync()
    if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync()
    if (!perm.granted) {
      await api.setPush({ pushToken: null, notifyTypes: server.notifyTypes, includeSandbox: server.includeSandbox })
      return 'denied'
    }
    const extra = Constants.expoConfig?.extra
    const eas = extra && typeof extra === 'object' && 'eas' in extra ? (extra.eas as { projectId?: unknown }) : undefined
    const projectId = typeof eas?.projectId === 'string' ? eas.projectId : undefined
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : {})).data
    await api.setPush({ pushToken: token, notifyTypes: server.notifyTypes, includeSandbox: server.includeSandbox })
    return 'on'
  } catch (err) {
    console.warn('revtile: push registration failed', err)
    return 'unavailable'
  }
}
