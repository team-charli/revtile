/**
 * Sale notifications. Every new change recordChange writes reaches the phones
 * paired with this server that asked for its event type, through Expo's push
 * service (https://docs.expo.dev/push-notifications/sending-notifications/),
 * which hands them to Apple or Google. Runs in waitUntil and never throws: a
 * failed push is written on the device (last_push_error) and the store's
 * notification is answered as it would be without phones.
 */
import { notificationFor } from './copy'
import { type DeviceRow, pushTargets, recordPushResult } from './devices'
import type { Env } from './env'
import { productName } from './products'
import type { EventInput, Subscription } from './types'

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'
const BATCH = 100

interface Message {
  to: string
  title: string
  body: string
  sound: 'default'
  data: { revtileDevice: string }
}

type Ticket = { status: 'ok' } | { status: 'error'; message: string; error: string | null }

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** Expo puts the token in some error messages; RevTile never stores or prints one. */
export function redactTokens(s: string): string {
  return s.replace(/Expo(?:nent)?PushToken\[[^\]]*\]/g, 'ExpoPushToken[…]')
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function ticketOf(v: unknown): Ticket {
  if (!isRecord(v)) return { status: 'error', message: 'Expo answered no ticket for this device', error: null }
  if (v.status === 'ok') return { status: 'ok' }
  const message = redactTokens(typeof v.message === 'string' ? v.message : 'Expo refused the push')
  const error = isRecord(v.details) && typeof v.details.error === 'string' ? v.details.error : null
  return { status: 'error', message, error }
}

/** Sends one batch (≤ 100) and returns a ticket per message, in order. A failure of the whole request becomes an error ticket for each.
 *  Expo refuses a batch that mixes Expo projects (the store app and a Trilobite build on one server): it names each project's
 *  tokens, and the batch is sent again one project at a time. */
async function sendBatch(messages: Message[], fetcher: typeof fetch, split = true): Promise<Ticket[]> {
  const fail = (message: string): Ticket[] => messages.map(() => ({ status: 'error', message, error: null }))
  let res: Response
  try {
    res = await fetcher(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    })
  } catch (err) {
    return fail(`Expo could not be reached: ${errorText(err)}`)
  }
  if (!res.ok) {
    let body: unknown = null
    try { body = await res.json() } catch { /* not JSON */ }
    const first = isRecord(body) && Array.isArray(body.errors) && isRecord(body.errors[0]) ? body.errors[0] : null
    const code = first && typeof first.code === 'string' ? first.code : null
    if (split && code === 'PUSH_TOO_MANY_EXPERIENCE_IDS' && first && isRecord(first.details)) {
      const out: Ticket[] = messages.map(() => ({ status: 'error', message: 'Expo named no project for this device', error: null }))
      for (const tokens of Object.values(first.details)) {
        if (!Array.isArray(tokens)) continue
        const idx = messages.map((m, i) => (tokens.includes(m.to) ? i : -1)).filter((i) => i >= 0)
        if (!idx.length) continue
        const tickets = await sendBatch(idx.map((i) => messages[i] as Message), fetcher, false)
        idx.forEach((i, j) => { out[i] = tickets[j] ?? out[i] as Ticket })
      }
      return out
    }
    const message = first && typeof first.message === 'string' ? redactTokens(first.message) : null
    return fail(`Expo answered HTTP ${res.status}${code ? ` ${code}` : ''}${message ? `: ${message}` : ''}`)
  }
  let body: unknown
  try {
    body = await res.json()
  } catch {
    return fail('Expo answered something that is not JSON')
  }
  const data = isRecord(body) && Array.isArray(body.data) ? body.data : null
  if (!data) return fail('Expo answered without tickets')
  return messages.map((_, i) => ticketOf(data[i]))
}

/** Sends `message` (with each device's token) to every device, in batches, and records each result on its device. */
export async function deliver(
  env: Env,
  devices: DeviceRow[],
  message: { title: string; body: string },
  fetcher: typeof fetch,
  now: () => number = Date.now,
): Promise<Ticket[]> {
  const out: Ticket[] = []
  const targets = devices.filter((d): d is DeviceRow & { pushToken: string } => d.pushToken !== null && d.pushToken !== '')
  for (let i = 0; i < targets.length; i += BATCH) {
    const slice = targets.slice(i, i + BATCH)
    // `data.revtileDevice` lets the phone tell this RevTile the notification arrived (POST /device/delivered).
    const tickets = await sendBatch(slice.map((d) => ({ to: d.pushToken, ...message, sound: 'default', data: { revtileDevice: d.id } })), fetcher)
    for (const [j, d] of slice.entries()) {
      const t = tickets[j] ?? { status: 'error', message: 'Expo answered no ticket for this device', error: null }
      out.push(t)
      try {
        if (t.status === 'ok') await recordPushResult(env.DB, d.id, { at: now(), error: null, clearToken: false })
        else {
          const unregistered = t.error === 'DeviceNotRegistered'
          await recordPushResult(env.DB, d.id, { at: now(), error: t.error ? `${t.error}: ${t.message}` : t.message, clearToken: unregistered })
        }
      } catch (err) {
        console.warn('revtile: could not record a push result', err)
      }
    }
  }
  return out
}

export async function notifyDevices(env: Env, sub: Subscription, event: EventInput, fetcher: typeof fetch = fetch): Promise<void> {
  try {
    const devices = await pushTargets(env.DB, event.type, sub.environment)
    if (devices.length === 0) return
    const message = notificationFor({
      type: event.type,
      store: sub.store,
      environment: sub.environment,
      productName: await productName(env.DB, sub.store, sub.productId),
      priceMicros: event.priceMicros,
      currency: event.currency,
    })
    await deliver(env, devices, message, fetcher)
  } catch (err) {
    console.warn('revtile: push failed', err)
  }
}

/** One test notification to one device (from Settings, the CLI, or setup). */
export async function sendTest(env: Env, device: DeviceRow, fetcher: typeof fetch = fetch): Promise<{ ok: boolean; error: string | null }> {
  if (!device.pushToken) return { ok: false, error: 'this device has not registered for notifications yet' }
  const [t] = await deliver(env, [device], { title: 'RevTile 🦖', body: 'Test notification: sales will land here.' }, fetcher)
  if (!t) return { ok: false, error: 'nothing was sent' }
  return t.status === 'ok' ? { ok: true, error: null } : { ok: false, error: t.message }
}
