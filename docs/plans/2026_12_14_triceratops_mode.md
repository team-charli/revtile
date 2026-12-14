# Triceratops Mode: RevTile on any server

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans or subagent-driven-development. Steps use checkboxes.

**Goal:** RevTile runs on any machine with Bun or Docker, with no Cloudflare: the same Worker code on Bun with a SQLite file, the daily reconcile on a timer, and the same dashboard page served by the server itself behind a password.

**Why:** the owner's rollout. A run-anywhere server removes the single-cloud dependency (the one awesome-selfhosted names), and gives the dashboard a home that isn't Claude.

**Architecture:** no fork of the Worker. A ~100-line adapter gives `bun:sqlite` the slice of the D1 API the Worker uses (`prepare`, `bind`, `first`, `all`, `run`, `batch`, `exec`), so `createApp()`, every route, the store and the reconcile run unchanged on Bun. The dashboard page and its scripts are served as they are, with a small browser `dash` runtime standing in for the Claude Dashboard type; its datasets come from the server's own read-only API running the same SQL.

**Owner rulings (2026-12-14):** build it as part of the rollout; named by the builder.

**Builder's calls:**
- Name: **Triceratops Mode** (Raptor = Cloudflare, Brontosaurus = bring your own, Triceratops = run anywhere).
- Bun ≥ 1.3, Hono (already a dependency), `bun:sqlite`. Docker image on `oven/bun`. One SQLite file, path `REVTILE_DB` (default `/data/revtile.sqlite`).
- Migrations: the same `worker/migrations/*.sql`, applied at start-up and recorded in a `_revtile_migrations` table.
- Reconcile: `setInterval` every 6 hours plus once 60 s after start.
- Dashboard at `/dashboard`, behind `DASHBOARD_PASSWORD` (HTTP Basic; refuses to serve if unset). `/health`, the store routes and `/entitlement` keep their own auth.
- Bank figures (PostHog datasets) are optional: with `POSTHOG_PERSONAL_API_KEY` and `POSTHOG_PROJECT_ID` the server runs the same HogQL through PostHog's query API; without them those datasets answer `missing` and the page says "not wired".
- Store webhooks need a public HTTPS URL: the README and skill name the usual ways (a reverse proxy such as Caddy, or a tunnel), and don't pick one for the developer.

## Interfaces

- `server/src/d1-sqlite.ts`: `export function d1FromSqlite(db: Database): D1Database` (the subset the Worker uses; `batch` runs in one transaction; `first<T>()` returns a row or null; `all<T>()` returns `{ results }`; `run()` returns `{ meta: { changes } }`).
- `server/src/migrate.ts`: `export function migrate(db: Database, dir: string): string[]` (applied file names).
- `server/src/env.ts`: `export function envFromProcess(db: D1Database, p = process.env): Env`.
- `server/src/dashboard.ts`: `export function dashboardRoutes(opts: { db: Database; password: string; posthog?: { host: string; projectId: string; key: string }; fetcher?: typeof fetch; dashboardDir: string }): Hono`, serving `GET /dashboard/` (the page with `dash-runtime.js` injected before the page scripts), `GET /dashboard/<file>` (the four page files), `GET /dashboard/api/datasets/:id` → `{ status: 'ok', columns, rows }` | `{ status: 'missing' | 'error', message }`.
- `server/src/main.ts`: start-up: open DB, migrate, build the app (`createApp()` from the Worker, mounted with the dashboard routes), `Bun.serve`, the reconcile timer.
- `dashboard/dash-runtime.js`: `window.dash` with `data`, `calc`, `loader`, `draw` (function or `{mount, update, unmount}`), `onData`, `params`, `setParams`, `setLink`, `colors`, enough for `revtile.js` exactly as it is; fetches `/dashboard/api/datasets/:id`, runs loaders, recomputes calcs, redraws on data, params and resize.

## Tasks

1. **Adapter and migrations** (`server/`): tests run the Worker's own store suite cases through `d1Store(d1FromSqlite(db))`: one row and one event, a resent notification writes nothing, an older period never moves a row back, attachUser, staleActive, pipe_seen.
2. **The server**: `envFromProcess`, `main.ts`, the reconcile timer (injectable clock), `Dockerfile`, `docker-compose.yml`, `.env.example`. Tests: `/health`; `/entitlement` refuses without the token and answers with it; a signed Stripe test event through the Bun server lands in SQLite; the reconcile timer fires.
3. **The dashboard runtime and routes**: `dash-runtime.js` (happy-dom tests: loaders run, calcs recompute when params change, drawings mount once and update, `onData` fires), the dataset API (SQL from `datasets.template.json`, read-only: refuses anything but one SELECT/WITH), Basic auth (401 without, page with), PostHog datasets `missing` without keys and proxied with them (stubbed fetch).
4. **Docs and skill**: README section "🦕🦖 Triceratops Mode", `docs/triceratops.md` (Docker and bare Bun, public URL options, backups = copy the SQLite file), SKILL.md `/revtile setup --anywhere`, CHANGELOG, tag v1.1.0.
