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

`revtile up` logs the CLI in (on another machine, `revtile login <url>` asks for the `ADMIN_TOKEN` in `WORKER_DIR/.revtile.env` at a hidden prompt). Prefer it for reads: `revtile status`, `revtile who <id>`, `revtile doctor`, `revtile events`, `revtile import stripe`. `revtile dashboard` opens the browser dashboard without Claude. The scripts below remain for setup and for machines without the CLI.

## Rules

- **Never harder than RevenueCat.** The developer should not need to learn subscription plumbing: sandboxes, account tokens, verification routes and store notification formats are this skill's job, never theirs. Ask only what nobody but them can answer (which stores they sell on, a key only they can create), do everything else, and say each step in one line as it runs.
- **`wd` ("whatever dude") answers any question with the absolute minimum moves by the developer.** When the developer replies `wd` (or "whatever", "you pick") to anything, choose whatever leaves them the fewest total actions from here to a working app (do it yourself, pick the option that needs nothing more from them), say in one line what you chose, and keep going. Every question names that choice up front, so `wd` always has one. Never ask the same thing twice after a `wd`, and treat a `wd` as standing for the rest of the walk.

- **Secrets never pass through the chat, argv or stdout.** `revtile up` makes the two tokens itself and reads store keys from the files you name (`--apple-key`, `--google-service-account`), into `WORKER_DIR/.revtile.env` (mode 600, git-ignored); a secret it doesn't take goes to `wrangler secret put` by its stdin (`scripts/lib/args.ts putWorkerSecret`), or the developer types it into wrangler. Never read, echo or print a secret. Never write one into `revtile.local.json`, the dashboard, or a commit.
- **Ask before any outward action** the developer has not asked for: creating a Stripe webhook, creating Pub/Sub resources, deploying. Each is named in one line before it runs. Setup's own steps are what the developer asked for when they ran `/revtile setup`; say each step as it runs.
- **Never a silent zero.** If a store is off, say "off", not 0.
- Do not change anything in App Store Connect, Play Console or Stripe that the step does not name.

## `/revtile setup` (Raptor Mode, the default)

`revtile` below is `bun PLUGIN/cli/src/cli.ts` when the `revtile` command is not installed. Work through these in order; skip a store the developer doesn't sell on.

