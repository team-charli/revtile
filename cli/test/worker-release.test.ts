import { describe, expect, it } from 'bun:test'
import { join } from 'node:path'
import { workerSourceHash } from '../scripts/worker-hash'
import { parseJsonc } from '../src/jsonc'
import { VERSION } from '../src/version'
import { WORKER_RELEASE } from '../src/worker-release'

describe('the Worker the CLI carries', () => {
  it('was built from worker/ as it is now (else run `bun cli/scripts/build-worker.ts`)', () => {
    expect(WORKER_RELEASE.sourceHash).toBe(workerSourceHash(join(import.meta.dir, '..', '..', 'worker')))
  })
  it('is this CLI\'s version, runs its bundle as it is, and pins workerd and wrangler', () => {
    expect(WORKER_RELEASE.version).toBe(VERSION)
    const config = parseJsonc(WORKER_RELEASE.config) as Record<string, unknown>
    expect(config).toMatchObject({ main: 'revtile-worker.js', no_bundle: true, d1_databases: [{ binding: 'DB' }] })
    expect(WORKER_RELEASE.bundle).toContain('export {')
    expect(WORKER_RELEASE.workerd).toMatch(/^\d+\.\d+\.\d+$/)
    expect(WORKER_RELEASE.wrangler).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
