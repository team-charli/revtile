/** The RevTile Worker this CLI installs, carried inside the CLI itself (npm, the single-file
 *  binaries and Homebrew alike): wrangler's bundle of worker/ at this version, the wrangler.jsonc
 *  that runs it, and the workerd and wrangler versions `revtile up` pins. Built by
 *  scripts/build-worker.ts; test/worker-release.test.ts fails when worker/ changed since. */
import bundle from '../worker/revtile-worker.js' with { type: 'text' }
import config from '../worker/wrangler.jsonc' with { type: 'text' }
import release from '../worker/release.json'

function asText(v: unknown, name: string): string {
  if (typeof v !== 'string') throw new Error(`the embedded ${name} is not text`)
  return v
}

export interface WorkerRelease {
  version: string
  sourceHash: string
  workerd: string
  wrangler: string
  /** revtile-worker.js */
  bundle: string
  /** wrangler.jsonc as released; `revtile up` keeps the owner's own settings over it. */
  config: string
}

export const WORKER_RELEASE: WorkerRelease = {
  version: release.version,
  sourceHash: release.sourceHash,
  workerd: release.workerd,
  wrangler: release.wrangler,
  bundle: asText(bundle, 'revtile-worker.js'),
  config: asText(config, 'wrangler.jsonc'),
}
