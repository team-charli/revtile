/** The pair URL the CLI shows as a QR code and the app scans:
 *  revtile://pair?u=<server URL>&t=<device token>&n=<server name>. */
import type { Env } from './env'

/** This server's public URL: REVTILE_URL when set, else the origin the request came in on. */
export function serverUrl(env: Env, requestUrl: string): string {
  const configured = env.REVTILE_URL?.trim()
  return (configured ? configured : new URL(requestUrl).origin).replace(/\/+$/, '')
}

export function pairUrlFor(server: string, token: string): string {
  const name = new URL(server).host
  return `revtile://pair?u=${encodeURIComponent(server)}&t=${encodeURIComponent(token)}&n=${encodeURIComponent(name)}`
}
