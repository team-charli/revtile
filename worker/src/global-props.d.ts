/** Types `ctx.exports` (and `exports` from `cloudflare:workers` in tests) from the Worker's entry. */
declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import('./entry')
    durableNamespaces: 'Reconciler'
  }
}
