---
name: revtile
description: "RevTile, your own RevenueCat replacement. Only dinosaurs stand between you and your money. /revtile setup deploys a Cloudflare Worker with D1 on the developer's own account that verifies App Store, Google Play and Stripe subscription notifications, answers entitlement checks, mirrors events to PostHog, and creates a neon-dino revenue dashboard in Claude (Raptor Mode). /revtile prints the hero (new subscribers in 5/12/24 h, paying by store, trials). /revtile open, /revtile doctor (every pipe's health), /revtile runs (why a dashboard card did not load), /revtile brontosaurus (point the dashboard at subscriptions you already keep). Use it whenever someone wants subscription or in-app-purchase tracking, receipt validation, entitlements, or a revenue dashboard without RevenueCat."
---

# RevTile

> Only dinosaurs stand between you and your money.

RevTile runs entirely on the developer's own accounts: their Cloudflare, their PostHog, their app stores, their Claude. Nothing is hosted by RevTile. This skill sets it up and reads it back.

`PLUGIN` below means the directory that holds this skill's plugin (two levels above this file: it contains `worker/`, `dashboard/` and `skills/`). `WORKER_DIR` is the developer's own copy of the Worker, created in setup (default `~/revtile-worker`). Keep both paths in `WORKER_DIR/revtile.local.json` (`{ "workerUrl", "workerDir", "database", "accountId", "databaseId", "dashboardUrl", "dashboardSlug", "stores": [] }`), which setup writes and every other command reads. It holds no secrets.

## Voice

