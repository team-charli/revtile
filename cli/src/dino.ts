/** One small pixel dinosaur in the dashboard's colours, drawn with half blocks (two pixels a
 *  character cell), for `revtile status` on a colour terminal. Never drawn without colour. */
import { BRAND, type Hue } from './format'

const SPRITE = [
  '.........GGGGGG.',
  '........GGWGGGGG',
  '........GGGGGGGG',
  '........GGGGG...',
  'G......GGGGGGG..',
  'GG....GDGGGG.G..',
  'GGGDGDGGGGGG....',
  '.GGGGTTTTGG.....',
  '...GGG.GG.......',
  '...GG...GG......',
]
const HUES: Record<string, Hue> = { G: 'green', D: 'greenDark', T: 'teal', W: 'white' }

function rgb(h: Hue): string {
  return BRAND[h].join(';')
}

export const DINO_WIDTH = Math.max(...SPRITE.map((r) => r.length))

/** The sprite as terminal lines, each DINO_WIDTH cells wide. */
export function dinoLines(): string[] {
  const lines: string[] = []
  for (let y = 0; y < SPRITE.length; y += 2) {
    const top = SPRITE[y] ?? ''
    const bottom = SPRITE[y + 1] ?? ''
    let line = ''
    for (let x = 0; x < DINO_WIDTH; x++) {
      const t = HUES[top[x] ?? '.']
      const b = HUES[bottom[x] ?? '.']
      if (!t && !b) line += ' '
      else if (t && !b) line += `\x1b[38;2;${rgb(t)}m▀\x1b[39m`
      else if (!t && b) line += `\x1b[38;2;${rgb(b)}m▄\x1b[39m`
      else if (t === b && t) line += `\x1b[38;2;${rgb(t)}m█\x1b[39m`
      else if (t && b) line += `\x1b[38;2;${rgb(t)};48;2;${rgb(b)}m▀\x1b[39;49m`
    }
    lines.push(line)
  }
  return lines
}
