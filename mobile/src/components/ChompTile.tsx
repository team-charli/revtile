/**
 * A money tile with its dinosaur. The figure is measured where it lands; the dinosaur's brain
 * (src/dino/brain.ts) runs on a 70 ms tick, the dashboard's running step. The eaten part is a
 * black cover over the figure from its right edge; the figure's text and its accessibility
 * label never change. A whole figure eaten leaves droppings, and a tap on them or the figure
 * gives it back. A tap on the dinosaur chases it off.
 */
import { useIsFocused } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native'
import { SPRITES, T, type DinoKind } from '../art/sprites.generated'
import { type Dino, type Geometry, mount, step, xAt } from '../dino/brain'
import { theme } from '../theme'
import { Sprite, sizeOf } from './Sprite'

const PX = 3
const TICK_MS = T.RUN_STEP_MS

interface Props {
  label: string
  value: string
  others?: string[]
  kind: DinoKind
}

export function ChompTile({ label, value, others = [], kind }: Props) {
  const [tile, setTile] = useState<{ w: number; h: number } | null>(null)
  const [fig, setFig] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const dino = useRef<Dino | null>(null)
  // The tick stops while another screen covers Home; the brain catches up from the clock on return.
  const focused = useIsFocused()
  const sprite = SPRITES[kind]
  const size = useMemo(() => (sprite ? sizeOf(sprite) : { w: 0, h: 0 }), [sprite])
  const dw = size.w * PX
  const dh = size.h * PX

  const geo: Geometry | null = tile && fig ? { W: tile.w, w: dw, figureLeft: fig.x, figureRight: fig.x + fig.w } : null

  useEffect(() => {
    if (!geo || !focused) return
    if (!dino.current) dino.current = mount(Date.now(), geo, Math.random)
    const id = setInterval(() => {
      const t = Date.now()
      if (dino.current) dino.current = step(dino.current, { kind: 'tick' }, t, geo, Math.random)
      setNow(t)
    }, TICK_MS)
    return () => clearInterval(id)
  }, [geo?.W, geo?.figureLeft, geo?.figureRight, geo?.w, focused])

  const tap = (kindOf: 'tapDino' | 'tapFigure') => {
    if (!geo || !dino.current) return
    const t = Date.now()
    dino.current = step(dino.current, { kind: kindOf }, t, geo, Math.random)
    setNow(t)
  }

  const d = dino.current
  const x = d ? xAt(d, now) : 0
  const moving = d?.state === 'walking' || d?.state === 'returning' || d?.state === 'fleeing'
  const legPeriod = d?.state === 'fleeing' ? 120 : 240
  const legShift = moving && Math.floor(now / (legPeriod / 2)) % 2 === 1 ? 1 : 0
  const jaw = d?.state === 'chomping' && Math.floor(now / 180) % 2 === 0 ? 'open' : 'closed'
  const eaten = d?.eaten ?? 0
  const top = tile ? Math.max(0, tile.h - dh - 4) : 0

  return (
    <Pressable
      style={styles.tile}
      onLayout={(e: LayoutChangeEvent) => setTile({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onPress={() => tap('tapFigure')}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.figureRow}>
        <View onLayout={(e) => { const l = e.nativeEvent.layout; setFig({ x: l.x + theme.tilePad, y: l.y, w: l.width, h: l.height }) }}>
          <Text style={styles.figure}>{value}</Text>
          {eaten > 0 ? <View pointerEvents="none" style={[styles.cover, { width: `${Math.min(100, eaten * 100)}%` }]} /> : null}
          {d?.droppings ? (
            <Pressable style={styles.poop} onPress={() => tap('tapFigure')} accessibilityLabel={`A dinosaur ate the ${label.toLowerCase()}. Tap to get it back.`}>
              <Sprite name="poop" px={PX} />
              <Text style={styles.hint}>tap to get it back</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      {others.length ? <Text style={styles.others}>{others.join(' · ')}</Text> : null}
      {d && d.state !== 'gone' && sprite ? (
        <Pressable
          onPress={() => tap('tapDino')}
          accessibilityRole="button"
          accessibilityLabel={`A ${sprite.name ?? 'dinosaur'} is after your money. Tap to chase it away.`}
          style={[styles.dino, { left: Math.round(x), top, width: dw, height: dh }]}
          hitSlop={8}
        >
          <Sprite name={kind} px={PX} jaw={jaw} legShift={legShift} flip={d.facing === 'right'} />
        </Pressable>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: { ...theme.card, minHeight: 132, overflow: 'hidden' },
  label: theme.label,
  figureRow: { flexDirection: 'row', marginTop: 6 },
  figure: theme.big,
  cover: { position: 'absolute', right: 0, top: 0, bottom: 0, backgroundColor: theme.colors.card },
  poop: { position: 'absolute', alignSelf: 'center', top: 4, alignItems: 'center' },
  hint: { color: theme.colors.green, fontFamily: theme.font, fontSize: 10, marginTop: 2 },
  others: { ...theme.small, marginTop: 4 },
  dino: { position: 'absolute' },
})
