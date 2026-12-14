# RevTile on the phone: design

Date: 2026-12-14. Extends `2026_12_14_revtile_design.md`, which listed mobile apps
as "designed for, not built". Target release: RevTile 1.3.0.

## Why

App developers post screenshots of RevenueCat's sale notifications: "A customer just
purchased starter (Play) for $51.27." The banner on the lock screen is the part of
RevenueCat people love and share. RevTile has no phone app, so a developer who
leaves RevenueCat for RevTile loses that banner. RevTile needs an iPhone and Android
app whose notifications are worth screenshotting, set up by the same skill and CLI
that set up everything else.

## The owner's rulings (2026-12-14)

- The app is a thin client of the owner's own RevTile server (Worker or Bun server).
  The skill and the `revtile` CLI bootstrap it with Raptor, notifications included.
- **Raptor Mode:** one RevTile app in the App Store and Google Play, published by
  Charli Family Corporation. The owner installs it and pairs it by QR code. The
  owner's server sends each sale through Expo's free push service. Charli runs no
  server.
- **Trilobite Mode:** the owner builds the same open-source app under their own
  Apple, Google and Expo accounts and installs it through TestFlight or Play
  internal testing. Nothing depends on Charli. The owner approved this as "option 2",
  then named it (2026-12-14). It works with any of the other modes.
- **The app is called RevTile** in every mode, including a Trilobite build.
- **Brontosaurus owners get the phone app too** (owner, 2026-12-14). They deploy the
  same RevTile server with no store keys, and their own backend reports each sale
  to it through `POST /admin/ingest`, described below.
- Standing rulings that carry over: RevTile hosts nothing; dinosaurs always move,
  with no reduced-motion dependency and no switch to turn them off; never the word
  "sovereignty"; the README says where data lives, account by account.

## Goals

1. A sale on any store becomes a lock-screen notification on the owner's phone
   within seconds of the store's webhook reaching the owner's server.
2. Pairing takes one command and one scan: `revtile phone` prints a QR code, the app
   scans it, done.
3. The app shows the numbers the dashboard leads with: paying head count by store,
   new subscribers in the last 5, 12 and 24 hours, trials in flight, and money booked
   in the last 24 hours and 30 days. It also has the event feed and a lookup of one
   user. The 8-bit look and the dinosaurs come with it.
4. Setup in every mode ends with the phone paired and a test notification on the
   screen.
5. Owners who want no dependency on Charli get a written path, driven by the skill,
   to build and install their own copy, with the server code unchanged.
6. Notifications name products the way the owner names them ("Starter"), not by
   store id (`com.acme.pro.monthly`).

## Non-goals for this version

- Widgets, Live Activities, watch apps, tablets laid out on their own.
- Charts beyond the dashboard's live tiles. The full dashboard stays in the browser.
- Writing anything from the phone: no imports, no refunds, no settings on the server
  beyond the phone's own notification choices.
- Web push.

## Anti-goals

- Charli receiving any owner's data. No analytics, crash-reporting or ads SDK in the
  app. Nothing the app sends goes anywhere but the owner's own server, and the push
  path below.
- A Charli-run relay, account system or server of any kind.
- A reduced-motion switch, or obeying the OS reduced-motion setting.
- Paid features or in-app purchases. The app is free.

## Approaches considered

1. **One published app with Expo push (chosen for Raptor).** One install from the
   store. Costs: every Raptor owner depends on Charli's Expo project and on the app
   staying listed; each notification's text passes through Expo as well as Apple or
   Google.
2. **Each owner builds their own copy (chosen as Trilobite Mode).** No Charli
   dependency. Costs: an Expo account, a build, and TestFlight builds that expire
   every 90 days.
3. **No app: ntfy, Pushover or Telegram.** Cheapest, but the banner carries their
   icon, so it is not the RevTile banner. Rejected.

Both chosen paths use Expo's push service, so the server code is the same for both:
Expo routes a push token to whichever Expo project issued it.

## The pieces

### Server: devices and pushes (worker/, so Raptor and Triceratops alike)

**Migration `0003_devices.sql`:**

```
devices(
  id TEXT PRIMARY KEY,            -- uuid
  name TEXT NOT NULL,             -- "Zach's iPhone", from the CLI or the app
  token_hash TEXT NOT NULL UNIQUE,-- sha256 of the device token; the token itself is never stored
  push_token TEXT,                -- ExponentPushToken[...], null until the app registers
  notify_types TEXT NOT NULL,     -- JSON array of EventType
  include_sandbox INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_seen_at TEXT,
  last_push_at TEXT,
  last_push_error TEXT
)
```

The same migration adds `demo INTEGER NOT NULL DEFAULT 0` to `devices` (see Demo pairing), and creates:

