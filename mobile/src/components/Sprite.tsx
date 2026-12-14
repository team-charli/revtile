/** One sprite from the dashboard's table, drawn as SVG rects (one per horizontal colour run). */
import { memo, useMemo } from 'react'
import Svg, { G, Rect } from 'react-native-svg'
import { COLORS, SPRITES, type Sprite as SpriteDef } from '../art/sprites.generated'

interface Run { x: number; y: number; w: number; fill: string }

function runs(rows: readonly string[], ox: number, oy: number): Run[] {
  const out: Run[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x] ?? '.'
      const fill = COLORS[ch]
      if (ch === '.' || !fill) { x++; continue }
      let n = 1
      while (x + n < row.length && row[x + n] === ch) n++
      out.push({ x: ox + x, y: oy + y, w: n, fill })
      x += n
    }
  })
  return out
}

export function sizeOf(s: SpriteDef): { w: number; h: number } {
  let w = 0
  let h = s.body.length
  for (const r of s.body) w = Math.max(w, r.length)
  const parts = [s.legs, s.head && { x: s.head.x, y: s.head.y, rows: s.head.open }, s.head && { x: s.head.x, y: s.head.y, rows: s.head.closed }]
  for (const p of parts) {
    if (!p) continue
    h = Math.max(h, p.y + p.rows.length)
    for (const r of p.rows) w = Math.max(w, p.x + r.length)
  }
  return { w, h }
}

/** Memoised: a sprite redraws only when its frame (jaw, legs, facing) changes, not on every position tick. */
export const Sprite = memo(function Sprite({ name, px, jaw = 'closed', legShift = 0, flip = false }: { name: string; px: number; jaw?: 'closed' | 'open'; legShift?: number; flip?: boolean }) {
  const s = SPRITES[name]
  const drawn = useMemo(() => {
    if (!s) return null
    return {
      size: sizeOf(s),
      body: runs(s.body, 0, 0),
      legs: s.legs ? runs(s.legs.rows, s.legs.x, s.legs.y) : [],
      closed: s.head ? runs(s.head.closed, s.head.x, s.head.y) : [],
      open: s.head ? runs(s.head.open, s.head.x, s.head.y) : [],
    }
  }, [s])
  if (!drawn) return null
  const { w, h } = drawn.size
  // Whole device pixels, no viewBox scaling, so the runs meet edge to edge with no seams.
  const rect = (r: Run, i: number) => <Rect key={i} x={r.x * px} y={r.y * px} width={r.w * px} height={px} fill={r.fill} />
  return (
    <Svg width={w * px} height={h * px} style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <G>{drawn.body.map(rect)}</G>
      <G x={legShift}>{drawn.legs.map(rect)}</G>
      <G>{(jaw === 'open' ? drawn.open : drawn.closed).map(rect)}</G>
    </Svg>
  )
})
