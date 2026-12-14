-- The last verified notification from each store, so setup and the doctor can
-- prove a pipe delivers: written by every verified notification (test ones and
-- ignored types included), before anything else is decided about it.

CREATE TABLE pipe_seen (
  store         TEXT PRIMARY KEY CHECK (store IN ('apple', 'google_play', 'stripe')),
  last_seen_at  TEXT NOT NULL,
  last_kind     TEXT NOT NULL
);
