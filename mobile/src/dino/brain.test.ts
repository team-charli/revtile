import { describe, expect, it } from 'bun:test'
import { T } from '../art/sprites.generated'
import { type Dino, type Geometry, mount, nextTickIn, step, xAt, yAt } from './brain'

/** A tile 360 x 160 px, the dinosaur 60 x 40 px, the figure centred at x 80..240, y 40..80. */
const GEO: Geometry = { W: 360, H: 160, w: 60, h: 40, figureLeft: 80, figureRight: 240, figureTop: 40, figureBottom: 80 }
const HOME = GEO.W - GEO.w - 8
const EAT_Y = GEO.figureBottom - GEO.h * 0.85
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

  it('a whole figure eaten leaves droppings, and the dinosaur scurries straight on off the tile and stays away 150 to 210 s', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const fled = until(chomping.d, chomping.at, 'fleeing', T.EAT_MAX_MS + 5000)
    expect(fled.d).toMatchObject({ eaten: 1, droppings: true, facing: 'left' })
    const gone = until(fled.d, fled.at, 'gone', 5000)
    // It scurries: the run takes its distance at running speed (no stroll), never more than the dashboard's cap.
    const run = (fled.d.t1 - fled.d.t0)
    expect(Math.abs(fled.d.x1 - fled.d.x0) / run).toBeGreaterThanOrEqual(T.RUN_SPEED * 0.99)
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
    expect(tapped).toMatchObject({ state: 'fleeing', eaten: 0, droppings: false, facing: 'left' })
    const mid = tick(tapped, now + 200)
    expect(mid.state).toBe('fleeing')
    expect(xAt(mid, now + 200)).toBeLessThan(xAt(tapped, now))
    expect(xAt(mid, now + 200)).toBeGreaterThan(-GEO.w - 8)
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
    const tight: Geometry = { ...GEO, W: 240, figureLeft: 20, figureRight: 230 }
    const walking = tick(mount(0, tight, low), 2500, tight)
    const later = run(walking, 2550, 20_000, tight)
    expect(later.eaten).toBe(0)
    expect(['walking', 'home']).toContain(later.state)
  })

  it('a tap while it is already running or away changes nothing', () => {
    const tapped = step(tick(mount(0, GEO, low), 2500), { kind: 'tapDino' }, 3000, GEO, low)
    expect(step(tapped, { kind: 'tapDino' }, 3100, GEO, low)).toEqual(tapped)
  })

  it('stands with its mouth at the figure: the sprite top 85% of its height above the figure bottom', () => {
    const { d, at } = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    expect(yAt(d, at)).toBeCloseTo(EAT_Y)
  })
})

describe('approaching from every side', () => {
  /** A rand() that hands out the given values in turn, then 0. */
  const seq = (...v: number[]) => { let i = 0; return () => v[i++] ?? 0 }

  it('starts from any of the four corners', () => {
    const corners = [0, 0.3, 0.6, 0.9].map((r): [number, number] => { const d = mount(0, GEO, seq(r)); return [xAt(d, 0), yAt(d, 0)] })
    expect(new Set(corners.map((c) => c.join(','))).size).toBe(4)
    for (const [x, y] of corners) {
      expect([8, HOME]).toContain(x)
      expect([4, GEO.H - GEO.h - 4]).toContain(y)
    }
  })

  it('may come at the figure from the left: faces right, mouth SLIVER px into the left edge, eats from the left', () => {
    // mount: corner 0 (bottom right), first delay low; approach: side 0.9 -> left
    const d0 = mount(0, GEO, seq(0, 0))
    const walking = step(d0, { kind: 'tick' }, 2500, GEO, seq(0.9))
    expect(walking.side).toBe('left')
    const { d: chomping, at } = until(walking, 2550, 'chomping')
    expect(chomping.facing).toBe('right')
    expect(xAt(chomping, at)).toBe(GEO.figureLeft + T.SLIVER - GEO.w)
    const half = run(chomping, at, at + T.EAT_MIN_MS / 2)
    expect(xAt(half, at + T.EAT_MIN_MS / 2)).toBeGreaterThan(GEO.figureLeft + T.SLIVER - GEO.w)
  })

  it('walks on a diagonal: from a top corner, the path ends at the figure height', () => {
    const d0 = mount(0, GEO, seq(0.3, 0))
    expect(yAt(d0, 0)).toBe(4)
    const walking = step(d0, { kind: 'tick' }, 2500, GEO, seq(0.1))
    const mid = (walking.t0 + walking.t1) / 2
    expect(yAt(walking, mid)).toBeGreaterThan(4)
    expect(yAt(walking, walking.t1)).toBeCloseTo(EAT_Y)
  })

  it('a left-side eater scurries straight on, off the right edge (it faces right while eating)', () => {
    const walking = step(mount(0, GEO, seq(0, 0)), { kind: 'tick' }, 2500, GEO, seq(0.9))
    const { d: chomping, at } = until(walking, 2550, 'chomping')
    const fled = step(chomping, { kind: 'tapDino' }, at + 10, GEO, low)
    expect(fled.facing).toBe('right')
    expect(xAt(fled, fled.t1)).toBe(GEO.W + 8)
  })
})

