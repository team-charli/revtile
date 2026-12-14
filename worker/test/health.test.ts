import { exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'

describe('health', () => {
  it('answers ok with the name', async () => {
    const res = await exports.default.fetch('https://revtile.test/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, name: 'revtile' })
  })
})
