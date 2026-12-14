# Changelog

## 1.3.0, unreleased (ships when both store listings are live)

- **RevTile for iPhone and Android.** Pair with `revtile phone` and a QR code; your RevTile's numbers on the phone; every sale on your lock screen through Expo's push service. The dinosaurs come from every side, one eats at once and the rest wander, and a volcano erupts.
- **The server:** paired devices (`/admin/devices`, `/device/*`), a push on each new sale (never on imports), product display names (`/admin/products`), booked money per currency, Brontosaurus ingest (`POST /admin/ingest`), and a rate limit on the phone's routes: 60 requests a minute per address and per device, by Cloudflare's rate-limit binding on Workers and in memory when self-hosted. "See the demo" runs inside the app, on sample data, and talks to no server. Migration `0003_phone.sql`.
- **The CLI:** `revtile phone` (pair, list, revoke, test) and `revtile products` (list, sync, name); `doctor` reports phones.
- **Trilobite Mode:** build the phone app yourself (`docs/trilobite.md`).
- **Setup is one walk from the phone or the computer.** The phone app's "Set up RevTile" and `revtile quickstart` hand your coding agent the same words; a bare setup takes the defaults (Cloudflare, the stores your app's code uses) and asks only for what only you can do.
- **`revtile up` puts the whole server side up, from the Worker the CLI carries.** npm, the single-file binaries and Homebrew all install RevTile with no checkout. It makes the tokens (never shown to you or your agent), deploys, checks that the new version is the one answering, logs the CLI in, and writes your server's `REVTILE_URL` and `REVTILE_ENTITLEMENT_TOKEN`. With no Cloudflare account yet it deploys to a temporary one and prints a link to claim it. Updates keep your settings, secrets and data.
- **`revtile doctor` says what is working**, from what your RevTile has seen itself: the server, each store's notifications, your app asking for account tokens and checking access, a purchase that unlocked access (sandbox or real), and a phone that confirmed a notification arrived.
- **Store keys without a chat.** Your agent sets up Google Play's side with your own Google sign-in: Google creates the key straight into your RevTile folder. Stripe's key goes in once through a one-time page your own RevTile serves, and RevTile then sets up its own Stripe webhook. The App Store works with your bundle id alone.
- **The egg.** The dashboard is now the egg: `revtile egg` opens your numbers with the dinosaurs in your browser. The Claude artifact dashboard and its connectors are gone; the phone and the egg read your RevTile directly.
- **🦏 Triceratops is the same Worker, under workerd.** `revtile up --self-host` runs it on your machine, restarts it with changed settings (stopping only its own process, refusing a busy port), and `revtile down` stops it. The separate Bun server, its Docker files and its `/dashboard/` page are gone. Behind your own proxy, `CLIENT_ADDRESS_HEADER` names the header with the visitor's address.
- **The Worker sets itself up.** It migrates its own database on first start, the D1 binding names no database (wrangler creates `revtile-db`), and the six-hourly reconcile runs on a Durable Object alarm instead of a cron trigger.
- **Your app's side:** `POST /accounts/token` gives each user the token their purchases carry, verification binds to your user (409 `belongs_to_another_account` otherwise), `access` counts test purchases while `paying` counts production only, and a Worker backend can call RevTile over a service binding with no token.

## 1.2.2, 2026-12-14

- The dinosaurs always move. The page no longer reads the system's reduce-motion setting, which on some Macs made the dinosaurs stand still, eat nothing, and vanish when tapped. There is no off switch.
- A tapped dinosaur visibly runs off: it turns to the card's edge and runs there in small steps over 1.5 to 2.6 seconds, legs at double speed.

## 1.2.1, 2026-12-14

- Raptor setup builds again: the Worker's admin API read its SQL from `dashboard/`, which setup doesn't copy. The SQL now lives in `worker/src/datasets-sql.json`, and the dashboard and server read it from there.

## 1.2.0, 2026-12-14

- **The `revtile` CLI.** `status`, `who`, `subs`, `events --follow`, `doctor`, `import stripe` and `import apple`, `export`, and `dashboard`, which opens the dashboard in your browser with no Claude needed. Install with `brew install team-charli/revtile/revtile`, `npm i -g revtile`, or a download from the release.
- **The admin API** on the Worker and the Triceratops server (`/admin/*`, off until `ADMIN_TOKEN` is set), which the CLI reads.
- **Importing existing subscribers:** every Stripe subscription, and Apple's notification history (up to 180 days in production).

## 1.1.0, 2026-12-14

- **🦏 Triceratops Mode.** RevTile runs on any server with Bun or Docker, no Cloudflare needed: the same Worker code on Bun with one SQLite file, the reconcile on a 6-hour timer, and the same dashboard served at `/dashboard/` behind a password. `docker compose up -d`. See [docs/triceratops.md](docs/triceratops.md).
- The dashboard's dinosaurs: chunkier, upright bodies, real open jaws with teeth, and crumbs.
- `/revtile doctor` and `/revtile` read a local SQLite file with `--sqlite`.

## 1.0.0, 2026-12-14

- First release: Raptor Mode (Cloudflare Worker + D1), Brontosaurus Mode (bring your own), the `/revtile` skill, and the Claude dashboard.
