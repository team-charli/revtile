/**
 * The dashboard's dinosaur, as a pure state machine for the phone (the rules of
 * dashboard/revtile-art.js, with its own timings from sprites.generated.ts). No timers and no
 * view: the component calls step() on a tick or a tap and draws xAt(). Every range takes
 * rand() in [0, 1), so tests can fix the clock.
 *
 * A dinosaur sets off 2.5 to 7 s after it appears, walks to the right edge of its tile's money
 * figure and eats it from the right, bite by bite, over 60 to 120 s. A whole figure eaten leaves
 * green droppings, and the dinosaur runs off. A tap on it sends it running off the tile's right
 * edge (visible all the way) and away for 150 to 210 s, and gives back a figure it had only
 * half eaten; a tap on the figure or the droppings gives the figure back. A figure is eaten at
 * most once until it is given back; with no figure it can reach, it wanders. There is no
 * setting to turn this off, and no motion setting is read.
 */
import { T } from '../art/sprites.generated'

export type DinoState = 'home' | 'walking' | 'chomping' | 'fleeing' | 'gone' | 'returning'
type Plan = 'approach' | 'arriveFigure' | 'bite' | 'wanderBack' | 'homeAfterWander' | 'homeAfterReturn' | 'gone' | 'comeBack'

/** The tile, in the dinosaur layer's own pixels: its width, the dinosaur's width, and where the figure sits. */
export interface Geometry {
  W: number
  w: number
  figureLeft: number
  figureRight: number
}

export interface Dino {
  state: DinoState
  facing: 'left' | 'right'
  /** The current move: x0 at t0 to x1 at t1. */
  x0: number
  x1: number
  t0: number
  t1: number
  /** When `then` happens. */
  next: number
  then: Plan
  /** How much of the figure is eaten, 0 to 1. */
  eaten: number
  bites: number
  droppings: boolean
}

export type DinoEvent = { kind: 'tick' } | { kind: 'tapDino' } | { kind: 'tapFigure' }

const lerp = (a: number, b: number, r: number) => a + (b - a) * r
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function homeX(g: Geometry): number {
  return Math.max(0, g.W - g.w - 8)
}

/** Where the mouth (the sprite's left edge) stands over the uneaten part; null when there is no room right of the figure. */
function mouthX(g: Geometry, eaten: number): number | null {
  if (g.figureRight <= g.figureLeft) return null
  if (g.figureRight - T.SLIVER + g.w > g.W) return null
  return Math.max(0, g.figureLeft + (g.figureRight - g.figureLeft) * (1 - eaten) - T.SLIVER)
}

export function xAt(d: Dino, now: number): number {
  if (now <= d.t0 || d.t1 <= d.t0) return now >= d.t1 ? d.x1 : d.x0
  if (now >= d.t1) return d.x1
  return lerp(d.x0, d.x1, (now - d.t0) / (d.t1 - d.t0))
}

export function mount(now: number, g: Geometry, rand: () => number): Dino {
  const x = homeX(g)
  return { state: 'home', facing: 'left', x0: x, x1: x, t0: now, t1: now, next: now + lerp(2500, 7000, rand()), then: 'approach', eaten: 0, bites: 0, droppings: false }
}

function walkTo(d: Dino, x: number, state: DinoState, then: Plan, at: number): Dino {
  const from = xAt(d, at)
  const ms = clamp(Math.abs(x - from) / T.SPEED, 500, 6000)
  return { ...d, state, then, facing: x > from ? 'right' : 'left', x0: from, x1: x, t0: at, t1: at + ms, next: at + ms }
}

function stay(d: Dino, at: number): Pick<Dino, 'x0' | 'x1' | 't0' | 't1'> {
  const x = xAt(d, at)
  return { x0: x, x1: x, t0: at, t1: at }
}

function leave(d: Dino, at: number, g: Geometry): Dino {
  const from = xAt(d, at)
  const to = g.W + 8
  const ms = clamp(Math.max(0, to - from) / T.RUN_SPEED, T.RUN_MIN_MS, T.RUN_MAX_MS)
  return { ...d, state: 'fleeing', facing: 'right', then: 'gone', x0: from, x1: to, t0: at, t1: at + ms, next: at + ms }
}

function wander(d: Dino, at: number, g: Geometry, rand: () => number): Dino {
  return walkTo(d, lerp(0, Math.max(0, g.W - g.w), rand()), 'walking', 'wanderBack', at)
}

/** What was planned for d.next, done at that moment. */
function fire(d: Dino, g: Geometry, rand: () => number): Dino {
  const at = d.next
  switch (d.then) {
    case 'approach': {
      const x = d.droppings || d.eaten >= 1 ? null : mouthX(g, 0)
      return x === null ? wander(d, at, g, rand) : walkTo(d, x, 'walking', 'arriveFigure', at)
    }
    case 'arriveFigure': {
      const bites = Math.max(2, Math.ceil(lerp(T.EAT_MIN_MS, T.EAT_MAX_MS, rand()) / T.BITE_MS))
      return { ...d, ...stay(d, at), state: 'chomping', facing: 'left', eaten: 0, bites, then: 'bite', next: at + T.BITE_MS }
    }
    case 'bite': {
      const eaten = Math.min(1, d.eaten + 1 / Math.max(1, d.bites))
      const x = mouthX(g, eaten) ?? xAt(d, at)
      const moved: Dino = { ...d, eaten, x0: xAt(d, at), x1: x, t0: at, t1: at + 300 }
      if (eaten >= 1) return leave({ ...moved, droppings: true }, at, g)
      return { ...moved, next: at + T.BITE_MS, then: 'bite' }
    }
    case 'wanderBack':
      return walkTo(d, homeX(g), 'walking', 'homeAfterWander', at)
    case 'homeAfterWander':
      return { ...d, ...stay(d, at), state: 'home', facing: 'left', then: 'approach', next: at + lerp(6000, 12000, rand()) }
    case 'homeAfterReturn':
      return { ...d, ...stay(d, at), state: 'home', facing: 'left', then: 'approach', next: at + lerp(4000, 9000, rand()) }
    case 'gone':
      return { ...d, ...stay(d, at), state: 'gone', then: 'comeBack', next: at + lerp(T.AWAY_MIN_MS, T.AWAY_MAX_MS, rand()) }
    case 'comeBack': {
      const start = g.W + 24
      return walkTo({ ...d, x0: start, x1: start, t0: at, t1: at }, homeX(g), 'returning', 'homeAfterReturn', at)
    }
  }
}

export function step(d: Dino, ev: DinoEvent, now: number, g: Geometry, rand: () => number): Dino {
  let cur = d
  for (let guard = 0; now >= cur.next && guard < 64; guard++) cur = fire(cur, g, rand)
  if (ev.kind === 'tick') return cur
  if (ev.kind === 'tapFigure') {
    if (!(cur.eaten > 0 || cur.droppings)) return cur
    cur = { ...cur, eaten: 0, droppings: false }
  }
  if (cur.state === 'fleeing' || cur.state === 'gone') return cur
  // A half-eaten figure comes back whole; one eaten whole stays down until its droppings are tapped.
  if (!cur.droppings) cur = { ...cur, eaten: 0 }
  return leave(cur, now, g)
}
