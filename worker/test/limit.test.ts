import { describe, expect, it } from 'vitest'
import { memoryLimiter } from '../src/limit'

describe('memoryLimiter (Triceratops, and a Worker without the rate-limit binding)', () => {
  it('lets `limit` requests per key through each period, then refuses until the period turns', async () => {
    let t = 0
    const l = memoryLimiter({ limit: 3, periodMs: 60_000, now: () => t })
    const go = async (key: string) => (await l.limit({ key })).success
    expect([await go('a'), await go('a'), await go('a'), await go('a')]).toEqual([true, true, true, false])
    expect(await go('b')).toBe(true)
    t = 60_000
    expect(await go('a')).toBe(true)
  })

  it('holds at most maxKeys keys, dropping the oldest, so a flood of addresses cannot grow memory', async () => {
    const l = memoryLimiter({ limit: 1, periodMs: 60_000, maxKeys: 2, now: () => 0 })
    await l.limit({ key: 'a' })
    await l.limit({ key: 'b' })
    await l.limit({ key: 'c' })
    expect(l.size()).toBe(2)
    expect((await l.limit({ key: 'c' })).success).toBe(false)
  })
})
