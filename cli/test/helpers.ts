/** A fake terminal for `run(argv, io)`: captured stdout and stderr, a chosen environment, stdin
 *  as a string or a hidden prompt answer, and a sleep the test can watch. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ExecResult, Io } from '../src/io'

export interface TestIo extends Io {
  out(): string
  errs(): string
  /** Every URL the command asked to open in a browser. */
  opened: string[]
  /** How many times the command slept, and for how long each time. */
  sleeps: number[]
  /** Aborts the command's interrupt signal, as Ctrl-C does. */
  ctrlC(): void
  /** The prompts the command showed for hidden input. */
  prompts: string[]
  /** Every program the command ran, in order (exec and spawnDetached). */
  runs: { cmd: string; args: string[]; cwd: string; detached: boolean }[]
  /** The fake process table: pid → command line, while it runs. */
  processes: Map<number, string>
  /** Every signal sent, in order. */
  signals: { pid: number; signal: string }[]
}

export interface TestIoOptions {
  env?: Record<string, string | undefined>
  home?: string
  /** Piped stdin. */
  stdin?: string
  /** The answer typed at a hidden prompt (stdin is a terminal). */
  typed?: string
  tty?: boolean
  now?: number
  /** Called on every sleep, after it is counted; a test can ctrlC() from here. */
  onSleep?: (io: TestIo, count: number) => void | Promise<void>
  /** Stands in for the network. */
  fetch?: (input: string, init?: RequestInit) => Promise<Response>
  /** Answers each program run; the default exits 0 with no output. */
  exec?: (cmd: string, args: readonly string[], cwd: string) => ExecResult | Promise<ExecResult>
  /** Ports something else listens on. */
  busyPorts?: number[]
  /** Called when the command starts a detached program; return false to have it exit at once. */
  onSpawn?: (pid: number, cmd: string, args: readonly string[]) => boolean | void
  /** Whether a process ignores SIGTERM (it then needs SIGKILL). */
  stubborn?: boolean
}

export function tempHome(): string {
  return mkdtempSync(join(tmpdir(), 'revtile-cli-'))
}

let nextPid = 4000

export function makeIo(opts: TestIoOptions = {}): TestIo {
  let out = ''
  let err = ''
  const ctrl = new AbortController()
  const tty = opts.tty ?? false
  const io: TestIo = {
    write: (s) => { out += s },
    error: (s) => { err += s },
    env: { HOME: opts.home, ...opts.env },
    homedir: opts.home ?? tempHome(),
    platform: 'darwin',
    stdoutIsTTY: tty,
    stderrIsTTY: tty,
    stdinIsTTY: opts.typed !== undefined,
    readStdin: async () => opts.stdin ?? '',
    promptHidden: async (q) => { io.prompts.push(q); return opts.typed ?? '' },
    fetch: (input, init) => (opts.fetch ?? fetch)(input, init),
    now: () => opts.now ?? Date.now(),
    sleep: async (ms, signal) => {
      io.sleeps.push(ms)
      if (opts.onSleep) await opts.onSleep(io, io.sleeps.length)
      if (signal.aborted) return
      await new Promise((r) => setTimeout(r, 1))
    },
    interrupt: () => ctrl.signal,
    openUrl: (url) => { io.opened.push(url) },
    out: () => out,
    errs: () => err,
    opened: [],
    sleeps: [],
    prompts: [],
    ctrlC: () => ctrl.abort(),
    runs: [],
    exec: async (cmd, args, o) => {
      io.runs.push({ cmd, args: [...args], cwd: o.cwd, detached: false })
      return opts.exec ? await opts.exec(cmd, args, o.cwd) : { code: 0, output: '' }
    },
    spawnDetached: (cmd, args, o) => {
      io.runs.push({ cmd, args: [...args], cwd: o.cwd, detached: true })
      const pid = nextPid++
      if (opts.onSpawn?.(pid, cmd, args) !== false) io.processes.set(pid, [cmd, ...args].join(' '))
      return pid
    },
    processes: new Map(),
    signals: [],
    processAlive: (pid) => io.processes.has(pid),
    processCommand: async (pid) => io.processes.get(pid) ?? null,
    kill: (pid, signal) => {
      io.signals.push({ pid, signal })
      if (signal === 'SIGKILL' || !opts.stubborn) io.processes.delete(pid)
    },
    portFree: async (port) => !(opts.busyPorts ?? []).includes(port) && ![...io.processes.values()].some((c) => c.includes(`127.0.0.1:${port}`)),
  }
  return io
}

/** Strips ANSI escape codes. */
export function plain(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
}
