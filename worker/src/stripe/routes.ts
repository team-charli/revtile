import { Hono } from 'hono'
import type { Env } from '../env'
import type { AppOptions } from '../options'

/** Filled in by the stripe task. */
export function stripeRoutes(_opts: AppOptions): Hono<{ Bindings: Env }> {
  return new Hono<{ Bindings: Env }>()
}
