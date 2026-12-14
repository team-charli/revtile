# Changelog

## 1.1.0, 2026-12-14

- **🦏 Triceratops Mode.** RevTile runs on any server with Bun or Docker, no Cloudflare needed: the same Worker code on Bun with one SQLite file, the reconcile on a 6-hour timer, and the same dashboard served at `/dashboard/` behind a password. `docker compose up -d`. See [docs/triceratops.md](docs/triceratops.md).
- The dashboard's dinosaurs: chunkier, upright bodies, real open jaws with teeth, and crumbs.
- `/revtile doctor` and `/revtile` read a local SQLite file with `--sqlite`.

## 1.0.0, 2026-12-14

- First release: Raptor Mode (Cloudflare Worker + D1), Brontosaurus Mode (bring your own), the `/revtile` skill, and the Claude dashboard.
