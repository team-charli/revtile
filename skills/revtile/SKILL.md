---
name: revtile
description: "RevTile, your own RevenueCat replacement. Only dinosaurs stand between you and your money. /revtile setup puts the owner's own RevTile up (on Cloudflare by default, or on their own machine), connects the App Store, Google Play and Stripe, wires their app's purchases and access checks, proves a purchase unlocks the app, and pairs the RevTile phone app. /revtile prints who is paying; /revtile doctor says what is working; /revtile egg opens the numbers with the dinosaurs in a browser. Use it whenever someone wants subscription or in-app-purchase tracking, receipt validation, entitlements, or a revenue view without RevenueCat."
---

# RevTile

> Only dinosaurs stand between you and your money.

RevTile runs entirely on the owner's own accounts: their Cloudflare (or their own machine), their app stores, their PostHog if they use it. Nothing is hosted by RevTile. This skill sets it up and reads it back.

`PLUGIN` is the plugin's root directory (`${CLAUDE_PLUGIN_ROOT}` when Claude Code sets it, else two levels above this file). `revtile` below is the installed CLI, else `npx -y revtile`, else `bun PLUGIN/cli/src/cli.ts`. `WORKER_DIR` is the owner's RevTile folder: `<their app repo>/revtile` when you are working in their app's repository (its settings live in git; its secrets file is git-ignored), otherwise `~/revtile-worker`.

## Voice

Neon cartoon dinosaurs (kids' dino pajamas, never the Flintstones). One dino line per command at most (🦖 good news, 🦕 a setup step, 💀 a dead pipe), never in place of a number. Plain words everywhere else.

## Rules

- **Never harder than RevenueCat; handsfree is the bar.** The owner does only what nobody else can: sign in to their own accounts, tap a link, buy once with a test account. Account tokens, store notification formats, sandboxes, deployment and entitlement plumbing are this skill's job. Before handing the owner any step, try to do it yourself (an API, a script, a browser you are allowed to drive). When it must be theirs, give them **one link and one value at a time**, never a list of instructions, then check the result yourself (`revtile doctor`) instead of asking whether it worked.
- **Defaults without asking.** A bare "set up RevTile" gets the default walk below, with no preference questions: Cloudflare hosting, the stores their app's code uses, everything else chosen for the fewest owner moves across setup and later upkeep. Ask only what neither the code nor the default can answer, and name your default in the question. The owner may answer anything with **wd** ("whatever dude"): take the default and keep taking defaults for the rest of the walk. An explicit preference ("on my own server", "skip Stripe") overrides a wd from then on.
- **Owner-facing words name actions, never mechanisms.** "Open this on your phone and choose the file Google gave you", not the names of RevTile's internals.
- **Secrets never pass through the chat, argv or stdout.** `revtile up` makes the tokens and reads key files itself; Google's key is minted straight into `WORKER_DIR` by `google-setup.ts`; a key only the owner holds (Stripe's) goes through a one-time page of their own RevTile (`revtile key-link stripe`), which also sets up RevTile's Stripe webhook. Never read, echo or print a secret, never commit one, never ask the owner to paste one into this chat. A one-time sign-in code Google shows (for `gcloud`) is not a secret and may be pasted.
- **Exposure needs a yes.** Nothing on the owner's own machine becomes reachable from the internet (a tunnel, an open port, a public address for a self-hosted RevTile) without the owner's explicit yes to that exact thing.
- **Never a silent zero.** A store that is off is "off", not 0.
- Change nothing in App Store Connect, Play Console or Stripe that the step does not name.

## `/revtile setup`

Work through these in order, resuming where `revtile doctor` says things stand. Say each step in one line as it runs.

1. **Where things stand.** If `revtile` is logged in to a RevTile, run `revtile doctor --json` and resume at the first item not done. Otherwise start at 2.
2. **Read the app** (the repository you are in, or ask where it is; with no app yet, see "No app yet" below):
   - the stores it sells on (StoreKit / expo-iap / react-native-iap → App Store; Play Billing / expo-iap on Android → Google Play; Stripe Checkout → Stripe);
   - the bundle id and package name (app.json / app.config / Info.plist / build.gradle);
   - its backend (a Worker on Cloudflare, another server, or none) and where that backend keeps its settings;
   - existing billing (RevenueCat, Adapty, their own receipt checks): then offer Brontosaurus (below) as the default, since their billing stays in charge.
