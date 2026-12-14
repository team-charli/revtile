#!/usr/bin/env bun
/** Asks Apple to send a TEST notification to the URL set in App Store Connect,
 *  waits for it, and (with --forward) relays Apple's signed payload to your
 *  Worker too, so the pipe is proven even before the URL is set.
 *
 *  APPLE_ISSUER_ID=… APPLE_KEY_ID=… APPLE_PRIVATE_KEY_PATH=AuthKey.p8 APPLE_BUNDLE_ID=…
 *    bun apple-test-notification.ts [--sandbox] [--forward https://revtile.<you>.workers.dev] */
import { need, parseArgs } from './lib/args'
import { appleServerToken } from './lib/jwt'

export function serverApiBase(sandbox: boolean): string {
  return sandbox ? 'https://api.storekit-sandbox.itunes.apple.com' : 'https://api.storekit.itunes.apple.com'
}

export async function requestTest(token: string, sandbox: boolean, fetcher: typeof fetch = fetch): Promise<string> {
  const res = await fetcher(`${serverApiBase(sandbox)}/inApps/v1/notifications/test`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Apple answered ${res.status} requesting a test notification: ${await res.text()}`)
  return ((await res.json()) as { testNotificationToken: string }).testNotificationToken
}

export interface TestStatus { signedPayload: string; sendAttempts?: { sendAttemptResult: string }[] }

/** Apple's answer for a test notification, or null while Apple is still
 *  sending it (it answers 404 with code 4040008 for the first seconds). */
export async function testStatus(token: string, sandbox: boolean, testToken: string, fetcher: typeof fetch = fetch): Promise<TestStatus | null> {
  const res = await fetcher(`${serverApiBase(sandbox)}/inApps/v1/notifications/test/${encodeURIComponent(testToken)}`, { headers: { Authorization: `Bearer ${token}` } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Apple answered ${res.status} reading the test notification: ${await res.text()}`)
  return (await res.json()) as TestStatus
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const sandbox = args.sandbox === 'true'
  const pem = process.env.APPLE_PRIVATE_KEY ?? (await Bun.file(need(args, 'key', 'APPLE_PRIVATE_KEY_PATH')).text())
  const token = await appleServerToken(need(args, 'issuer', 'APPLE_ISSUER_ID'), need(args, 'key-id', 'APPLE_KEY_ID'), pem, need(args, 'bundle', 'APPLE_BUNDLE_ID'))
  const testToken = await requestTest(token, sandbox)
  let status: TestStatus | null = null
  for (let i = 0; i < 20 && !status?.sendAttempts?.length; i++) {
    await Bun.sleep(3000)
    status = await testStatus(token, sandbox, testToken)
  }
  if (!status) throw new Error('Apple had not produced the test notification after a minute; try again')
  console.log(`🦖 Apple ${sandbox ? 'sandbox' : 'production'} test notification: ${status.sendAttempts?.map((a) => a.sendAttemptResult).join(', ') || 'no send attempt yet (is the URL set in App Store Connect?)'}`)
  if (args.forward) {
    const res = await fetch(`${args.forward.replace(/\/$/, '')}/apple/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signedPayload: status.signedPayload }) })
    console.log(`   Forwarded Apple's signed payload to the Worker: ${res.status}`)
  }
}
