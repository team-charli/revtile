# Changelog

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