1. **Tools and stores.** `wrangler --version` (4.173 or later; it needs Node 22.19+) and `bun --version`. Which stores the app sells on: read it from their app's code (StoreKit or expo-iap: App Store; Play Billing or expo-iap on Android: Google Play; Stripe Checkout: Stripe) and ask only when the code doesn't say.
2. **Store keys, before the first deploy.** For each sold store, the key only the developer can create (the same keys RevenueCat asks for): the App Store Server API key (`.p8`, its key id and the issuer id; `reference/apple.md`) and the Play service account JSON (`reference/google_play.md`). They save the files on the machine you run on and tell you the paths; you never open them. Stripe's key comes later (step 6).
3. **Put it up.** `revtile up --dir WORKER_DIR [--apple-key <.p8>] [--google-service-account <.json>] [--backend-env <their server's .env>]`. It copies the Worker into WORKER_DIR, makes both tokens, deploys, logs the CLI in, and writes REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN into their server's .env (wd: the .env their backend already reads; with none, leave it off and say where the token is). With no Cloudflare login, it deploys to a temporary account and prints a claim link. **Give the developer that link now, and say: open it within 60 minutes, sign up or sign in, and the account is yours.** Until it is claimed, run every later `revtile up` within that hour, so the stores can be finished first. Past the hour, `revtile up` asks for a login: run `wrangler login --device --browser=false` and give the developer the link it prints to approve. Put the non-secret ids in `WORKER_DIR/wrangler.jsonc` `vars` before running it: `APPLE_BUNDLE_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_ID`, `GOOGLE_PLAY_PACKAGE_NAME`, and `REVTILE_URL` once it is known (a rerun keeps the tokens). Write `revtile.local.json`.
4. **App Store** (if sold). The developer pastes `<url>/apple/notifications` into App Store Connect → the app → App Information → App Store Server Notifications, as both the Production and Sandbox URL, Version 2. Then `bun PLUGIN/skills/revtile/scripts/apple-test-notification.ts --sandbox --issuer <issuer id> --key-id <key id> --key <path to .p8> --bundle <bundle id>` proves Apple reaches the Worker (it reads the key file itself).
5. **Google Play** (if sold). `bun PLUGIN/skills/revtile/scripts/google-pubsub.ts --service-account <file> --project <id> --worker-url <url>`; put the three values it prints in `vars` and run `revtile up` again. The developer pastes the topic name into Play Console: Monetize with Play → Monetization setup → Real-time developer notifications, then presses "Send test notification".
6. **Stripe** (if sold; after the claim, with wrangler signed in). The developer runs `wrangler secret put STRIPE_SECRET_KEY` in `WORKER_DIR` and pastes their key at wrangler's prompt (a restricted read-only key is enough). For the webhook they export a key that can write webhook endpoints in their own terminal (`export STRIPE_SECRET_KEY=…`, never pasted into this chat), and you run `bun PLUGIN/skills/revtile/scripts/stripe-webhook.ts --worker-url <url> --worker-dir WORKER_DIR`. Details: `reference/stripe.md`.
7. **PostHog** (optional). The project's API key (`phc_…`, public by design) as the var `POSTHOG_PROJECT_API_KEY` (and `POSTHOG_HOST` for EU: `https://eu.i.posthog.com`), then `revtile up`, so every change arrives as `revtile.subscription.<type>`. For the dashboard's "reached the bank" figures, create PostHog warehouse sources (`reference/posthog.md`): Stripe (only the Charge, Refund and BalanceTransaction tables on) and App Store Connect (an App Store Connect API team key with the Admin role, plus the vendor number). Note the Stripe source's prefix.
8. **The dashboard.** The developer needs Claude's **Cloudflare** connector and **PostHog** connector connected in claude.ai. Get the account id (`wrangler whoami`) and the database id (`wrangler d1 list --json`, the `revtile-db` entry). Run `bun PLUGIN/dashboard/build-docs.ts --account <account id> --database <database id> --stripe-prefix <prefix> --out <tmp dir>`. Create an artifact from the **Claude Dashboard** type (type slug `7dfcf06e-b15d-4b48-aeaf-1d6edfc6d7a0`; with the claude-artifacts tools: `create_from_type`, then `db_write`; with Claude Code's built-in Artifact tool: create from that type, then ArtifactData `batch`), titled "RevTile", and write every document the build wrote, each in its own write when a call would pass 64 KB. Open it; the developer answers the two connector dialogs. Then read `data/users/<me>/check` and `runs` (see `/revtile runs`) until `check` says `passed` or the remaining fault is named. Save the URL and slug into `revtile.local.json`. Without Claude, `revtile dashboard` serves the same page.
9. **Prove it.** `revtile doctor`. Each sold store should show its pipe seen: a store's test notification (Apple's, Play's "Send test notification", or `stripe trigger customer.subscription.created`) is recorded as a heartbeat even though it writes no subscription. Then tell the developer, in a few lines: the Worker URL, the dashboard link, and which stores are off.
10. **Their app's side.** Three calls from their own server, never the app (the README's "Your app's side"), with the REVTILE_URL and REVTILE_ENTITLEMENT_TOKEN that step 3 wrote. Under wd, when their backend is a Worker on this account (or they have none and you add one), give it a service binding to RevTile (`entrypoint: "RevTile"`) so no token exists at all; otherwise: `POST /accounts/token` for each signed-in user, the verify routes with that user's id after every purchase or restore, and `GET /entitlement/<user id>`, gating on `access` (test purchases included, so TestFlight and App Review work).
11. **The phone** (any mode with a RevTile server). If the developer started from the RevTile app, it is already on their phone; otherwise say "Install RevTile from the App Store or Google Play." Run `revtile phone --link` yourself (`revtile up` already logged the CLI in; it prints only the `revtile://pair` link) and give the developer that link to tap on the phone, where it opens RevTile and pairs it. On a computer with no agent chat on the phone, run `revtile phone` instead and have them scan its QR code with the app. The link holds the phone's key: give it to the developer and nowhere else (never in a file, commit or log). Then poll `revtile phone list` (it prints no keys) until the phone shows notifications on, run `revtile phone test`, and ask the developer to confirm it arrived. Then `revtile products sync`, and for each product still without a name (Apple ones always), ask the developer its name (wd: use the product id) and run `revtile products name <id> "<name>"`.

