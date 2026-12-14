import { Hono } from 'hono'
import type { Env } from '../env'
import type { AppOptions } from '../options'

/** Filled in by the google task. */
export function googleRoutes(_opts: AppOptions): Hono<{ Bindings: Env }> {
  return new Hono<{ Bindings: Env }>()
}
