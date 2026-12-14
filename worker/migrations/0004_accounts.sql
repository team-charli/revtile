-- One account token per developer user (RevTile 1.4): the UUID the app puts in
-- Apple's appAccountToken and Play's obfuscatedAccountId, so a customer is one
-- user across every store and the developer keeps its own user ids.

CREATE TABLE account_tokens (
  user_id    TEXT PRIMARY KEY,
  token      TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
