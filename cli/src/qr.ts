/** A QR code for the terminal: two module rows per text row (half blocks), light modules drawn
 *  and dark ones left blank, with a quiet zone, so it scans on a dark terminal background. */
import QR from 'qrcode'

const QUIET = 2

export function qrLines(text: string): string[] {
  const m = QR.create(text, { errorCorrectionLevel: 'L' }).modules
  const n = m.size
  const dark = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < n && c < n && m.get(r, c) === 1
  const lines: string[] = []
  for (let r = -QUIET; r < n + QUIET; r += 2) {
    let line = ''
    for (let c = -QUIET; c < n + QUIET; c++) {
      const top = !dark(r, c)
      const bottom = !dark(r + 1, c) && r + 1 < n + QUIET
      line += top && bottom ? '█' : top ? '▀' : bottom ? '▄' : ' '
    }
    lines.push(line)
  }
  return lines
}
