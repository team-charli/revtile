import { describe, expect, it } from 'bun:test'
import { T } from '../art/sprites.generated'
import { type Dino, type Geometry, mount, step, xAt } from './brain'

/** A tile 360 px wide, the dinosaur 60 px, the figure at 40..200 px. */
const GEO: Geometry = { W: 360, w: 60, figureLeft: 40, figureRight: 200 }
const HOME = GEO.W - GEO.w - 8
/** rand() always 0: every range takes its low end, so the clock is predictable. */
const low = () => 0
const tick = (d: Dino, now: number, geo = GEO) => step(d, { kind: 'tick' }, now, geo, low)

/** Ticks every 50 ms from `from` to `to`, as the component does. */
function run(d: Dino, from: number, to: number, geo = GEO): Dino {
  let cur = d
  for (let t = from; t <= to; t += 50) cur = tick(cur, t, geo)
  return cur
}
/** Runs until the dinosaur is in `state`, or fails after `limit` ms. */
function until(d: Dino, start: number, state: Dino['state'], limit = 600_000, geo = GEO): { d: Dino; at: number } {
  let cur = d
  for (let t = start; t <= start + limit; t += 50) {
    cur = tick(cur, t, geo)
    if (cur.state === state) return { d: cur, at: t }
  }
  throw new Error(`never reached ${state}; stuck in ${cur.state}`)
}

describe('the dinosaur on the phone (the dashboard rules)', () => {
  it('starts at home on the right, facing left, and sets off after 2.5 to 7 s', () => {
    const d = mount(0, GEO, low)
    expect(d).toMatchObject({ state: 'home', facing: 'left', eaten: 0, droppings: false })
    expect(xAt(d, 0)).toBe(HOME)
    expect(tick(d, 2400).state).toBe('home')
    expect(tick(d, 2500).state).toBe('walking')
  })

  it('walks to the figure\'s right edge, SLIVER px over it, then eats it from the right over 60 to 120 s', () => {
    const walking = tick(mount(0, GEO, low), 2500)
    const { d: chomping, at } = until(walking, 2550, 'chomping')
    expect(xAt(chomping, at)).toBe(GEO.figureRight - T.SLIVER)
    const half = run(chomping, at, at + T.EAT_MIN_MS / 2)
    expect(half.eaten).toBeGreaterThan(0.4)
    expect(half.eaten).toBeLessThan(0.6)
    expect(xAt(half, at + T.EAT_MIN_MS / 2)).toBeLessThan(GEO.figureRight - T.SLIVER)
  })

  it('a whole figure eaten leaves droppings, and the dinosaur runs off the right edge and stays away 150 to 210 s', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const fled = until(chomping.d, chomping.at, 'fleeing', T.EAT_MAX_MS + 5000)
    expect(fled.d).toMatchObject({ eaten: 1, droppings: true, facing: 'right' })
    const gone = until(fled.d, fled.at, 'gone', 5000)
    expect(gone.at - fled.at).toBeGreaterThanOrEqual(T.RUN_MIN_MS - 100)
    expect(gone.at - fled.at).toBeLessThanOrEqual(T.RUN_MAX_MS + 100)
    expect(tick(gone.d, gone.at + T.AWAY_MIN_MS - 100).state).toBe('gone')
    expect(tick(gone.d, gone.at + T.AWAY_MIN_MS + 50).state).toBe('returning')
  })

  it('a tap sends it running off the edge, still visible while it runs, and gives back a half-eaten figure', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const half = run(chomping.d, chomping.at, chomping.at + 30_000)
    expect(half.eaten).toBeGreaterThan(0)
    const now = chomping.at + 30_000
    const tapped = step(half, { kind: 'tapDino' }, now, GEO, low)
    expect(tapped).toMatchObject({ state: 'fleeing', eaten: 0, droppings: false, facing: 'right' })
    const mid = tick(tapped, now + 700)
    expect(mid.state).toBe('fleeing')
    expect(xAt(mid, now + 700)).toBeGreaterThan(xAt(tapped, now))
    expect(xAt(mid, now + 700)).toBeLessThan(GEO.W + 8)
  })

  it('a tap on the droppings (the figure) gives the figure back', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const gone = until(chomping.d, chomping.at, 'gone', T.EAT_MAX_MS + 10_000)
    expect(gone.d.droppings).toBe(true)
    const back = step(gone.d, { kind: 'tapFigure' }, gone.at + 10, GEO, low)
    expect(back).toMatchObject({ eaten: 0, droppings: false, state: 'gone' })
  })

  it('eats a figure at most once until it is given back: with droppings down it only wanders', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const gone = until(chomping.d, chomping.at, 'gone', T.EAT_MAX_MS + 10_000)
    const home = until(gone.d, gone.at, 'home', T.AWAY_MAX_MS + 20_000)
    const next = until(home.d, home.at, 'walking', 20_000)
    const stayed = run(next.d, next.at, next.at + 15_000)
    expect(stayed.state).not.toBe('chomping')
    expect(stayed.droppings).toBe(true)
  })

  it('only wanders when the tile leaves no room to the right of the figure', () => {
    const tight: Geometry = { W: 240, w: 60, figureLeft: 20, figureRight: 230 }
    const walking = tick(mount(0, tight, low), 2500, tight)
    const later = run(walking, 2550, 20_000, tight)
    expect(later.eaten).toBe(0)
    expect(['walking', 'home']).toContain(later.state)
  })

  it('a tap while it is already running or away changes nothing', () => {
    const tapped = step(tick(mount(0, GEO, low), 2500), { kind: 'tapDino' }, 3000, GEO, low)
    expect(step(tapped, { kind: 'tapDino' }, 3100, GEO, low)).toEqual(tapped)
  })
})
