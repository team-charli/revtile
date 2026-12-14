-- What setup has proved, for `revtile doctor`'s checklist (GET /admin/setup): the first and last
-- time each milestone happened. Names: token_issued, purchase_verified:<environment>,
-- entitlement_checked, access_granted:<environment>. Written at most once an hour per milestone
-- per isolate, so the entitlement route stays a read.
CREATE TABLE milestones (
  name      TEXT PRIMARY KEY,
  first_at  TEXT NOT NULL,
  last_at   TEXT NOT NULL
);

-- When the phone last told RevTile a notification reached it (it was shown, or tapped).
ALTER TABLE devices ADD COLUMN last_delivered_at TEXT;
