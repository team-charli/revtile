/** Which side (production or sandbox) Home shows: never sandbox for a phone that has not asked for it. */
import type { Environment } from './api'

export function sideFor(server: { includeSandbox: boolean } | null, picked: Environment): Environment {
  return server?.includeSandbox ? picked : 'production'
}

export function startSide(server: { demo: boolean; includeSandbox: boolean } | null): Environment {
  return server?.demo && server.includeSandbox ? 'sandbox' : 'production'
}
