/**
 * Notification permission, the Expo push token, and telling the server. Called at pairing (it may
 * ask for permission), on every launch and whenever Expo rotates the token (it never asks then),
 * and from Settings (strict: a failure is reported, so the switch can go back). The built-in
 * demo only asks for permission, for its local test notification.
 */
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { type RevTileApi, Unpaired } from './api'
import type { Server } from './servers'

export type PushState = 'on' | 'denied' | 'unavailable'

export async function registerForPush(api: RevTileApi, server: Server, o: { prompt?: boolean; strict?: boolean } = {}): Promise<PushState> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Sales', importance: Notifications.AndroidImportance.MAX })
    }
    let perm = await Notifications.getPermissionsAsync()
    if (!perm.granted && perm.canAskAgain && o.prompt) perm = await Notifications.requestPermissionsAsync()
    if (!perm.granted) {
      await api.setPush({ pushToken: null, notifyTypes: server.notifyTypes, includeSandbox: server.includeSandbox })
      return 'denied'
    }
    // The built-in demo's notifications are local: no Expo token, nothing sent anywhere.
    if (server.demo) return 'on'
    const extra = Constants.expoConfig?.extra
    const eas = extra && typeof extra === 'object' && 'eas' in extra ? (extra.eas as { projectId?: unknown }) : undefined
    const projectId = typeof eas?.projectId === 'string' ? eas.projectId : undefined
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : {})).data
    await api.setPush({ pushToken: token, notifyTypes: server.notifyTypes, includeSandbox: server.includeSandbox })
    return 'on'
  } catch (err) {
    if (err instanceof Unpaired || o.strict) throw err
    console.warn('revtile: push registration failed', err)
    return 'unavailable'
  }
}
