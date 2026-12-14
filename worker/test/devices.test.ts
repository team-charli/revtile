import { env } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDevice, DEFAULT_NOTIFY_TYPES, deleteDevice, deviceForToken, listDevices, pushTargets, setPush } from '../src/devices'

const T0 = Date.parse('2026-12-14T00:00:00Z')
const DAY = 86_400_000

describe('devices', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM devices;')
  })

  it('createDevice returns a 43-char base64url token and stores only its sha256', async () => {
    const { id, token } = await createDevice(env.DB, { name: "Zach's iPhone" }, T0)
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const { results } = await env.DB.prepare('SELECT * FROM devices').all<Record<string, unknown>>()
    expect(results).toHaveLength(1)
    expect(results[0]?.id).toBe(id)
    expect(JSON.stringify(results)).not.toContain(token)
    const [row] = await listDevices(env.DB)
    expect(row?.notifyTypes).toEqual([...DEFAULT_NOTIFY_TYPES])
    expect(row?.includeSandbox).toBe(false)
    expect(row?.demo).toBe(false)
  })

  it('deviceForToken finds the row and stamps last_seen_at; unknown token → null', async () => {
    const { id, token } = await createDevice(env.DB, { name: 'p' }, T0)
    const found = await deviceForToken(env.DB, token, T0 + 5000)
    expect(found?.id).toBe(id)
    expect(found?.lastSeenAt).toBe('2026-12-14T00:00:05Z')
    expect(await deviceForToken(env.DB, 'not-a-token', T0)).toBeNull()
    expect(await deviceForToken(env.DB, '', T0)).toBeNull()
    expect(await deleteDevice(env.DB, id)).toBe(true)
    expect(await deviceForToken(env.DB, token, T0)).toBeNull()
  })

  it('pushTargets filters by notify type, skips rows without a push token, and skips sandbox events unless include_sandbox', async () => {
    const a = await createDevice(env.DB, { name: 'a' }, T0)
    const b = await createDevice(env.DB, { name: 'b' }, T0)
    await createDevice(env.DB, { name: 'no-push' }, T0)
    await setPush(env.DB, a.id, { pushToken: 'ExponentPushToken[a]', notifyTypes: ['started'], includeSandbox: false })
    await setPush(env.DB, b.id, { pushToken: 'ExponentPushToken[b]', notifyTypes: ['started', 'expired'], includeSandbox: true })
    const names = async (type: Parameters<typeof pushTargets>[1], environment: Parameters<typeof pushTargets>[2]) =>
      (await pushTargets(env.DB, type, environment)).map((d) => d.name).sort()
    expect(await names('started', 'production')).toEqual(['a', 'b'])
    expect(await names('expired', 'production')).toEqual(['b'])
    expect(await names('started', 'sandbox')).toEqual(['b'])
    expect(await names('renewed', 'production')).toEqual([])
  })

})
