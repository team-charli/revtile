/**
 * The dashboard's dinosaur, as a pure state machine for the phone (the rules of
 * dashboard/revtile-art.js, with its own timings from sprites.generated.ts), extended on the
 * phone so dinosaurs come at the money from every side (owner, 2026-12-14). No timers and no
 * view: the component calls step() on a tick or a tap and draws xAt()/yAt(). Every range takes
 * rand() in [0, 1), so tests can fix the clock.
 *
 * A dinosaur waits in one of the tile's four corners, sets off 2.5 to 7 s after it appears,
 * walks (diagonally when it must) to the left or right edge of the money figure and eats it
 * from that side, bite by bite, over 60 to 120 s, its mouth at the figure's height. A whole
 * figure eaten leaves green droppings, and the dinosaur runs off the side it ate from. A tap on
 * it sends it running off that side (visible all the way) and away for 150 to 210 s, and gives
 * back a figure it had only half eaten; a tap on the figure or the droppings gives the figure
 * back. It comes back in from either edge to a new corner. A figure is eaten at most once until
 * it is given back; with no side it can reach, it wanders. There is no setting to turn this
 * off, and no motion setting is read.
 */
import { T } from '../art/sprites.generated'

export type DinoState = 'home' | 'walking' | 'chomping' | 'fleeing' | 'gone' | 'returning'
/** 'normal': the dashboard's rules. 'eager': sets off within 1.5 s and eats every time (one per
 *  screen, owner 2026-12-14). 'wanderer': wanders on its first trip, then eats one approach in four. */
export type Temperament = 'normal' | 'eager' | 'wanderer'
export const WANDERER_APPETITE = 0.25
export type Side = 'left' | 'right'
type Plan = 'approach' | 'arriveFigure' | 'bite' | 'wanderBack' | 'homeAfterWander' | 'homeAfterReturn' | 'gone' | 'comeBack'

/** The tile in the dinosaur layer's own pixels: its size, the dinosaur's size, and the figure's box. */
export interface Geometry {
  W: number
  H: number
  w: number
  h: number
  figureLeft: number
  figureRight: number
  figureTop: number
  figureBottom: number
}

interface Point { x: number; y: number }

export interface Dino {
  state: DinoState
  facing: Side
  /** The side of the figure it eats from (and runs off). */
  side: Side
  /** Its corner while it waits. */
  home: Point
  /** The current move: (x0, y0) at t0 to (x1, y1) at t1. */
  x0: number
  y0: number
  x1: number
  y1: number
  t0: number
  t1: number
  /** When `then` happens. */
  next: number
  then: Plan
  /** How much of the figure is eaten, 0 to 1. */
  eaten: number
  bites: number
  droppings: boolean
  temperament: Temperament
  /** Approaches made so far. */
  trips: number
}

export type DinoEvent = { kind: 'tick' } | { kind: 'tapDino' } | { kind: 'tapFigure' }

const lerp = (a: number, b: number, r: number) => a + (b - a) * r
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** rand < .25 bottom right, < .5 top right, < .75 bottom left, else top left. */
function cornerFor(g: Geometry, r: number): Point {
  const right = r < 0.5
  const bottom = r < 0.25 || (r >= 0.5 && r < 0.75)
  return { x: right ? Math.max(0, g.W - g.w - 8) : 8, y: bottom ? Math.max(0, g.H - g.h - 4) : 4 }
}

function eatY(g: Geometry): number {
  return clamp(g.figureBottom - g.h * 0.85, 0, Math.max(0, g.H - g.h))
}

/** Where the sprite stands to eat from `side` with `eaten` gone; null when that side has no room. */
function mouthX(g: Geometry, side: Side, eaten: number): number | null {
  const width = g.figureRight - g.figureLeft
  if (width <= 0) return null
  if (side === 'right') {
    if (g.figureRight - T.SLIVER + g.w > g.W) return null
    return g.figureLeft + width * (1 - eaten) - T.SLIVER
  }
  if (g.figureLeft + T.SLIVER - g.w < 0) return null
  return g.figureLeft + width * eaten + T.SLIVER - g.w
}

export function xAt(d: Dino, now: number): number {
  if (now >= d.t1 || d.t1 <= d.t0) return now >= d.t1 ? d.x1 : d.x0
  if (now <= d.t0) return d.x0
  return lerp(d.x0, d.x1, (now - d.t0) / (d.t1 - d.t0))
}

export function yAt(d: Dino, now: number): number {
  if (now >= d.t1 || d.t1 <= d.t0) return now >= d.t1 ? d.y1 : d.y0
  if (now <= d.t0) return d.y0
  return lerp(d.y0, d.y1, (now - d.t0) / (d.t1 - d.t0))
}

export function mount(now: number, g: Geometry, rand: () => number, temperament: Temperament = 'normal'): Dino {
  const home = cornerFor(g, rand())
  const wait = temperament === 'eager' ? lerp(800, 1500, rand()) : lerp(2500, 7000, rand())
  return {
    state: 'home', facing: home.x > g.W / 2 ? 'left' : 'right', side: 'right', home,
    x0: home.x, y0: home.y, x1: home.x, y1: home.y, t0: now, t1: now,
    next: now + wait, then: 'approach', eaten: 0, bites: 0, droppings: false, temperament, trips: 0,
  }
}

