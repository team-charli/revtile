# The RevTile CLI

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans or subagent-driven-development.

**Goal:** a `revtile` command that operates a developer's own RevTile, in either mode, and opens the dashboard in a browser without Claude.

**Owner rulings (2026-12-14):** CLI before the launch posts, so the posts can include it. The command is `revtile`. The CLI launches the browser dashboard (the non-artifact page).

**Architecture:** one read-mostly **admin API** on the Worker (and so, unchanged, on the Triceratops server, which runs the same `createApp`), behind its own `ADMIN_TOKEN`. The CLI is a client of that API, so it treats Raptor and Triceratops the same. `revtile dashboard` serves the dashboard page and `dash-runtime.js` from the CLI on `127.0.0.1`, feeds its datasets from the admin API, and opens the browser.

## The admin API (`worker/src/admin.ts`, mounted at `/admin`)

Every route needs `Authorization: Bearer <ADMIN_TOKEN>` (constant-time; 401 otherwise; 404 for every admin route while `ADMIN_TOKEN` is unset). JSON in and out. Production and sandbox are both returned with their `environment`; counts follow the dashboard's rules (production only).

| Route | Answer |
|---|---|
| `GET /admin/status` | the dashboard's `live` row (same SQL as `datasets.template.json` `live`) plus `{ version, mode }` |
| `GET /admin/users/:userId` | `{ entitlement, subscriptions: Subscription[], events: Event[] }` (events newest first) |
| `GET /admin/subscriptions?store=&status=&environment=&limit=&cursor=` | `{ items, nextCursor }`, newest `updated_at` first, limit ≤ 500 |
| `GET /admin/events?since=<iso>&limit=` | `{ items, lastReceivedAt }`, by `received_at` ascending (for `--follow` polling) |
| `GET /admin/pipes` | `pipe_seen` rows plus each store's enabled/disabled and events in 7 days |
| `GET /admin/datasets/:id` | `{ status: 'ok', columns, rows }` for the dashboard's D1 datasets (the `sql` from `datasets.template.json`, read-only), `{ status: 'missing' }` for others |
| `POST /admin/import/stripe` `{ cursor? }` | imports one page (≤ 100) of the developer's Stripe subscriptions (all statuses, livemode as stored), each recorded once with `payloadHash` `import:stripe:<subscription id>` as a `started`/`trial_started` event at its start, and the row's current state; returns `{ imported, skipped, nextCursor }` |
| `POST /admin/import/apple` `{ startDate, endDate, paginationToken? }` | replays one page of App Store Server API notification history through the same path as `/apple/notifications` (dedupe by payload hash); returns `{ replayed, skipped, paginationToken }` |

The dataset SQL is shared: move the D1 dataset SQL into `dashboard/datasets.sql.json` (or read `datasets.template.json` at build time via a JSON import) so the Worker, the server and the CLI use one copy.

## The CLI (`cli/`, workspace `@revtile/cli`, npm package `revtile`, bin `revtile`)

Bun + TypeScript, no framework needed (a small arg parser). Built with `bun build --compile` for darwin-arm64, darwin-x64, linux-x64, linux-arm64 and windows-x64.

Config: `revtile login <url>` reads the admin token from a hidden prompt or stdin (never argv), checks it against `/admin/status`, and saves `{ url, adminToken }` to `~/.config/revtile/config.json` (mode 600). `REVTILE_URL` and `REVTILE_ADMIN_TOKEN` override. `--json` on every read command prints raw JSON.

| Command | Does |
|---|---|
| `revtile login <url>` / `logout` | as above |
| `revtile status` | the hero: new subscribers in 5/12/24 h, paying by store, trials, unattributed, with a small pixel dinosaur in ANSI colour (none with `NO_COLOR` or `--json`) |
| `revtile who <user-id>` | paying or not, until when, through which store, then the event history as a table |
| `revtile subs [--store] [--status] [--sandbox]` | subscriptions table, paged |
| `revtile events [--follow]` | recent events; `--follow` polls every 5 s and prints new ones as they land |
| `revtile doctor` | `/health`, each store's pipe last seen, events in 7 days, and a one-line fix for any store that's silent |
| `revtile import stripe` / `import apple [--days 30]` | loops the import pages with a progress line and a final count |
| `revtile export [--format csv|json] [--out file]` | every subscription and event |
| `revtile dashboard [--port] [--no-open]` | serves `dashboard/index.html`, the three page scripts and `dash-runtime.js` (embedded in the binary) on 127.0.0.1, answers `/dashboard/api/datasets/:id` from `/admin/datasets/:id` (PostHog datasets from `POSTHOG_PERSONAL_API_KEY`/`POSTHOG_PROJECT_ID` in the shell, else `missing`), and opens the browser. Localhost only, behind a random path segment so other local sites can't read it |
| `revtile --version`, `revtile help [command]` | |

## Tests

Worker: `worker/test/admin.test.ts` (auth, each route's shape, the import idempotence with stubbed Stripe and Apple). Server: one test that `/admin/status` answers through the Bun server. CLI: `cli/test/*.test.ts` against a fake admin API (`Bun.serve` stub): login stores the token with mode 600 and never echoes it, status renders, `who` renders history, `events --follow` prints only new events, import loops pages to the end, export writes CSV, dashboard serves the page and a dataset and binds to 127.0.0.1 only.

## Docs

README "The CLI" section (install: release binaries, `npm i -g revtile`, `bunx revtile`), SKILL.md uses the CLI where it can, CHANGELOG 1.2.0. Publishing to npm is the owner's step (their npm account).

## Homebrew (owner, 2026-12-14: "with a brew distribution as well")

- A public tap repository `team-charli/homebrew-revtile` with `Formula/revtile.rb`: `brew install team-charli/revtile/revtile`.
- The formula downloads the release binaries (darwin-arm64, darwin-x64, linux-x64, linux-arm64) by `on_macos`/`on_linux` + `on_arm`/`on_intel`, each pinned by sha256, installs `revtile` into `bin`, and has a `test do` that runs `revtile --version`.
- `scripts/release.ts <version>`: compiles the five binaries, packs each as `revtile-<version>-<os>-<arch>.tar.gz` (Windows `.zip`), computes sha256, uploads them to the GitHub release, and rewrites the tap's formula with the new version, URLs and checksums, committing and pushing it.
- homebrew-core (`brew install revtile`) once RevTile meets Homebrew's notability bar.
