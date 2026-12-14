-- RevTile's whole record of who pays. Timestamps are ISO-8601 UTC text
-- (YYYY-MM-DDTHH:MM:SSZ). Prices are integer micros of the currency.

CREATE TABLE subscriptions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT,
  store         TEXT NOT NULL CHECK (store IN ('apple', 'google_play', 'stripe')),
  store_ref     TEXT NOT NULL,
  product_id    TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('active', 'trialing', 'grace', 'past_due', 'canceled', 'expired', 'refunded')),
  period_start  TEXT,
  period_end    TEXT,
  grace_until   TEXT,
  auto_renew    INTEGER NOT NULL DEFAULT 1,
  price_micros  INTEGER,
  currency      TEXT,
  environment   TEXT NOT NULL CHECK (environment IN ('production', 'sandbox')),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  UNIQUE (store, store_ref)
);
CREATE INDEX subscriptions_user ON subscriptions (user_id);
CREATE INDEX subscriptions_status_end ON subscriptions (status, period_end);

CREATE TABLE events (
  id              TEXT PRIMARY KEY,
  subscription_id TEXT NOT NULL REFERENCES subscriptions (id),
  store           TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('started', 'trial_started', 'converted', 'renewed', 'canceled', 'uncanceled', 'billing_issue', 'recovered', 'expired', 'refunded')),
  store_type      TEXT NOT NULL,
  occurred_at     TEXT NOT NULL,
  price_micros    INTEGER,
  currency        TEXT,
  received_at     TEXT NOT NULL,
  payload_hash    TEXT NOT NULL UNIQUE
);
CREATE INDEX events_subscription ON events (subscription_id, occurred_at);
CREATE INDEX events_occurred ON events (occurred_at);