function walkTo(d: Dino, p: Point, state: DinoState, then: Plan, at: number): Dino {
  const x = xAt(d, at)
  const y = yAt(d, at)
  const ms = clamp(Math.hypot(p.x - x, p.y - y) / T.SPEED, 500, 6000)
  const facing: Side = p.x > x ? 'right' : p.x < x ? 'left' : d.facing
  return { ...d, state, then, facing, x0: x, y0: y, x1: p.x, y1: p.y, t0: at, t1: at + ms, next: at + ms }
}

function stay(d: Dino, at: number): Pick<Dino, 'x0' | 'y0' | 'x1' | 'y1' | 't0' | 't1'> {
  const x = xAt(d, at)
  const y = yAt(d, at)
  return { x0: x, y0: y, x1: x, y1: y, t0: at, t1: at }
}

/** Runs off the side it ate from (from home, the nearer edge). */
function leave(d: Dino, at: number, g: Geometry): Dino {
  const x = xAt(d, at)
  const y = yAt(d, at)
  const side: Side = d.state === 'chomping' || d.eaten > 0 || d.droppings ? d.side : x + g.w / 2 > g.W / 2 ? 'right' : 'left'
  const to = side === 'right' ? g.W + 8 : -g.w - 8
  // Always at full running speed (the dashboard's 1.5 s floor turned the phone's short runs from a
  // corner into a stroll; owner 2026-12-14): only a tiny floor so the run is still seen.
  const ms = clamp(Math.abs(to - x) / T.RUN_SPEED, 120, T.RUN_MAX_MS)
  return { ...d, state: 'fleeing', side, facing: side, then: 'gone', x0: x, y0: y, x1: to, y1: y, t0: at, t1: at + ms, next: at + ms }
}

function wander(d: Dino, at: number, g: Geometry, rand: () => number): Dino {
  const spot = { x: lerp(0, Math.max(0, g.W - g.w), rand()), y: lerp(0, Math.max(0, g.H - g.h), rand()) }
  return walkTo(d, spot, 'walking', 'wanderBack', at)
}

function fire(d: Dino, g: Geometry, rand: () => number): Dino {
  const at = d.next
  switch (d.then) {
    case 'approach': {
      const trip = { ...d, trips: d.trips + 1 }
      if (d.droppings || d.eaten >= 1) return wander(trip, at, g, rand)
      if (d.temperament === 'wanderer' && (d.trips === 0 || rand() >= WANDERER_APPETITE)) return wander(trip, at, g, rand)
      const want: Side = rand() < 0.5 ? 'right' : 'left'
      const other: Side = want === 'right' ? 'left' : 'right'
      const side = mouthX(g, want, 0) !== null ? want : mouthX(g, other, 0) !== null ? other : null
      if (!side) return wander(trip, at, g, rand)
      const x = mouthX(g, side, 0) ?? 0
      return walkTo({ ...trip, side }, { x, y: eatY(g) }, 'walking', 'arriveFigure', at)
    }
    case 'arriveFigure': {
      const bites = Math.max(2, Math.ceil(lerp(T.EAT_MIN_MS, T.EAT_MAX_MS, rand()) / T.BITE_MS))
      // Facing the figure: from the right it looks left, from the left it looks right.
      return { ...d, ...stay(d, at), state: 'chomping', facing: d.side === 'right' ? 'left' : 'right', eaten: 0, bites, then: 'bite', next: at + T.BITE_MS }
    }
    case 'bite': {
      const eaten = Math.min(1, d.eaten + 1 / Math.max(1, d.bites))
      const x = mouthX(g, d.side, eaten) ?? xAt(d, at)
      const y = yAt(d, at)
      const moved: Dino = { ...d, eaten, x0: xAt(d, at), y0: y, x1: x, y1: y, t0: at, t1: at + 300 }
      if (eaten >= 1) return leave({ ...moved, droppings: true }, at, g)
      return { ...moved, next: at + T.BITE_MS, then: 'bite' }
    }
    case 'wanderBack':
      return walkTo(d, d.home, 'walking', 'homeAfterWander', at)
    case 'homeAfterWander':
      return { ...d, ...stay(d, at), state: 'home', then: 'approach', next: at + lerp(6000, 12000, rand()) }
    case 'homeAfterReturn':
      return { ...d, ...stay(d, at), state: 'home', then: 'approach', next: at + lerp(4000, 9000, rand()) }
    case 'gone':
      return { ...d, ...stay(d, at), state: 'gone', then: 'comeBack', next: at + lerp(T.AWAY_MIN_MS, T.AWAY_MAX_MS, rand()) }
    case 'comeBack': {
      const fromRight = rand() < 0.5
      const start = { x: fromRight ? g.W + 24 : -g.w - 24, y: lerp(0, Math.max(0, g.H - g.h), rand()) }
      const home = cornerFor(g, rand())
      const placed: Dino = { ...d, home, x0: start.x, y0: start.y, x1: start.x, y1: start.y, t0: at, t1: at }
      return walkTo(placed, home, 'returning', 'homeAfterReturn', at)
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

/** How long the component may sleep before the next tick: the running step while the dinosaur moves
 *  or chews (legs and jaws animate), otherwise until its next planned moment. An idle tile costs nothing. */
export function nextTickIn(d: Dino, now: number): number {
  const moving = d.state === 'walking' || d.state === 'returning' || d.state === 'fleeing' || d.state === 'chomping'
  if (moving) return T.RUN_STEP_MS
  return Math.max(T.RUN_STEP_MS, d.next - now)
}
