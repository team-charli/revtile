import { SELF } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'

describe('health', () => {
  it('answers ok with the name', async () => {
    const res = await SELF.fetch('https://revtile.test/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, name: 'revtile' })
  })
})
