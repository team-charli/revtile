---
name: revtile
description: "RevTile, your own RevenueCat replacement. Only dinosaurs stand between you and your money. /revtile setup deploys a Cloudflare Worker with D1 on the developer's own account that verifies App Store, Google Play and Stripe subscription notifications, answers entitlement checks, mirrors events to PostHog, and creates a neon-dino revenue dashboard in Claude (Raptor Mode). /revtile prints the hero (new subscribers in 5/12/24 h, paying by store, trials). /revtile open, /revtile doctor (every pipe's health), /revtile runs (why a dashboard card did not load), /revtile brontosaurus (point the dashboard at subscriptions you already keep). Use it whenever someone wants subscription or in-app-purchase tracking, receipt validation, entitlements, or a revenue dashboard without RevenueCat."
---

# RevTile

> Only dinosaurs stand between you and your money.

RevTile runs entirely on the developer's own accounts: their Cloudflare, their PostHog, their app stores, their Claude. Nothing is hosted by RevTile. This skill sets it up and reads it back.

`PLUGIN` below means the plugin's root directory: `${CLAUDE_PLUGIN_ROOT}` when Claude Code sets it, otherwise the directory two levels above this skill's own directory (the one that contains `worker/`, `dashboard/` and `skills/`). `WORKER_DIR` is the developer's own copy of the Worker, created in setup (default `~/revtile-worker`). Keep both paths in `WORKER_DIR/revtile.local.json` (`{ "workerUrl", "workerDir", "database", "accountId", "databaseId", "dashboardUrl", "dashboardSlug", "stores": [] }`), which setup writes and every other command reads. It holds no secrets.

## Voice

