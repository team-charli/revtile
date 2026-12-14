#!/usr/bin/env bun
/** Google Play's side of RevTile, done by the agent with the owner's own Google sign-in, so no key
 *  file ever passes through the owner's hands, a chat or a phone. Google mints the service account's
 *  key straight into the Worker folder (git-ignored, mode 600), and `revtile up --google-service-account`
 *  puts it on the Worker.
 *
 *  Before it: the agent runs `gcloud auth login --no-launch-browser` and gives the owner the link it
 *  prints; they sign in on any device and paste back the one-time code Google shows (a sign-in code,
 *  not a key).
 *
 *  bun google-setup.ts --worker-dir <dir> --worker-url <url> --package <com.example.app> [--project <id>]
 *
 *  It: uses --project or creates one; enables the Play Developer, Pub/Sub and IAM APIs; creates the
 *  service account `revtile` with Pub/Sub Admin on the project and Service Account User on itself;
 *  mints its key into <dir>/.revtile-google.json; creates the Pub/Sub topic Play publishes to and the
 *  push subscription to the Worker (google-pubsub.ts); and writes the non-secret settings into
 *  <dir>/wrangler.jsonc. Then it prints the one Play Console screen only the owner can do. */
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setUp } from './google-pubsub'
import { need, parseArgs } from './lib/args'
import type { ServiceAccount } from './lib/jwt'

export interface Run { code: number; out: string }
export type Runner = (args: string[]) => Promise<Run>

export const KEY_FILE = '.revtile-google.json'
const ACCOUNT_ID = 'revtile'

const gcloud: Runner = async (args) => {
  const p = Bun.spawn(['gcloud', ...args, '--quiet'], { stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited])
  return { code, out: (out + err).trim() }
}

async function must(run: Runner, args: string[], okIf?: RegExp): Promise<string> {
  const r = await run(args)
  if (r.code !== 0 && !(okIf && okIf.test(r.out))) throw new Error(`gcloud ${args.join(' ')} failed:\n${r.out}`)
  return r.out
}

export const serviceAccountEmail = (project: string): string => `${ACCOUNT_ID}@${project}.iam.gserviceaccount.com`

/** Every gcloud step but the Pub/Sub ones, in order; the key ends in `keyPath`. */
export async function googleCloudSide(run: Runner, o: { project: string | null; keyPath: string; newProjectId: string }): Promise<{ project: string; email: string }> {
  const account = (await run(['config', 'get-value', 'account'])).out
  if (!account || /unset|\(unset\)/.test(account)) {
    throw new Error('gcloud is not signed in. Run `gcloud auth login --no-launch-browser`, give the owner the link it prints, and enter the code Google shows them.')
  }
  const project = o.project ?? o.newProjectId
  if (!o.project) await must(run, ['projects', 'create', project, '--name', 'RevTile'])
  await must(run, ['services', 'enable', 'androidpublisher.googleapis.com', 'pubsub.googleapis.com', 'iam.googleapis.com', '--project', project])
  const email = serviceAccountEmail(project)
  await must(run, ['iam', 'service-accounts', 'create', ACCOUNT_ID, '--display-name', 'RevTile', '--project', project], /already exists/i)
  await must(run, ['projects', 'add-iam-policy-binding', project, '--member', `serviceAccount:${email}`, '--role', 'roles/pubsub.admin', '--condition', 'None'])
  await must(run, ['iam', 'service-accounts', 'add-iam-policy-binding', email, '--member', `serviceAccount:${email}`, '--role', 'roles/iam.serviceAccountUser', '--project', project])
  await must(run, ['iam', 'service-accounts', 'keys', 'create', o.keyPath, '--iam-account', email, '--project', project])
  return { project, email }
}

/** Writes non-secret settings into wrangler.jsonc's vars, keeping its header comments. */
export function setVars(dir: string, vars: Record<string, string>): void {
  const path = join(dir, 'wrangler.jsonc')
  const text = readFileSync(path, 'utf8')
  const lines = text.split('\n')
  const head = lines.filter((l) => l.trimStart().startsWith('//'))
  const config = JSON.parse(lines.filter((l) => !l.trimStart().startsWith('//')).join('\n')) as { vars?: Record<string, string> }
  config.vars = { ...(config.vars ?? {}), ...vars }
  writeFileSync(path, `${head.join('\n')}${head.length ? '\n' : ''}${JSON.stringify(config, null, 2)}\n`)
}

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2))
  const dir = need(args, 'worker-dir')
  const workerUrl = need(args, 'worker-url')
  const pkg = need(args, 'package')
  const keyPath = join(dir, KEY_FILE)
  const newProjectId = `revtile-${crypto.getRandomValues(new Uint8Array(3)).reduce((s, b) => s + b.toString(16).padStart(2, '0'), '')}`
  const { project, email } = await googleCloudSide(gcloud, { project: args.project ?? null, keyPath, newProjectId })
  chmodSync(keyPath, 0o600)
  const sa = JSON.parse(readFileSync(keyPath, 'utf8')) as ServiceAccount
  // A new key can take a few seconds before Google accepts it.
  let r: Awaited<ReturnType<typeof setUp>> | null = null
  for (let i = 0; i < 6 && !r; i++) {
    try { r = await setUp(sa, project, 'revtile-rtdn', 'revtile-rtdn-push', workerUrl) } catch (err) { if (i === 5) throw err; await Bun.sleep(5000) }
  }
  if (!r) throw new Error('Pub/Sub could not be set up')
  setVars(dir, { GOOGLE_PLAY_PACKAGE_NAME: pkg, GOOGLE_PUBSUB_AUDIENCE: r.audience, GOOGLE_PUBSUB_SERVICE_ACCOUNT: email, GOOGLE_PUBSUB_SUBSCRIPTION: r.subscription })
  if (!existsSync(join(dir, '.gitignore')) || !readFileSync(join(dir, '.gitignore'), 'utf8').includes(KEY_FILE)) writeFileSync(join(dir, '.gitignore'), `${KEY_FILE}\n`, { flag: 'a' })
  console.log(`🦕 Google Cloud is ready (project ${project}).`)
  console.log(`   Next: revtile up --dir ${dir} --google-service-account ${keyPath}  (then delete ${keyPath})`)
  console.log('   For the owner, one screen in Play Console (on any device):')
  console.log(`     1. Users and permissions → Invite new users → ${email} → this app → "View financial data" and "Manage orders and subscriptions" → Invite.`)
  console.log(`     2. Your app → Monetize with Play → Monetization setup → Real-time developer notifications → topic ${r.topic} → Save → Send test notification.`)
}
