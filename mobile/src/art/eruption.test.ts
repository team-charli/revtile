import { describe, expect, it } from 'bun:test'
import { burst, ERUPTION, nextFrameIn, particlesAt } from './eruption'

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] ?? 0 }

describe('the eruption', () => {
  it('a burst leaves the crater upward and falls back under gravity', () => {
    const b = burst(1000, { x: 30, y: 10 }, seq(0.5))
    const start = particlesAt([b], 1000)
    expect(start.length).toBeGreaterThan(0)
    for (const p of start) expect(p).toMatchObject({ x: 30, y: 10 })
    const rising = particlesAt([b], 1200)
    expect(rising.every((p) => p.y < 10)).toBe(true)
    const peakIndex = rising.findIndex(() => true)
    expect(peakIndex).toBe(0)
    const late = particlesAt([b], 1000 + ERUPTION.LIFE_MS - 10)
    expect(late.some((p) => p.y > rising[0]!.y)).toBe(true)
  })

  it('a burst is gone after its life, and its pixels are lava colours', () => {
    const b = burst(0, { x: 0, y: 0 }, seq(0.1, 0.9, 0.4))
    expect(particlesAt([b], ERUPTION.LIFE_MS + 1)).toEqual([])
    for (const p of particlesAt([b], 10)) expect(['#ff6a00', '#ffd21f', '#ff3b1f']).toContain(p.color)
  })

  it('throws between 6 and 10 blobs and spreads them both ways', () => {
    const b = burst(0, { x: 50, y: 50 }, seq(0, 0.99, 0.2, 0.8))
    expect(b.blobs.length).toBeGreaterThanOrEqual(6)
    expect(b.blobs.length).toBeLessThanOrEqual(10)
    const later = particlesAt([b], 300)
    expect(later.some((p) => p.x < 50)).toBe(true)
    expect(later.some((p) => p.x > 50)).toBe(true)
  })
})

describe('an idle volcano costs nothing', () => {
  it('draws fast only while lava flies; between eruptions it sleeps until the next one', () => {
    expect(nextFrameIn([], 1000, 4000)).toBe(3000)
    const b = burst(1000, { x: 0, y: 0 }, () => 0.5)
    expect(nextFrameIn([b], 1100, 4000)).toBe(70)
    expect(nextFrameIn([b], 1000 + ERUPTION.LIFE_MS + 1, 4000)).toBe(4000 - (1000 + ERUPTION.LIFE_MS + 1))
  })
})
