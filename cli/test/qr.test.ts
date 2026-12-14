import { describe, expect, it } from 'bun:test'
import QR from 'qrcode'
import { qrLines } from '../src/qr'

describe('qrLines', () => {
  it('draws exactly the QR matrix: light modules filled, dark ones blank, inside a 2-module quiet zone', () => {
    const text = 'revtile://pair?u=https%3A%2F%2Frevtile-proof.example.workers.dev&t=AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_abcd&n=revtile-proof.example.workers.dev'
    const m = QR.create(text, { errorCorrectionLevel: 'L' }).modules
    const lines = qrLines(text)
    const width = m.size + 4
    expect(lines.every((l) => [...l].length === width)).toBe(true)
    // Back from half blocks to rows of modules: light = true.
    const rows: boolean[][] = []
    for (const line of lines) {
      const chars = [...line]
      rows.push(chars.map((ch) => ch === '█' || ch === '▀'))
      rows.push(chars.map((ch) => ch === '█' || ch === '▄'))
    }
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        expect(rows[r + 2]?.[c + 2]).toBe(m.get(r, c) !== 1)
      }
    }
    for (const c of [0, 1, width - 2, width - 1]) expect(rows[5]?.[c]).toBe(true)
  })
})