```
products(
  store TEXT NOT NULL,
  product_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  source TEXT NOT NULL,           -- 'store' (fetched) or 'owner' (set by hand; never overwritten by a fetch)
  updated_at TEXT NOT NULL,
  PRIMARY KEY (store, product_id)
)
```

**Product names (Claude's call):**

- Stripe fills `products` from the webhook's product name, fetched once per new
  product.
- Apple and Play names come from `revtile products sync`. It reads the App Store
  Connect API subscription names and the Play `monetization.subscriptions` listing
  titles, using keys the owner already set up. Setup runs it once.
- `revtile products name <product_id> "Starter"` sets a name by hand, and a
  hand-set name always wins.
- A product with no name shows its raw id, so nothing is guessed.

**Money booked (Claude's call, because the dinosaurs eat money and the phone
needs money to show):**

- `/device/status` adds `booked: { h24: [{ currency, micros }], d30: [...] }`. It
  sums `price_micros` per currency over `started`, `converted` and `renewed`
  events, minus `refunded`.
- The figure is the gross sticker price from the ledger, before the store's cut,
  and the app labels it "booked".
- Home shows the largest currency, with the others in small type under it.

**Admin routes (behind `ADMIN_TOKEN`, as today):**

- `POST /admin/devices { name }` → `{ id, token, pairUrl }`. The token is 32 random
  bytes, base64url, shown once. `pairUrl` is
  `revtile://pair?u=<server url>&t=<token>&n=<server name>`.
- `GET /admin/devices` → `{ items: [{ id, name, hasPush, notifyTypes,
  includeSandbox, createdAt, lastSeenAt, lastPushAt, lastPushError }] }`.
- `DELETE /admin/devices/:id` → 204.
- `POST /admin/devices/:id/test` → sends one test notification, answers with
  Expo's ticket.

**Device routes (`/device/*`, `Authorization: Bearer <device token>`, read-only
except the device's own row):**

- `GET /device/status?environment=production|sandbox`: the same body as
  `/admin/status`, plus `booked`. It is computed over the named environment, and
  production is the default. A device with `include_sandbox` on may ask for
  sandbox. The app then shows a Production / Sandbox switch on Home, and counts
  never mix the two.
- `GET /device/events?since=&limit=` and `GET /device/users/:userId`: the same
  bodies as the admin routes of those names.
- `PUT /device/push { pushToken, notifyTypes, includeSandbox }`: updates the
  calling device's row.
- `POST /device/test`: sends the calling device one test notification.
- `DELETE /device`: unpairs the calling device.
- Every authenticated call stamps `last_seen_at`. A revoked or unknown token answers
  401, and the app then shows the pair screen.

**The push:** `recordChange` (worker/src/record.ts) is the one place a verified
change enters RevTile. When the change is not a duplicate it adds
`ctx.waitUntil(notifyDevices(env, subscription, event, fetcher))` beside the
PostHog mirror. `notifyDevices` picks devices with a push token whose
`notify_types` include the event type and, for sandbox events, whose
`include_sandbox` is 1. It sends them to `https://exp.host/--/api/v2/push/send` in
batches of at most 100. A ticket with `DeviceNotRegistered` clears that device's
`push_token`. Any other error is written to `last_push_error`, and success writes
`last_push_at`. Push receipts are not polled in this version.

Imports (`/admin/import/*`) never push. A backfill is not a sale.

**Brontosaurus ingest:** `POST /admin/ingest`, behind `ADMIN_TOKEN`.

- **Body:** `{ store, storeRef, userId?, productId, productName?, type,
  occurredAt, priceMicros?, currency?, environment, periodEnd?, status?, autoRenew?,
  eventId }`.
- `store` is any of the three store ids. `type` is any `EventType`.
- `eventId` is the caller's own unique id for the event. Its hash becomes the
  ledger's `payload_hash`, so a retried call is a duplicate and never pushes
  twice.
- The route validates the body (400 names the first bad field), builds a
  `SubscriptionInput` and an `EventInput`, and calls `recordChange`. That is the
  same path a store's notification takes, so the ledger, the paying rule, the
  PostHog mirror and the push all follow from it.
- `productName`, when given, fills `products` unless a hand-set name exists.
- **Answers:** `{ recorded: true }`, or `{ recorded: false, duplicate: true }`.

**Default `notify_types`:** `started`, `trial_started`, `converted`, `renewed`,
`refunded`. The rest are opt-in in the app.

**Notification copy:** the title is the label, then 🦖. There are no country flags
(owner, 2026-12-14). The body is a sentence.

| type | title label | body |
|---|---|---|
`{product}` is the `products` display name, or the raw product id when there is none.

| type | title label | body |
|---|---|---|
| started | New subscriber | Someone just started {product} ({store}) for {price}. |
| trial_started | Trial started | Someone just started a {product} trial ({store}). |
| converted | Trial converted | A trial just turned into {product} ({store}) for {price}. |
| renewed | Renewal | {product} ({store}) just renewed for {price}. |
| canceled | Auto-renew off | Someone turned off auto-renew on {product} ({store}). |
| uncanceled | Auto-renew back on | Someone turned auto-renew back on for {product} ({store}). |
| billing_issue | Billing problem | A {product} payment failed ({store}). |
| recovered | Billing recovered | A failed {product} payment went through ({store}). |
| expired | Expired | A {product} subscription ended ({store}). |
| refunded | Refund | {store} refunded {price} of {product}. |

- `{store}` is "App Store", "Play" or "Stripe".
- `{price}` comes from `price_micros` and `currency` through `Intl.NumberFormat`.
  When the price is unknown, " for {price}" is dropped, and the refund body
  becomes "{store} refunded a {product} payment."
- A sandbox event's title starts with "[Sandbox]".
- A user id never appears in a notification.

**Expo project setting:** Charli's Expo project keeps "enhanced security for push
notifications" off, because owners' servers hold no Expo access token. As a
result, anyone who learns a device's push token can send that phone a
notification. The token lives only in the owner's database. The README says so.

### The app (mobile/, a new workspace)

- **Stack and identity:** Expo SDK 57, Expo Router, TypeScript strict,
  `expo-notifications` and `expo-camera`. The bundle and package id is
  `chat.charli.revtile`, and the URL scheme is `revtile`. Builds run on EAS under
  Charli's Expo account.
- **Pair screen:** scan the QR code, or paste the pair URL. Scanning the code with
  the phone's own camera opens the app through the `revtile://` scheme. Several
  servers can be paired, one per app the owner runs, and a switcher lists them by
  name. A "See the demo" button pairs with the proof server (below).
- **Home:**
  - Paying head count by store, new in 5 h, 12 h and 24 h, and trials in flight,
    from `/device/status`.
  - Pull to refresh, and a refresh on foreground.
- **Feed:** events, newest first, from `/device/events`, with infinite scroll.
- **Who:** look up a user id through `/device/users/:id`.
- **Settings, per server:**
  - Which event types notify, sandbox on or off, a test-notification button and
    unpair.
  - On first pairing the app asks for notification permission, registers its Expo
    push token, then calls `PUT /device/push` with the defaults.
- **The look:**
  - The dashboard's 8-bit style: pure black, the slime-green logo, pixel borders
    and drips, and the dashboard's palette and pixel font.
  - The dinosaurs come along with the dashboard's rules unchanged: they eat money
    figures only, which on the phone are the two "booked" tiles, and they walk
    past the head counts. Tapped, one runs off the screen and stays away
    about three minutes. A figure eaten whole leaves green droppings, and tapping
    the droppings restores it.
  - The sprites come from `dashboard/revtile-art.js`, moved into a module both
    can import, so the art lives in one place.
  - No reduced-motion handling.
- **Icons:** the owner is generating them (ChatGPT, 2026-12-14). They are used as
  delivered.
- **Storage:** server entries (name, URL, device token) live in `expo-secure-store`.
  The app writes nothing anywhere else.

### Demo pairing (for App Review and the curious)

> **Superseded (owner, 2026-12-14).** The demo runs inside the app on sample data and calls no
> server, so no stranger's tap ever reaches an account of the owner's. `POST /demo/pair`, its
> sweep and the `DEMO_PAIRING` var are gone; the `devices.demo` column stays, always 0. Every
> `/device/*` request is now rate limited (60 a minute per address, checked before the token is
> looked up, and per device), by Cloudflare's rate-limit binding `DEVICE_LIMITER` on Workers and
> in memory on Triceratops. The text below is the design as first approved.

*Claude's call, after the builder check.* A single shared demo row would break:
each install would overwrite its push token, and one unpair would kill the demo
for everyone. So each tap of "See the demo" gets its own row.

- `POST /demo/pair`, unauthenticated, answers 404 unless the server's
  `DEMO_PAIRING` var is `1`. Only the proof server sets it.
- When enabled, it mints a device row with `demo = 1`, `include_sandbox = 1` and
  the default notify types, and returns its token. The app keeps that token like
  any other.
- Demo rows idle for 30 days are deleted by the 6-hourly cron. At most 1,000 demo
  rows exist at once, and the oldest goes first.
- Demo devices can register pushes and unpair like any device. They get the test
  notification, and any sandbox sale on the proof server.
- The demo opens Home on Sandbox. The proof server is seeded with a few live
  Stripe test-mode subscriptions, through real test-mode webhooks, so the
  reviewer sees non-zero tiles and booked money for the dinosaurs.
- Apple's reviewer uses "See the demo". The review notes say the app is a
  companion to a self-hosted server.
- Cost: the proof server becomes something the store app depends on, so it stays
  up.

### CLI (cli/)

- `revtile phone [--name <name>]`: calls `POST /admin/devices` and prints the QR
  code in the terminal, plus the pair URL as text for pasting. It then waits up to
  2 minutes for the device to register a push token, and sends a test
  notification when it does.
- `revtile phone list`: the device table, with last-seen, last-push and
  last-error columns.
- `revtile phone revoke <id|name>`
- `revtile phone test [<id|name>]`
- `revtile products` (list), `revtile products sync`,
  `revtile products name <product_id> <name>`
- `revtile doctor` gains a phones line: paired count, any device with a
  `last_push_error`, and any device that never registered.

### Skill (skills/revtile/)

- **Setup in every mode:** a final step once the server is up and proven.
  - "Install RevTile from the App Store or Google Play."
  - The skill asks the developer to run `revtile phone` in their **own**
    terminal. The pair URL carries a device token, and the skill's rule is that
    secrets never pass through the chat (*Claude's call*).
  - Claude polls `revtile phone list`, which prints no tokens, until the device
    shows a push token.
  - It then runs `revtile phone test` and asks the developer to confirm the
    notification arrived.
- **Products:** setup runs `revtile products sync` once the store keys are in,
  and shows the names it found. The developer can rename any of them.
- **`reference/trilobite.md`** (Trilobite Mode):
  - Set `REVTILE_BUNDLE_ID` and `EAS_PROJECT_ID`, which `mobile/app.config.ts`
    reads.
  - Upload an APNs key and an FCM v1 service account with `eas credentials`.
  - `eas build` and `eas submit` to TestFlight or Play internal testing.
  - Pair as usual.
  - The server needs no change.

### README and docs

- A phone section with a screenshot of a real notification.
- A new row in "Where your data lives": notification text passes through Expo and
  Apple or Google. Nothing else leaves the owner's accounts.
- The README's modes section gains Trilobite Mode, and the phone section links
  `docs/trilobite.md`.
- `docs/brontosaurus.md` gains "Send RevTile your sales": the `/admin/ingest` call,
  with examples in TypeScript, Python and curl.
- The CHANGELOG gets a 1.3.0 entry.

## Store release

- *Claude's call:* the work lands on a `phone` branch. `main`, the 1.3.0 tag, npm
  and brew wait until both store listings are live, so the public skill never
  sends anyone to an app that doesn't exist yet.
- Builds go to TestFlight and Play internal testing first.
- Submission for Apple's review and Play production waits for the owner's word to
  ship.
- Listing copy and the privacy answers ("no data collected" by the publisher) are
  shown to the owner before submission.
- The app has no accounts, so Apple's account-deletion rule does not apply.
  Unpairing deletes the device row.

## Version 1.3.0 is released when

1. The Worker, server, CLI and app suites pass, including tests for:
   - device auth: unknown, revoked and valid tokens;
   - `notifyDevices` selection: by type, by sandbox, devices without a push token,
     and no push on a duplicate or an import;
   - Expo ticket handling: `DeviceNotRegistered` clears the token, other errors
     are recorded;
   - every row of the copy table, with and without a price, with and without a
     product name;
   - booked sums, with refunds subtracted and per currency;
   - the `/device/status` environment switch;
   - `/demo/pair`: off by default, the cap, and the idle sweep;
   - `/admin/ingest`: validation, a retried `eventId` treated as a duplicate with
     no second push, and a fresh event that pushes;
   - the `products` table: a Stripe fill, and hand-set names surviving a sync;
   - pair-URL parsing.
2. On the proof server:
   - a Stripe test subscription produces a real notification on a real iPhone and
     a real Android phone from a TestFlight / internal build;
   - an Apple sandbox test notification also arrives;
   - the notification is screenshotted for the README.
3. `revtile phone`, `list`, `test` and `revoke` work against the proof server.
4. The Bun server (Triceratops) pushes the same notification.
5. Both store listings are live, then `phone` merges to `main` and is tagged.

## Left to the builder

- The QR-in-terminal library and the app's camera scanning details.
- Exact layouts inside the 8-bit style, and how the dinosaur animation maps onto
  React Native (Reanimated or similar).
- Polling cadence on the feed while the app is open.
- The test-notification copy.
- How `revtile-art.js` becomes a shared module, as long as the dashboard keeps
  working unchanged and its 89 tests stay green.