## `/revtile setup --anywhere` (Triceratops Mode)

The same Worker on the developer's own machine under workerd (Cloudflare's open-source Workers runtime), with no Cloudflare account. `PLUGIN/docs/triceratops.md` has the details.

1. **Where it runs.** Ask which machine (wd: this one). It needs Node 22.19+ and npm.
2. **Put it up.** Setup steps 1 and 2, then `revtile up --self-host --dir WORKER_DIR [--port 8787] [--apple-key …] [--google-service-account …] [--backend-env …]`. It starts the Worker under workerd on 127.0.0.1 only, its data in `WORKER_DIR/.revtile-state`, and logs the CLI in. Non-secret settings go in `WORKER_DIR/wrangler.jsonc` `vars` as in Raptor Mode; rerun `revtile up --self-host` after a change.
3. **A public HTTPS address** (only for the stores, which must reach it). Ask what they have: their own domain with a reverse proxy in front of the port, or a tunnel. Never open a port or a tunnel yourself without the developer's yes to that exact exposure. Set `REVTILE_URL` to the address and `CLIENT_ADDRESS_HEADER` to the header their proxy puts the client's address in (`X-Forwarded-For` for most; `CF-Connecting-IP` behind a Cloudflare Tunnel).
4. **The stores.** Raptor steps 4 to 7 with the public address in place of the Worker URL, and `revtile up --self-host` in place of `revtile up`. On a self-hosted RevTile the scripts write their secrets into `WORKER_DIR/.revtile.env`, not through wrangler; Stripe's own key is the line `STRIPE_SECRET_KEY=…` that the developer adds to that file themselves.
5. **Prove it.** `revtile doctor`, then `revtile dashboard` for the page, then the phone (Raptor step 11).

## `/revtile`

`revtile status`, and print its lines exactly, with the dashboard link after them. Without the CLI on Raptor: `bun PLUGIN/skills/revtile/scripts/hero.ts --worker-dir WORKER_DIR --dashboard <dashboardUrl>`.

## `/revtile open`

Open the dashboard URL from `revtile.local.json` (Claude Code's Artifact open, or print the link).

## `/revtile doctor`

`revtile doctor` (without the CLI on Raptor: `bun PLUGIN/skills/revtile/scripts/doctor.ts --worker-url <url> --worker-dir WORKER_DIR`), print its lines, and for any store with "never" or more than 7 days, name the likely break (the notification URL in App Store Connect, the Play topic, the Stripe endpoint's status) and the one step that fixes it.

## `/revtile runs`

Read the dashboard's `data/users/<me>/runs` and `check` documents (the id from `db_whoami`). `connect`, `reauth`, `declined` or `absent` on a dataset is the developer's connector: name it and say to connect it. `error` is the query: run the dataset's call yourself, read the error, fix the query if it is RevTile's fault (a D1 dataset's SQL in `PLUGIN/worker/src/datasets-sql.json`, a PostHog one's HogQL in `PLUGIN/dashboard/datasets.template.json`), rebuild and rewrite that document.

## `/revtile brontosaurus`

Follow `PLUGIN/docs/brontosaurus.md`: find where the developer's subscriptions live, draft each dataset's query on that connector returning the same columns, run each with them, then create the dashboard as in setup step 8 with those datasets in place of the D1 ones.

For the phone app, a Brontosaurus owner puts the RevTile Worker up with no store keys (`revtile up`, setup step 3) and adds one call to their own backend wherever it records a sale: `POST <url>/admin/ingest` with the admin token (the docs' "Send RevTile your sales"). Then setup step 11.