describe('temperament: one eager eater, the rest mostly wanderers', () => {
  const seq = (...v: number[]) => { let i = 0; return () => v[i++] ?? 0 }

  it('an eager dinosaur sets off within 1.5 s and goes straight for the figure', () => {
    const d = mount(0, GEO, low, 'eager')
    const walking = tick(d, 1500)
    expect(walking.state).toBe('walking')
    const { d: chomping } = until(walking, 1550, 'chomping', 20_000)
    expect(chomping.eaten).toBe(0)
  })

  it('a wanderer never eats on its first trip, even with every roll in favour', () => {
    const d = mount(0, GEO, low, 'wanderer')
    // The first trip: out to a spot and back home, about 11.5 s from mount with every roll at 0.
    const later = run(d, 0, 11_000)
    expect(later.trips).toBe(1)
    expect(later.state).toBe('walking')
    expect(later.eaten).toBe(0)
  })

  it('after its first trip a wanderer eats only when the appetite roll is under 1 in 4', () => {
    const home: Dino = { ...mount(0, GEO, low, 'wanderer'), trips: 1, next: 1000 }
    expect(step(home, { kind: 'tick' }, 1000, GEO, seq(0.9, 0.5, 0.5)).then).toBe('wanderBack')
    expect(step(home, { kind: 'tick' }, 1000, GEO, seq(0.1, 0)).then).toBe('arriveFigure')
  })
})

describe('a tapped dinosaur scurries', () => {
  it('runs off at full running speed however close the edge is: a short run is quick, never a stroll', () => {
    // At home in the bottom-right corner, 8 px from the edge: tapped, it is gone in a blink.
    const home = mount(0, GEO, low)
    const fled = step(home, { kind: 'tapDino' }, 100, GEO, low)
    expect(fled.state).toBe('fleeing')
    const ms = fled.t1 - fled.t0
    const dist = Math.abs(fled.x1 - fled.x0)
    expect(dist / ms).toBeGreaterThanOrEqual(T.RUN_SPEED * 0.99)
    expect(ms).toBeLessThanOrEqual(T.RUN_MAX_MS)
  })
})


describe('idle dinosaurs cost nothing', () => {
  it('ticks fast only while something moves; a waiting or absent dinosaur sleeps until its next moment', () => {
    const home = mount(0, GEO, low)
    expect(nextTickIn(home, 0)).toBe(2500)
    const walking = tick(home, 2500)
    expect(nextTickIn(walking, 2600)).toBe(T.RUN_STEP_MS)
    const fled = step(walking, { kind: 'tapDino' }, 2700, GEO, low)
    const gone = until(fled, 2750, 'gone', 5000)
    expect(nextTickIn(gone.d, gone.at)).toBeGreaterThan(100_000)
  })
})

describe('a tap: a straight scurry, no juke', () => {
  it('runs straight ahead the way it faces, without turning, all the way off that side', () => {
    // At home in the bottom-right corner, facing left: it crosses the tile leftward and leaves.
    const home = mount(0, GEO, low)
    expect(home.facing).toBe('left')
    const fled = step(home, { kind: 'tapDino' }, 100, GEO, low)
    expect(fled.facing).toBe('left')
    expect(fled.x1).toBe(-GEO.w - 8)
  })
  it('an eater keeps facing the figure and scurries straight on, never doubling back', () => {
    const chomping = until(tick(mount(0, GEO, low), 2500), 2550, 'chomping')
    const fled = step(chomping.d, { kind: 'tapDino' }, chomping.at + 10, GEO, low)
    expect(fled.facing).toBe(chomping.d.facing)
    expect(Math.sign(fled.x1 - fled.x0)).toBe(chomping.d.facing === 'left' ? -1 : 1)
  })
})

