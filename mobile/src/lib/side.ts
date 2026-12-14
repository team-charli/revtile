/** Which side (production or sandbox) Home shows: never sandbox for a phone that has not asked for it. */
import type { Environment } from './api'

export function sideFor(server: { includeSandbox: boolean } | null, picked: Environment): Environment {
  return server?.includeSandbox ? picked : 'production'
}

/** Every server opens on Production (the built-in demo's sample book lives there; its sandbox side is smaller). */
export function startSide(_server: { demo: boolean; includeSandbox: boolean } | null): Environment {
  return 'production'
}