3. **Put it up.** `revtile up --dir WORKER_DIR [--backend-env <their backend's .env>]`. Before it, put `APPLE_BUNDLE_ID` and `GOOGLE_PLAY_PACKAGE_NAME` in `WORKER_DIR/wrangler.jsonc` `vars` (a rerun keeps everything). With no Cloudflare login it deploys to a temporary account and prints a claim link: give the owner that link now ("Open this and sign up or sign in; your RevTile is yours from then on"). Finish the steps that need Cloudflare within that hour; past it, `revtile up` asks for `wrangler login --device --browser=false`, whose link you give the owner. The owner wants it on their own machine instead: `revtile up --self-host` (see "On their own machine").
4. **App Store** (if sold). The App Store works with the bundle id alone (RevTile checks Apple's own signatures); its notifications need one setting in App Store Connect: `<url>/apple/notifications` as the Production and the Sandbox Server URL (Version 2), under the app → App Information → App Store Server Notifications. On a computer where you may drive the owner's signed-in browser (Claude in Chrome, the desktop app's browser), set it yourself. Otherwise give the owner the link `https://appstoreconnect.apple.com/apps` and the one value. Prove it with Apple's test notification when an App Store Server API key exists (`apple-test-notification.ts`), else with the first sandbox purchase.
5. **Google Play** (if sold).
   1. If `gcloud` is not signed in: `gcloud auth login --no-launch-browser`; give the owner the link it prints ("Open this and sign in with the Google account that owns your Play Console, then paste me the code it shows"), and enter the code.
   2. `bun PLUGIN/skills/revtile/scripts/google-setup.ts --worker-dir WORKER_DIR --worker-url <url> --package <package> [--project <their project>]`: the project, APIs, service account and its key (minted into `WORKER_DIR`), Pub/Sub, and the settings.
   3. `revtile up --dir WORKER_DIR --google-service-account WORKER_DIR/.revtile-google.json`, then delete that file.
   4. Play Console, two settings the script names: invite the service account (View financial data; Manage orders and subscriptions) and set the notification topic, then "Send test notification". On a computer with the owner's signed-in browser, do both yourself. Otherwise one visit for the owner: the link `https://play.google.com/console/users-and-permissions` with the email to invite, then the topic for Monetize with Play → Monetization setup → Real-time developer notifications. Check with `revtile doctor` that Play delivers.
6. **Stripe** (if sold). `revtile key-link stripe` and give the owner the link ("Open this and paste your Stripe secret key"). Their RevTile keeps it and sets up its own Stripe webhook with it; `revtile doctor` shows Stripe set up. A self-hosted RevTile does this once it has its public address.
7. **Their app's side** (the README's "Your app's side"), written by you in their code:
   - their backend asks RevTile for each signed-in user's account token (`POST /accounts/token`), the app passes it to the store with every purchase (Apple `appAccountToken`, Play `obfuscatedAccountId`), and the backend verifies each purchase or restore for that user (`POST /apple/verify`, `/google/verify`);
   - **access is enforced on their backend**: paid features check `GET /entitlement/<user>` and unlock on `access` (test purchases count, so TestFlight and App Review work); revenue counts `paying`.
   - A backend that is a Worker on the same account gets a service binding (`entrypoint: "RevTile"`) and no token at all. Any other backend reads `REVTILE_URL` and `REVTILE_ENTITLEMENT_TOKEN` from the .env `revtile up --backend-env` wrote.
8. **Prove it.** `revtile doctor`. "your app" must show account tokens and an access check. Then the purchase: the owner buys once with a sandbox tester (a TestFlight build, or a Play test track) while signed in to their app, and opens what it unlocks. Doctor's "purchase" turns ✓ ("a sandbox purchase unlocked access"). A real customer's purchase is the only proof of production, and doctor says so until then.
9. **The phone.** If they started from the RevTile app it is on their phone; otherwise "Install RevTile from the App Store or Google Play." `revtile phone --link` and give them the link to tap on the phone (on a computer with no chat on the phone: `revtile phone` and its QR code). Then `revtile phone test`: doctor's "phone" turns ✓ when the phone confirms the notification arrived. Then `revtile products sync`, and name any product still unnamed (wd: its product id) with `revtile products name <id> "<name>"`.
10. **Done** is doctor's checklist all ✓. Tell the owner in a few lines: their RevTile's address, `revtile egg` for the numbers with the dinosaurs (and the phone), and anything still not yet.

### No app yet

Steps 1 to 6 and 9 (the server, the stores they will sell on, the phone). Doctor shows "your app" and "purchase" not yet; that is expected. When the app exists, steps 7 and 8.

### On their own machine (Triceratops)

`revtile up --self-host` runs the same Worker under workerd on 127.0.0.1 (`PLUGIN/docs/triceratops.md`). The stores need a public HTTPS address that reaches it: ask the owner first, then use what they have (their domain and a reverse proxy, or a Cloudflare Tunnel), set `REVTILE_URL` and `CLIENT_ADDRESS_HEADER`, and rerun `revtile up --self-host`. Every other step is the same. It stops when the machine restarts: `revtile up --self-host` brings it back with its data.

### Already have billing (Brontosaurus)

Their billing stays in charge; RevTile gives them the views and the phone. `revtile up` with no store keys, then add one call to their backend wherever it records a subscription event: `POST <url>/admin/ingest` with the admin token from `WORKER_DIR/.revtile.env` (copy it into their backend's settings with a command that prints nothing). `PLUGIN/docs/brontosaurus.md` has the event shape. Then step 9. Steps 4 to 8 are theirs already.

## `/revtile`

`revtile status`, and print its lines exactly.

## `/revtile egg`

`revtile egg`: the numbers with the dinosaurs, in the browser on this machine.

## `/revtile doctor`

`revtile doctor`, print its lines, and for each item not done, the one next step (the doctor's own words, done by you where you can).
