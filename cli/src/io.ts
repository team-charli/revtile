/** Everything a command touches outside itself, so tests can stand in for the terminal, the
 *  clock and the network. `realIo()` is the process's own. Node APIs only, so the npm build runs
 *  under Node as well as Bun. */
import { spawn } from 'node:child_process'
import { closeSync, openSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir } from 'node:os'

export interface Io {
  /** stdout, as given (no newline added). */
  write(s: string): void
  /** stderr, as given. */
  error(s: string): void
  env: Record<string, string | undefined>
  homedir: string
  platform: string
  stdoutIsTTY: boolean
  stderrIsTTY: boolean
  stdinIsTTY: boolean
  /** All of piped stdin. */
  readStdin(): Promise<string>
  /** Asks on stderr and reads one line from the terminal without echoing it. */
  promptHidden(question: string): Promise<string>
  fetch(input: string, init?: RequestInit): Promise<Response>
  now(): number
  /** Waits, or less if `signal` aborts first. */
  sleep(ms: number, signal: AbortSignal): Promise<void>
  /** A signal that aborts on Ctrl-C (SIGINT or SIGTERM), for commands that run until stopped. */
  interrupt(): AbortSignal
  /** Opens a URL in the default browser; failures are the caller's to ignore. */
  openUrl(url: string): void
  /** Runs a program to the end: its exit code and its stdout and stderr together. Never a shell. */
  exec(cmd: string, args: readonly string[], opts: { cwd: string }): Promise<ExecResult>
  /** Starts a program that outlives this one, its output appended to `log`. Its process id. */
  spawnDetached(cmd: string, args: readonly string[], opts: { cwd: string; log: string }): number
  /** Whether a process with this id is running. */
  processAlive(pid: number): boolean
  /** The command line of a running process, or null when it can't be read. */
  processCommand(pid: number): Promise<string | null>
  /** Sends a signal to one process. */
  kill(pid: number, signal: 'SIGTERM' | 'SIGKILL'): void
  /** Whether nothing listens on 127.0.0.1:port. */
  portFree(port: number): Promise<boolean>
}

export interface ExecResult {
  code: number
  output: string
}

export class CliError extends Error {
  /** `transient`: the network or the server failed this once; a poll may try again. */
  constructor(message: string, readonly code = 1, readonly transient = false) {
    super(message)
  }
}

async function readAll(stream: NodeJS.ReadStream): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of stream as AsyncIterable<unknown>) {
    if (typeof chunk === 'string') chunks.push(Buffer.from(chunk))
    else if (chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

function promptHidden(question: string): Promise<string> {
  const stdin = process.stdin
  process.stderr.write(question)
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') return readAll(stdin)
  return new Promise((resolve, reject) => {
    let buf = ''
    const finish = (): void => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.off('data', onData)
      process.stderr.write('\n')
    }
    const onData = (chunk: Buffer | string): void => {
      for (const ch of typeof chunk === 'string' ? chunk : chunk.toString('utf8')) {
        if (ch === '\r' || ch === '\n' || ch === '\u0004') { finish(); resolve(buf); return }
        if (ch === '\u0003') { finish(); reject(new CliError('Cancelled.', 130)); return }
        if (ch === '\u007f' || ch === '\b') { buf = buf.slice(0, -1); continue }
        if (ch < ' ') continue
        buf += ch
      }
    }
    stdin.setRawMode(true)
    stdin.resume()
    stdin.on('data', onData)
  })
}

let interruptCtrl: AbortController | null = null

export function realIo(): Io {
  return {
    write: (s) => { process.stdout.write(s) },
    error: (s) => { process.stderr.write(s) },
    env: process.env,
    homedir: process.env.HOME?.trim() || homedir(),
    platform: process.platform,
    stdoutIsTTY: Boolean(process.stdout.isTTY),
    stderrIsTTY: Boolean(process.stderr.isTTY),
    stdinIsTTY: Boolean(process.stdin.isTTY),
    readStdin: () => readAll(process.stdin),
    promptHidden,
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    sleep: (ms, signal) => new Promise((resolve) => {
      if (signal.aborted) { resolve(); return }
      const t = setTimeout(done, ms)
      function done(): void { clearTimeout(t); signal.removeEventListener('abort', done); resolve() }
      signal.addEventListener('abort', done, { once: true })
    }),
    interrupt: () => {
      if (!interruptCtrl) {
        const ctrl = new AbortController()
        interruptCtrl = ctrl
        const stop = (): void => { ctrl.abort() }
        process.once('SIGINT', stop)
        process.once('SIGTERM', stop)
      }
      return interruptCtrl.signal
    },
    openUrl: (url) => {
      const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
        : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')]]
        : ['xdg-open', [url]]
      try {
        const child = spawn(cmd, args, { stdio: 'ignore', detached: true, windowsHide: true })
        child.on('error', () => { /* no browser opener: the URL is printed anyway */ })
        child.unref()
      } catch { /* the URL is printed anyway */ }
    },
    exec: (cmd, args, opts) => new Promise((resolve) => {
      let output = ''
      const child = spawn(cmd, [...args], { cwd: opts.cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
      child.stdout.on('data', (d: Buffer) => { output += d.toString('utf8') })
      child.stderr.on('data', (d: Buffer) => { output += d.toString('utf8') })
      child.on('error', (err) => { resolve({ code: 127, output: output + String(err) }) })
      child.on('close', (code) => { resolve({ code: code ?? 1, output }) })
    }),
    spawnDetached: (cmd, args, opts) => {
      const fd = openSync(opts.log, 'a', 0o600)
      try {
        const child = spawn(cmd, [...args], { cwd: opts.cwd, stdio: ['ignore', fd, fd], detached: true, windowsHide: true })
        child.unref()
        return child.pid ?? -1
      } finally { closeSync(fd) }
    },
    processAlive: (pid) => {
      try { process.kill(pid, 0); return true } catch (err) { return (err as NodeJS.ErrnoException).code === 'EPERM' }
    },
    processCommand: (pid) => new Promise((resolve) => {
      if (process.platform === 'win32') { resolve(null); return }
      let out = ''
      const child = spawn('ps', ['-o', 'command=', '-p', String(pid)], { stdio: ['ignore', 'pipe', 'ignore'] })
      child.stdout.on('data', (d: Buffer) => { out += d.toString('utf8') })
      child.on('error', () => resolve(null))
      child.on('close', (code) => resolve(code === 0 && out.trim() ? out.trim() : null))
    }),
    kill: (pid, signal) => { try { process.kill(pid, signal) } catch { /* already gone */ } },
    portFree: (port) => new Promise((resolve) => {
      const server = createServer()
      server.once('error', () => resolve(false))
      server.once('listening', () => server.close(() => resolve(true)))
      server.listen(port, '127.0.0.1')
    }),
  }
}
