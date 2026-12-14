-- The phone app (RevTile 1.3.0): paired devices and product display names.
-- A device holds only the sha256 of its token; the token is shown once, when
-- it is paired. Demo devices come from POST /demo/pair on the proof server.

CREATE TABLE devices (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  token_hash       TEXT NOT NULL UNIQUE,
  push_token       TEXT,
  notify_types     TEXT NOT NULL,
  include_sandbox  INTEGER NOT NULL DEFAULT 0,
  demo             INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL,
  last_seen_at     TEXT,
  last_push_at     TEXT,
  last_push_error  TEXT
);

CREATE TABLE products (
  store         TEXT NOT NULL CHECK (store IN ('apple', 'google_play', 'stripe')),
  product_id    TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  source        TEXT NOT NULL CHECK (source IN ('store', 'owner')),
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (store, product_id)
);
