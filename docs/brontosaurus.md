# 🦕 Brontosaurus: keep the billing you already have

You already keep a record of who pays: your own backend, RevenueCat, Adapty or anything else stays in charge of your subscriptions. Brontosaurus gives you RevTile on top of it: every sale on your phone's lock screen, the numbers on the phone and in the egg (`revtile egg`), RevTile's ledger and paying rule, and the PostHog mirror if you use PostHog. Nothing about your purchases or access checks changes.

Say "I already have billing" to your agent (or start from `revtile quickstart --mode brontosaurus`). It reads your backend, adds the one call below wherever your backend records a subscription event, puts RevTile up, and pairs your phone. `revtile doctor` shows the sales arriving.

## Send RevTile your sales

Your agent puts RevTile up with no store keys (`revtile up`) and adds this one call to your backend, wherever it records a subscription event, with the RevTile address and admin token from the RevTile folder's `.revtile.env`:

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
