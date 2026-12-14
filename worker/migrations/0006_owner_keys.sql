-- Store keys the owner gives RevTile from a page it serves itself (owner-keys.ts): kept encrypted
-- with AES-GCM under REVTILE_KEY_SECRET, a Worker secret `revtile up` makes, and read as if they
-- were Worker secrets. A secret set on the Worker itself wins over one stored here.
CREATE TABLE owner_keys (
  name        TEXT PRIMARY KEY,
  ciphertext  TEXT NOT NULL,
  iv          TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- One-time links to that page: only the SHA-256 of each link's token is kept.
CREATE TABLE key_links (
  token_hash  TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('google', 'apple', 'stripe')),
  expires_at  TEXT NOT NULL,
  used_at     TEXT
);
