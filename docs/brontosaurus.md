# 🦕 Brontosaurus Mode: bring your own subscriptions

Raptor Mode builds RevTile's Worker and database for you. Brontosaurus Mode is for when you already have a record of who pays, kept by your own backend. You want RevTile's dashboard on top of it, not a second system.

## What the dashboard needs

The dashboard reads five datasets. In Raptor Mode they are SQL against RevTile's D1, run through Claude's Cloudflare connector. In Brontosaurus Mode you swap each one for a query on whatever connector reaches your data, such as Supabase, PostHog, BigQuery or Postgres. It must return the same columns:

| Dataset | One row per | Columns |
|---|---|---|
| `live` | (one row) | `now_utc`, `new_5h`, `new_12h`, `new_24h`, `new_prev_24h` and each `_apple` / `_play` / `_stripe` split, `paying` and its splits, `trials_active`, `trials_end_7d`, `unattributed` |
| `subscriptions` | subscription | the columns of RevTile's `subscriptions` table |
| `events` | change | the columns of RevTile's `events` table, plus the subscription's `store`, `product_id` and `user_id` |
| `stripe_proceeds` | day and type | `day`, `type` (charge, refund, fee), `gross`, `fee`, `net` in USD |
| `apple_proceeds` | report row | as PostHog's App Store Connect sales report |

The columns are defined in [`worker/migrations/0001_init.sql`](../worker/migrations/0001_init.sql). Keep the timestamp shape: ISO-8601 UTC, like `2026-12-14T08:00:00Z`.

## A worked example: Charli

[Charli](https://charli.chat), whose setup RevTile packages, runs in Brontosaurus Mode. Its own billing Worker writes a `subscriptions` table in Supabase, with columns `user_id`, `provider`, `status`, `current_period_end` and `created_at`. It also sends `super.billing.subscription.*` events to PostHog. Charli's dashboard reads the table live through Claude's Supabase connector and the money through PostHog. The mapping is short:

| RevTile | Charli |
|---|---|
| `store` | `provider` (`apple`, `google_play`, `stripe`) |
| `period_end` | `current_period_end` |
| `status` | `status` (`active`, `past_due`, `canceled`) |
| events ledger | PostHog `super.billing.subscription.activated / renewed / canceled` |
| price | a fixed $60, since Charli sells one plan |

Two Charli rules are worth stealing or avoiding on purpose. Charli keeps a 30-day backstop past `current_period_end` before access ends. RevTile's daily reconcile replaces it. Charli also has no status history, so "paying on a past day" is inferred from the current status. RevTile's events ledger replaces that guess.

## Doing it

Run `/revtile brontosaurus` in Claude Code. It asks where your subscriptions live, drafts each dataset's query against your schema, runs each one with you, and creates the dashboard with your queries in place of the D1 ones.

## Send RevTile your sales

For the phone app (and the ledger, the paying rule and the PostHog mirror), deploy the RevTile Worker with no store keys (`/revtile setup` steps 1 to 5, plus `ADMIN_TOKEN`). Then, wherever your backend records a subscription event, send it once:

```
POST <your RevTile>/admin/ingest
Authorization: Bearer <ADMIN_TOKEN>
{
  "eventId": "your-unique-id-for-this-event",
  "store": "apple" | "google_play" | "stripe",
  "storeRef": "your id for the subscription",
  "userId": "your user id",
  "productId": "pro_monthly", "productName": "Pro",
  "type": "started" | "trial_started" | "converted" | "renewed" | "canceled" | "uncanceled" | "billing_issue" | "recovered" | "expired" | "refunded",
  "occurredAt": "2026-12-14T10:00:00Z",
  "priceMicros": 9990000, "currency": "USD",
  "environment": "production" | "sandbox",
  "periodEnd": "2027-01-14T10:00:00Z"
}
```

A retried `eventId` is a duplicate and never notifies twice. `status` and `autoRenew` may be given, and otherwise follow from `type`.

```ts
await fetch(`${REVTILE_URL}/admin/ingest`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(event),
})
```

```python
requests.post(f"{REVTILE_URL}/admin/ingest", json=event, headers={"Authorization": f"Bearer {ADMIN_TOKEN}"}, timeout=10)
```

```
curl -X POST "$REVTILE_URL/admin/ingest" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d @event.json
```
