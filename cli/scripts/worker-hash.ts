/** The fingerprint of the Worker's sources that a released Worker was built from: every file under
 *  worker/src, plus worker/wrangler.jsonc and worker/package.json, in path order. */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

function files(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...files(path))
    else out.push(path)
  }
  return out
}

export function workerSourceHash(workerDir: string): string {
  const hash = createHash('sha256')
  for (const path of [...files(join(workerDir, 'src')), join(workerDir, 'wrangler.jsonc'), join(workerDir, 'package.json')]) {
    hash.update(relative(workerDir, path).replaceAll('\\', '/'))
    hash.update('\0')
    hash.update(readFileSync(path))
    hash.update('\0')
  }
  return hash.digest('hex')
}
