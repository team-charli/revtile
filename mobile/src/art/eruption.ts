/**
 * The volcano's eruption: every few seconds a burst of pixel lava leaves the crater, arcs and
 * falls back under gravity. Pure, like the dinosaur brain: the component keeps the bursts and
 * draws particlesAt(); rand() in [0, 1) fixes every throw in tests.
 */
import { COLORS } from './sprites.generated'

export const ERUPTION = {
  /** How long a blob flies, ms. */
  LIFE_MS: 1400,
  /** Downward pull, px per ms². */
  GRAVITY: 0.00025,
  /** Time between bursts, ms. */
  EVERY_MIN_MS: 2200,
  EVERY_MAX_MS: 4200,
} as const

const LAVA = [COLORS.L ?? '#ff6a00', COLORS.Y ?? '#ffd21f', COLORS.R ?? '#ff3b1f']

export interface Blob { vx: number; vy: number; color: string; size: number }
export interface Burst { at: number; from: { x: number; y: number }; blobs: Blob[] }
export interface Particle { x: number; y: number; color: string; size: number }

export function burst(at: number, from: { x: number; y: number }, rand: () => number): Burst {
  const n = 6 + Math.floor(rand() * 5)
  const blobs: Blob[] = []
  for (let i = 0; i < n; i++) {
    // Alternate sides so every burst spreads both ways.
    const dir = i % 2 === 0 ? -1 : 1
    blobs.push({
      vx: dir * (0.01 + rand() * 0.05),
      // About 30 to 70 px high: an arc over the crater, not into the logo.
      vy: -(0.12 + rand() * 0.07),
      color: LAVA[Math.floor(rand() * LAVA.length) % LAVA.length] ?? '#ff6a00',
      size: rand() < 0.3 ? 2 : 1,
    })
  }
  return { at, from, blobs }
}

export function particlesAt(bursts: readonly Burst[], now: number): Particle[] {
  const out: Particle[] = []
  for (const b of bursts) {
    const t = now - b.at
    if (t < 0 || t > ERUPTION.LIFE_MS) continue
    for (const blob of b.blobs) {
      out.push({ x: b.from.x + blob.vx * t, y: b.from.y + blob.vy * t + 0.5 * ERUPTION.GRAVITY * t * t, color: blob.color, size: blob.size })
    }
  }
  return out
}

export function nextBurstIn(rand: () => number): number {
  return ERUPTION.EVERY_MIN_MS + rand() * (ERUPTION.EVERY_MAX_MS - ERUPTION.EVERY_MIN_MS)
}

/** How long the volcano may sleep: a frame while lava flies, otherwise until the next burst. */
export function nextFrameIn(bursts: readonly Burst[], now: number, nextBurstAt: number): number {
  if (bursts.some((b) => now >= b.at && now - b.at <= ERUPTION.LIFE_MS)) return 70
  return Math.max(70, nextBurstAt - now)
}
