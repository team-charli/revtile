# 🦏 Triceratops Mode: RevTile on any server

Raptor Mode runs RevTile on Cloudflare. Triceratops Mode runs the same code anywhere Bun or Docker runs: a VPS, a home server, a spare laptop. Your subscriptions live in one SQLite file on that machine.

What stays the same: every store check (Apple's signature chain, Google's Pub/Sub token, Stripe's signature), the paying rule, `GET /entitlement/<user id>`, the events sent to your PostHog, and the reconcile, which runs every 6 hours. The dashboard is the same page as the Claude one, served by the server at `/dashboard/` behind a password.

## Run it

With Docker:

```
cp .env.example .env        # fill in what your stores need
docker compose up -d
```

With Bun (1.3 or newer):

```
bun install
cp .env.example .env
bun --env-file=.env server/src/main.ts
```

It listens on port 8787, or `PORT`. The database is `REVTILE_DB` (default `/data/revtile.sqlite`), and the schema is applied at start-up.

## Settings

`.env.example` lists every setting. The ones particular to this mode:

| Setting | What it does |
|---|---|
| `DASHBOARD_PASSWORD` | The dashboard's password (any user name). Without it the dashboard stays off |
| `REVTILE_DB` | Where the SQLite file lives |
| `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_PROJECT_ID` | Optional. With them, the dashboard's "reached the bank" figures come from your PostHog's Stripe and App Store Connect sources. Without them those figures say "not wired" |
| `POSTHOG_STRIPE_PREFIX`, `POSTHOG_APPLE_PREFIX` | The table prefixes you chose for those PostHog sources (Stripe's is often `stripe`) |

The store settings (`APPLE_*`, `GOOGLE_*`, `STRIPE_*`, `ENTITLEMENT_TOKEN`) mean what they mean in Raptor Mode; see the guides under `skills/revtile/reference/`.

## A public address

Apple, Google and Stripe have to reach your server over HTTPS. Pick one:

- **Your own domain and a reverse proxy** in front of port 8787 (Caddy gets the certificate for you).
- **A tunnel**, if the machine has no public address.

Then point each store at `https://<your address>/apple/notifications`, `/google/rtdn` and `/stripe/webhook`, exactly as in Raptor Mode, and set `REVTILE_URL` to that address.

## Backups

Your subscriptions are the SQLite file. Copy it somewhere safe on a schedule. `sqlite3 revtile.sqlite ".backup backup.sqlite"` makes a consistent copy while the server runs.