The look is neon cartoon dinosaurs (kids' dino pajamas, never the Flintstones). In the terminal, one dino line per command at most (🦖 for good news, 🦕 for setup steps, 💀 for a dead pipe), never in place of a number. Plain words everywhere else.

## Rules

- **Secrets never pass through argv, stdout or files in the repo.** Each goes to `wrangler secret put` by its stdin (`scripts/lib/args.ts putWorkerSecret`), or the developer types it into wrangler themselves. Never echo one back. Never write one into `revtile.local.json`, the dashboard, or a commit.
- **Ask before any outward action** the developer has not asked for: creating a Stripe webhook, creating Pub/Sub resources, deploying. Each is named in one line before it runs. Setup's own steps are what the developer asked for when they ran `/revtile setup`; say each step as it runs.
- **Never a silent zero.** If a store is off, say "off", not 0.
- Do not change anything in App Store Connect, Play Console or Stripe that the step does not name.

## `/revtile setup` (Raptor Mode)

Work through these in order. Each step says what it needs from the developer. Skip a store the developer doesn't sell on.

1. **Tools.** `wrangler --version` (4.x), `wrangler whoami` (logged in; if not: `wrangler login`), `bun --version`. Ask which stores the app sells on: App Store, Google Play, Stripe (web).
2. **The Worker copy.** Copy `PLUGIN/worker` to `WORKER_DIR` (without `node_modules`), then `bun install` there. Read `wrangler.jsonc`; rename `name` if the developer wants (default `revtile`).
3. **The database.** `wrangler d1 create revtile` in `WORKER_DIR`; put the printed `database_id` into `wrangler.jsonc`. `wrangler d1 migrations apply revtile --remote`.
4. **The entitlement token.** Generate 32 random bytes as hex (`bun -e "console.log(Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex'))"`) and put it with `wrangler secret put ENTITLEMENT_TOKEN` through stdin. Tell the developer it is in Cloudflare and that their server reads it from there (`wrangler secret list` shows the name). Do not print it. If they want a copy for their server's env, have them run `wrangler secret put` themselves with their own value instead.
5. **Deploy.** `wrangler deploy`. Note the `workers.dev` URL (or the custom domain they add). `curl <url>/health` must answer `{"ok":true,"name":"revtile"}`. Put the URL into `wrangler.jsonc` `vars.REVTILE_URL` (the daily check reads it to confirm Stripe still points here). Write `revtile.local.json`.
6. **Stripe** (if sold). Ask for the secret key (live `sk_live_…`, or `sk_test_…` to try it first). `wrangler secret put STRIPE_SECRET_KEY`. Then `STRIPE_SECRET_KEY=… bun PLUGIN/skills/revtile/scripts/stripe-webhook.ts --worker-url <url> --worker-dir WORKER_DIR` (the developer pastes the key into the env for that one command, or exports it in their shell; the script puts the signing secret on the Worker). Details: `reference/stripe.md`.
7. **Google Play** (if sold). Needs: the package name, a Google Cloud project, and a service account JSON with Play Console access to the app (`reference/google_play.md`). Run `bun PLUGIN/skills/revtile/scripts/google-pubsub.ts --service-account <file> --project <id> --worker-url <url>`. Set the Worker secrets it prints, plus `GOOGLE_PLAY_PACKAGE_NAME`, and `GOOGLE_SERVICE_ACCOUNT_JSON` (the whole file, through stdin: `wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON < sa.json`). The developer pastes the topic name into Play Console: Monetize with Play → Monetization setup → Real-time developer notifications, then presses "Send test notification".
8. **App Store** (if sold). Needs: the bundle id, an In-App Purchase key (`.p8`, its key id, and the issuer id) for the App Store Server API (`reference/apple.md`). Set `APPLE_BUNDLE_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (the `.p8` contents through stdin). The developer pastes `<url>/apple/notifications` into App Store Connect → the app → App Information → App Store Server Notifications, as both the Production and Sandbox URL, Version 2. Then `bun PLUGIN/skills/revtile/scripts/apple-test-notification.ts --sandbox` (with the key env vars) proves Apple reaches the Worker.
9. **Redeploy** once all secrets are set (`wrangler deploy`).
10. **PostHog.** Needs the project's API key (`phc_…`, public by design) as the var `POSTHOG_PROJECT_API_KEY` (and `POSTHOG_HOST` for EU: `https://eu.i.posthog.com`), so every change arrives as `revtile.subscription.<type>`. For the dashboard's "reached the bank" figures, create PostHog warehouse sources (`reference/posthog.md`): Stripe (API key auth, the webhook registered by PostHog, only the Charge, Refund and BalanceTransaction tables on) and App Store Connect (an App Store Connect API team key with the Admin role, plus the vendor number; the sales reports table on). Note the Stripe source's prefix.
11. **The dashboard.** The developer needs Claude's **Cloudflare** connector and **PostHog** connector connected in claude.ai. Get the account id (`wrangler whoami`) and database id (`wrangler.jsonc`). Run `bun PLUGIN/dashboard/build-docs.ts --account <account id> --database <database id> --stripe-prefix <prefix> --out <tmp dir>`. Create an artifact from the **Claude Dashboard** type (type slug `7dfcf06e-b15d-4b48-aeaf-1d6edfc6d7a0`; with the claude-artifacts tools: `create_from_type`, then `db_write`; with Claude Code's built-in Artifact tool: create from that type, then ArtifactData `batch`), titled "RevTile", and write every document the build wrote, each in its own write when a call would pass 64 KB. Open it; the developer answers the two connector dialogs. Then read `data/users/<me>/check` and `runs` (see `/revtile runs`) until `check` says `passed` or the remaining fault is named. Save the URL and slug into `revtile.local.json`.
12. **Prove it.** `/revtile doctor`. Each sold store should show a notification received. Then tell the developer, in a few lines: the Worker URL, the dashboard link, how their app calls `GET /entitlement/<user id>` (the README's "Your app's side"), and which stores are off.

## `/revtile`

`bun PLUGIN/skills/revtile/scripts/hero.ts --worker-dir WORKER_DIR --dashboard <dashboardUrl>` and print its lines exactly.

## `/revtile open`

Open the dashboard URL from `revtile.local.json` (Claude Code's Artifact open, or print the link).

## `/revtile doctor`

`bun PLUGIN/skills/revtile/scripts/doctor.ts --worker-url <url> --worker-dir WORKER_DIR`, print its lines, and for any store with "never" or more than 7 days, name the likely break (the notification URL in App Store Connect, the Play topic, the Stripe endpoint's status) and the one step that fixes it.

## `/revtile runs`

Read the dashboard's `data/users/<me>/runs` and `check` documents (the id from `db_whoami`). `connect`, `reauth`, `declined` or `absent` on a dataset is the developer's connector: name it and say to connect it. `error` is the query: run the dataset's call yourself, read the error, fix the query in `PLUGIN/dashboard/datasets.template.json` if it is RevTile's fault, rebuild and rewrite that document.

## `/revtile brontosaurus`

Follow `PLUGIN/docs/brontosaurus.md`: find where the developer's subscriptions live, draft each dataset's query on that connector returning the same columns, run each with them, then create the dashboard as in setup step 11 with those datasets in place of the D1 ones.
