#!/usr/bin/env node
/** The `revtile` binary: the CLI on this process's terminal. */
import { realIo } from './io'
import { run } from './main'

const code = await run(process.argv.slice(2), realIo())
process.stdout.write('', () => process.exit(code))