The look is neon cartoon dinosaurs (kids' dino pajamas, never the Flintstones). In the terminal, one dino line per command at most (🦖 for good news, 🦕 for setup steps, 💀 for a dead pipe), never in place of a number. Plain words everywhere else.

## The CLI

When `revtile` is installed and logged in (`revtile login <worker or server URL>`, the developer types `ADMIN_TOKEN` at its hidden prompt), prefer it for reads: `revtile status`, `revtile who <id>`, `revtile doctor`, `revtile events`, `revtile import stripe`. `revtile dashboard` opens the browser dashboard without Claude. The scripts below remain for setup and for machines without the CLI.

## Rules

- **Never harder than RevenueCat.** The developer should not need to learn subscription plumbing: sandboxes, account tokens, verification routes and store notification formats are this skill's job, never theirs. Ask only what nobody but them can answer (which stores they sell on, a key only they can create), do everything else, and say each step in one line as it runs.
- **`wd` ("whatever dude") answers any question with the absolute minimum moves by the developer.** When the developer replies `wd` (or "whatever", "you pick") to anything, choose whatever leaves them the fewest total actions from here to a working app (do it yourself, pick the option that needs nothing more from them), say in one line what you chose, and keep going. Every question names that choice up front, so `wd` always has one. Never ask the same thing twice after a `wd`, and treat a `wd` as standing for the rest of the walk.

- **Secrets never pass through argv, stdout or files in the repo.** Each goes to `wrangler secret put` by its stdin (`scripts/lib/args.ts putWorkerSecret`), or the developer types it into wrangler themselves. Never echo one back. Never write one into `revtile.local.json`, the dashboard, or a commit.
- **Ask before any outward action** the developer has not asked for: creating a Stripe webhook, creating Pub/Sub resources, deploying. Each is named in one line before it runs. Setup's own steps are what the developer asked for when they ran `/revtile setup`; say each step as it runs.
- **Never a silent zero.** If a store is off, say "off", not 0.
- Do not change anything in App Store Connect, Play Console or Stripe that the step does not name.

## `/revtile setup` (Raptor Mode)

Work through these in order. Each step says what it needs from the developer. Skip a store the developer doesn't sell on.

1. **Tools.** `wrangler --version` (4.160 or later), `bun --version`, and `wrangler whoami`. If wrangler is not logged in: on a computer with a browser, `wrangler login`; anywhere else (a cloud agent started from the phone, SSH, a container), run `wrangler login --device --browser=false` and give the developer the link it prints (the code is already in it) to tap and approve on their phone, then carry on. That one tap is the whole Cloudflare sign-in. Under wd with no Cloudflare account signed in at all, deploy first: `wrangler deploy --temporary` (wrangler 4.102+) puts RevTile on a temporary account with no sign-in (the Worker migrates its own database on first start) and prints a claim link; give the developer that link to tap (sign up or sign in) within 60 minutes, and the deployment is theirs. Then sign wrangler in with the device link for the steps that need an account (secrets, store hooks). Ask which stores the app sells on: App Store, Google Play, Stripe (web).
2. **The Worker copy.** Copy `PLUGIN/worker` to `WORKER_DIR` (without `node_modules`), then `bun install` there. Read `wrangler.jsonc`; rename `name` if the developer wants (default `revtile`).
3. **The database.** Nothing to do: `wrangler.jsonc` names the D1 binding without an id, so the first deploy (step 5) creates the database on the developer's account and writes the id back.
4. **The entitlement token.** This is the password the developer's own server sends to `GET /entitlement`, so the developer must keep a copy. Have them make one and store it in their server's secret store first (for example `openssl rand -hex 32`, saved in their password manager or server env), then run `wrangler secret put ENTITLEMENT_TOKEN` in `WORKER_DIR` themselves and paste it at wrangler's prompt. Claude never generates, sees or prints this value. A Worker secret can't be read back, so if it is lost they set a new one the same way.
5. **Deploy.** `bun run deploy` (deploys, then applies the migrations to the new database). Note the `workers.dev` URL (or the custom domain they add). `curl <url>/health` must answer `{"ok":true,"name":"revtile"}`. Put the URL into `wrangler.jsonc` `vars.REVTILE_URL` (the daily check reads it to confirm Stripe still points here). Write `revtile.local.json`.
6. **Stripe** (if sold). The developer runs `wrangler secret put STRIPE_SECRET_KEY` in `WORKER_DIR` and pastes their key at wrangler's prompt (live `sk_live_…`, or `sk_test_…` to try it first). The Worker only reads Stripe, so a restricted read-only key is enough here. Then, for the webhook, the developer exports a key that can write webhook endpoints in their own terminal (`export STRIPE_SECRET_KEY=…`, typed by them, never pasted into this chat), and Claude runs `bun PLUGIN/skills/revtile/scripts/stripe-webhook.ts --worker-url <url> --worker-dir WORKER_DIR`, which puts the signing secret on the Worker through wrangler's stdin. Details: `reference/stripe.md`.
7. **Google Play** (if sold). Needs: the package name, a Google Cloud project, and a service account JSON with Play Console access to the app (`reference/google_play.md`). Run `bun PLUGIN/skills/revtile/scripts/google-pubsub.ts --service-account <file> --project <id> --worker-url <url>`. Put the three values it prints and `GOOGLE_PLAY_PACKAGE_NAME` in `wrangler.jsonc` `vars` (none is secret), and `GOOGLE_SERVICE_ACCOUNT_JSON` as a secret (the whole file, through stdin: `wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON < sa.json`). The developer pastes the topic name into Play Console: Monetize with Play → Monetization setup → Real-time developer notifications, then presses "Send test notification".
8. **App Store** (if sold). Needs: the bundle id, a key for the App Store Server API (`.p8`, its key id, and the issuer id; `reference/apple.md`). Put `APPLE_BUNDLE_ID`, `APPLE_ISSUER_ID` and `APPLE_KEY_ID` in `wrangler.jsonc` `vars` (they are not secret, and vars set only in the Cloudflare dashboard are wiped by the next `wrangler deploy`), and the key itself with `wrangler secret put APPLE_PRIVATE_KEY < AuthKey_XXXX.p8`. The developer pastes `<url>/apple/notifications` into App Store Connect → the app → App Information → App Store Server Notifications, as both the Production and Sandbox URL, Version 2. Then `bun PLUGIN/skills/revtile/scripts/apple-test-notification.ts --sandbox --issuer <issuer id> --key-id <key id> --key <path to .p8> --bundle <bundle id>` proves Apple reaches the Worker (the script reads the key file itself; nothing secret passes through the chat).
9. **Redeploy** once all secrets are set (`wrangler deploy`).
10. **PostHog.** Needs the project's API key (`phc_…`, public by design) as the var `POSTHOG_PROJECT_API_KEY` (and `POSTHOG_HOST` for EU: `https://eu.i.posthog.com`), so every change arrives as `revtile.subscription.<type>`. For the dashboard's "reached the bank" figures, create PostHog warehouse sources (`reference/posthog.md`): Stripe (API key auth, the webhook registered by PostHog, only the Charge, Refund and BalanceTransaction tables on) and App Store Connect (an App Store Connect API team key with the Admin role, plus the vendor number; the sales reports table on). Note the Stripe source's prefix.
11. **The dashboard.** The developer needs Claude's **Cloudflare** connector and **PostHog** connector connected in claude.ai. Get the account id (`wrangler whoami`) and database id (`wrangler.jsonc`). Run `bun PLUGIN/dashboard/build-docs.ts --account <account id> --database <database id> --stripe-prefix <prefix> --out <tmp dir>`. Create an artifact from the **Claude Dashboard** type (type slug `7dfcf06e-b15d-4b48-aeaf-1d6edfc6d7a0`; with the claude-artifacts tools: `create_from_type`, then `db_write`; with Claude Code's built-in Artifact tool: create from that type, then ArtifactData `batch`), titled "RevTile", and write every document the build wrote, each in its own write when a call would pass 64 KB. Open it; the developer answers the two connector dialogs. Then read `data/users/<me>/check` and `runs` (see `/revtile runs`) until `check` says `passed` or the remaining fault is named. Save the URL and slug into `revtile.local.json`.
12. **Prove it.** `/revtile doctor`. Each sold store should show its pipe seen: a store's test notification (Apple's, Play's "Send test notification", or `stripe trigger customer.subscription.created`) is recorded as a heartbeat even though it writes no subscription. Then tell the developer, in a few lines: the Worker URL, the dashboard link, and which stores are off. Their app's side (the README's "Your app's side") is three calls from their own server, never the app. Under wd, when their backend is a Worker on this account (or they have none and you add one), give it a service binding to RevTile (`entrypoint: "RevTile"`) so no token exists at all; otherwise: `POST /accounts/token` for each signed-in user, the verify routes with that user's id after every purchase or restore, and `GET /entitlement/<user id>`, gating on `access` (test purchases included, so TestFlight and App Review work).

13. **The phone** (any mode with a RevTile server). If the developer started from the RevTile app, it is already on their phone; otherwise say "Install RevTile from the App Store or Google Play." Run `revtile phone --link` yourself (after `revtile login <url>`; it prints only the `revtile://pair` link) and give the developer that link to tap on the phone, where it opens RevTile and pairs it. On a computer with no agent chat on the phone, run `revtile phone` instead and have them scan its QR code with the app. The link holds the phone's key: give it to the developer and nowhere else (never in a file, commit or log). Then poll `revtile phone list` (it prints no keys) until the phone shows notifications on, run `revtile phone test`, and ask the developer to confirm it arrived. Then `revtile products sync`, and for each product still without a name (Apple ones always), ask the developer its name (wd: use the product id) and run `revtile products name <id> "<name>"`.

## `/revtile setup --anywhere` (Triceratops Mode)

For a developer who wants RevTile on their own server instead of Cloudflare. Follow `PLUGIN/docs/triceratops.md`:

1. **Where it runs.** Ask which machine, and whether it has Docker or Bun 1.3+. Copy the repository there (`git clone https://github.com/team-charli/revtile`), and `cp .env.example .env`.
2. **Settings.** The developer fills `.env` themselves: `ENTITLEMENT_TOKEN` and `DASHBOARD_PASSWORD` are values they make and keep, and the store keys go in as in Raptor Mode. Claude never sees or prints them.
3. **Start it.** `docker compose up -d` (or `bun --env-file=.env server/src/main.ts`). `curl localhost:8787/health` must answer `{"ok":true,"name":"revtile"}`.
4. **A public HTTPS address.** Ask what they have: their own domain with a reverse proxy, or a tunnel. Set `REVTILE_URL` to it.
5. **The stores.** Steps 6 to 8 of Raptor setup, with the public address in place of the Worker URL. The Stripe and Pub/Sub scripts take `--worker-url <public address>`. Secrets go in `.env`, not through wrangler.
6. **Prove it.** `/revtile doctor` against the public address (the scripts read the server's file with `--sqlite <path to revtile.sqlite>` in place of `--worker-dir`), then open `<address>/dashboard/`.

## `/revtile`

`bun PLUGIN/skills/revtile/scripts/hero.ts --worker-dir WORKER_DIR --dashboard <dashboardUrl>` and print its lines exactly.

## `/revtile open`

Open the dashboard URL from `revtile.local.json` (Claude Code's Artifact open, or print the link).

## `/revtile doctor`

`bun PLUGIN/skills/revtile/scripts/doctor.ts --worker-url <url> --worker-dir WORKER_DIR`, print its lines, and for any store with "never" or more than 7 days, name the likely break (the notification URL in App Store Connect, the Play topic, the Stripe endpoint's status) and the one step that fixes it.

## `/revtile runs`

Read the dashboard's `data/users/<me>/runs` and `check` documents (the id from `db_whoami`). `connect`, `reauth`, `declined` or `absent` on a dataset is the developer's connector: name it and say to connect it. `error` is the query: run the dataset's call yourself, read the error, fix the query if it is RevTile's fault (a D1 dataset's SQL in `PLUGIN/worker/src/datasets-sql.json`, a PostHog one's HogQL in `PLUGIN/dashboard/datasets.template.json`), rebuild and rewrite that document.

## `/revtile brontosaurus`

Follow `PLUGIN/docs/brontosaurus.md`: find where the developer's subscriptions live, draft each dataset's query on that connector returning the same columns, run each with them, then create the dashboard as in setup step 11 with those datasets in place of the D1 ones.

For the phone app, a Brontosaurus owner deploys the RevTile Worker with no store keys (setup steps 1 to 5) and adds one call to their own backend wherever it records a sale: `POST <url>/admin/ingest` with the admin token (the docs' "Send RevTile your sales"). Then setup step 13.
