/** The dashboard's pixel volcano, erupting: a burst of lava every few seconds (src/art/eruption.ts). */
import { useIsFocused } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { SPRITES } from '../art/sprites.generated'
import { type Burst, ERUPTION, burst, nextBurstIn, nextFrameIn, particlesAt } from '../art/eruption'
import { Sprite, sizeOf } from './Sprite'

const PX = 3
const HEADROOM = 70

export function Volcano() {
  const focused = useIsFocused()
  const [now, setNow] = useState(() => Date.now())
  const bursts = useRef<Burst[]>([])
  const next = useRef(Date.now() + 600)
  const s = SPRITES.volcano
  const size = s ? sizeOf(s) : { w: 24, h: 13 }
  // The crater: the sprite's lava column, one row down.
  const crater = { x: 11.5 * PX, y: HEADROOM + 1 * PX }

  useEffect(() => {
    if (!focused) return
    // Frames only while lava flies; between eruptions it sleeps until the next one.
    let id: ReturnType<typeof setTimeout>
    const frame = () => {
      const t = Date.now()
      if (t >= next.current) {
        bursts.current = [...bursts.current.filter((b) => t - b.at <= ERUPTION.LIFE_MS), burst(t, crater, Math.random)]
        next.current = t + nextBurstIn(Math.random)
      }
      setNow(t)
      id = setTimeout(frame, nextFrameIn(bursts.current, t, next.current))
    }
    frame()
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused])

  return (
    <View style={{ width: size.w * PX, height: HEADROOM + size.h * PX }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.sprite}>
        <Sprite name="volcano" px={PX} />
      </View>
      {particlesAt(bursts.current, now).map((p, i) => (
        <View key={i} style={[styles.blob, { left: Math.round(p.x / PX) * PX, top: Math.round(p.y / PX) * PX, width: p.size * PX, height: p.size * PX, backgroundColor: p.color }]} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  sprite: { position: 'absolute', left: 0, bottom: 0 },
  blob: { position: 'absolute' },
})
