/** What tests (and nothing else) swap in: trust anchors, keys, the network. */
export interface AppOptions {
  /** DER of the root Apple's JWS chain must end in. Default: Apple Root CA G3. */
  appleTrustAnchorDer?: Uint8Array
  /** Google's OIDC signing keys. Default: fetched from Google. */
  googleJwks?: { keys: JsonWebKey[] }
  /** Outbound fetch for store APIs and PostHog. Default: global fetch. */
  fetcher?: typeof fetch
  /** Milliseconds since epoch. Default: Date.now. */
  now?: () => number
  /** The D1 datasets' SQL by id, for the admin API. Default: worker/src/datasets-sql.json. */
  datasetSql?: Record<string, string>
}
