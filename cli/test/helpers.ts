/** A fake terminal for `run(argv, io)`: captured stdout and stderr, a chosen environment, stdin
 *  as a string or a hidden prompt answer, and a sleep the test can watch. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Io } from '../src/io'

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
}

export function tempHome(): string {
  return mkdtempSync(join(tmpdir(), 'revtile-cli-'))
}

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
    fetch: (input, init) => fetch(input, init),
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
  }
  return io
}

/** Strips ANSI escape codes. */
export function plain(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
}
