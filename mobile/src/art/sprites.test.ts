import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { ART, OUT, renderSprites } from '../../scripts/sync-sprites'

describe('sprites.generated.ts', () => {
  it('equals a fresh sync of the dashboard sprite table (run `bun run sprites` after changing the art)', () => {
    expect(readFileSync(OUT, 'utf8')).toBe(renderSprites(readFileSync(ART, 'utf8')))
  })
})
