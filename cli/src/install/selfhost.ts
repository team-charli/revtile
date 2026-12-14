/** The one workerd process a self-hosted RevTile runs as. `revtile up --self-host` records it in
 *  .revtile-workerd.json, and only ever stops a process whose command line is that workerd serving
 *  this folder's data: a recorded id that now belongs to another program is left alone. */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Io } from '../io'

export const PROCESS_FILE = '.revtile-workerd.json'
export const LOG_FILE = '.revtile-workerd.log'
export const STATE_DIR = '.revtile-state'

export interface ProcessRecord {
  pid: number
  port: number
  instance: string
  startedAt: string
}

export const workerdBinary = (dir: string): string => join(dir, 'node_modules', 'workerd', 'bin', 'workerd')

export function readProcess(dir: string): ProcessRecord | null {
  const path = join(dir, PROCESS_FILE)
  if (!existsSync(path)) return null
  try {
    const o = JSON.parse(readFileSync(path, 'utf8')) as Partial<ProcessRecord>
    if (typeof o.pid !== 'number' || typeof o.port !== 'number') return null
    return { pid: o.pid, port: o.port, instance: String(o.instance ?? ''), startedAt: String(o.startedAt ?? '') }
  } catch { return null }
}

export function writeProcess(dir: string, record: ProcessRecord): void {
  writeFileSync(join(dir, PROCESS_FILE), JSON.stringify(record, null, 2) + '\n')
}

export function forgetProcess(dir: string): void {
  rmSync(join(dir, PROCESS_FILE), { force: true })
}

/** Whether `pid` is this folder's workerd: running, and its command line names this folder's data. */
export async function isOurs(io: Io, dir: string, pid: number): Promise<boolean> {
  if (!io.processAlive(pid)) return false
  const command = await io.processCommand(pid)
  return command !== null && command.includes('workerd') && command.includes(`--data-dir ${join(dir, STATE_DIR)}`)
}

/** Stops this folder's workerd, if it runs: SIGTERM, then SIGKILL after 10 seconds. */
export async function stopOurs(io: Io, dir: string): Promise<'stopped' | 'not running'> {
  const record = readProcess(dir)
  if (!record || !(await isOurs(io, dir, record.pid))) {
    forgetProcess(dir)
    return 'not running'
  }
  const signal = new AbortController().signal
  io.kill(record.pid, 'SIGTERM')
  for (let i = 0; i < 40 && io.processAlive(record.pid); i++) await io.sleep(250, signal)
  if (io.processAlive(record.pid)) {
    io.kill(record.pid, 'SIGKILL')
    for (let i = 0; i < 20 && io.processAlive(record.pid); i++) await io.sleep(100, signal)
  }
  forgetProcess(dir)
  return 'stopped'
}

/** The workerd command for this folder: absolute paths, so `isOurs` can recognise it later. */
export function serveArgs(dir: string, port: number, secretsPath: string): string[] {
  return ['serve', '--experimental', '-s', `http=127.0.0.1:${port}`, '--env-file', secretsPath, '--data-dir', join(dir, STATE_DIR), join(dir, 'wrangler.jsonc')]
}

/** The log's size now, so a failed start can show only what this start wrote. */
export function logOffset(dir: string): number {
  const path = join(dir, LOG_FILE)
  return existsSync(path) ? statSync(path).size : 0
}

export function logSince(dir: string, offset: number): string {
  const path = join(dir, LOG_FILE)
  if (!existsSync(path)) return ''
  return readFileSync(path).subarray(offset).toString('utf8').trim().split('\n').slice(-15).join('\n')
}
