#!/usr/bin/env bun
/** Builds the released Worker the CLI carries (cli/worker/): wrangler's own bundle of worker/
 *  (`wrangler deploy --dry-run`, exactly what a deploy would upload), a wrangler.jsonc that runs
 *  that bundle as it is, and release.json (the version, the sources' fingerprint, and the workerd
 *  and wrangler versions `revtile up` installs). Run after any change under worker/src:
 *  `bun cli/scripts/build-worker.ts`. A CLI test fails when the fingerprint is stale. */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseJsonc } from '../src/jsonc'
import { workerSourceHash } from './worker-hash'

const root = join(import.meta.dir, '..', '..')
const workerDir = join(root, 'worker')
const outDir = join(root, 'cli', 'worker')
const version = (JSON.parse(readFileSync(join(root, 'cli', 'package.json'), 'utf8')) as { version: string }).version
const installed = (pkg: string): string =>
  (JSON.parse(readFileSync(join(workerDir, 'node_modules', pkg, 'package.json'), 'utf8')) as { version: string }).version

const tmp = mkdtempSync(join(tmpdir(), 'revtile-build-'))
try {
  const proc = Bun.spawnSync(['wrangler', 'deploy', '--dry-run', '--outdir', tmp], { cwd: workerDir, stdout: 'pipe', stderr: 'pipe' })
  if (proc.exitCode !== 0) throw new Error(`wrangler deploy --dry-run failed:\n${proc.stderr.toString()}${proc.stdout.toString()}`)
  const bundle = readFileSync(join(tmp, 'entry.js'), 'utf8')
  writeFileSync(join(outDir, 'revtile-worker.js'), `// RevTile Worker ${version}: wrangler's bundle of worker/ (built by cli/scripts/build-worker.ts). Do not edit.\n${bundle}`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}

const source = parseJsonc(readFileSync(join(workerDir, 'wrangler.jsonc'), 'utf8')) as Record<string, unknown>
const { $schema: _schema, main: _main, ...rest } = source
const d1 = (rest.d1_databases as { binding: string }[]).map((d) => ({ binding: d.binding }))
const config = { name: rest.name, main: 'revtile-worker.js', no_bundle: true, ...rest, d1_databases: d1 }
writeFileSync(join(outDir, 'wrangler.jsonc'), JSON.stringify(config, null, 2) + '\n')

const release = { version, sourceHash: workerSourceHash(workerDir), workerd: installed('workerd'), wrangler: installed('wrangler') }
writeFileSync(join(outDir, 'release.json'), JSON.stringify(release, null, 2) + '\n')
console.log(`built the RevTile ${version} Worker (workerd ${release.workerd}, wrangler ${release.wrangler})`)
