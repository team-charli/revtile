# RevTile on the phone: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** RevTile 1.3.0: an iPhone and Android app called RevTile that pairs with an
owner's RevTile server by QR code, shows the live numbers and the event feed, and
puts every sale on the lock screen.

**Architecture:** The owner's server (the same `createApp` on Cloudflare and on Bun)
gains devices, a push step inside `recordChange` that posts to Expo's push service,
device-token routes the app reads, a products table for display names, a
Brontosaurus ingest route and a demo pairing route. The app is a new Expo workspace
(`mobile/`). Its logic lives in plain TypeScript modules tested with `bun test`,
and its screens are thin React Native components over them. The CLI and the skill
gain the pairing and product steps.

**Tech stack:**

- Server: Hono 4, D1 and `bun:sqlite`, vitest 3.2.4 with
  `@cloudflare/vitest-pool-workers` 0.12.21.
- CLI: Bun.
- App: Expo SDK 57, Expo Router, `expo-notifications`, `expo-camera`,
  `expo-secure-store`, `react-native-svg`, `react-native-reanimated`.
- Builds: EAS, under the Expo account `charli_expo`.

**Spec:** `docs/specs/2026_12_14_revtile_mobile_design.md`. It is the authority,
and this plan argues from it.

## Global Constraints

- Work stays on the `phone` branch. `main`, the 1.3.0 tag, npm and brew wait
  until both store listings are live.
- Nothing is pushed to `origin` without the owner's word.
- TypeScript strict. Never `as any`. Test files are type-checked.
- No package script named `check`.
- `wrangler` only, never `npx wrangler` or `bunx wrangler`. Never `git -C`.
- Commits follow Conventional Commits with a required scope. Commits that touch
  only docs use `--no-verify`.
- Secrets never reach argv, stdout, the chat or a file in the repo. The pair URL
  carries a device token, so the skill never runs `revtile phone` itself.
- Dinosaurs always move. There is no reduced-motion check or switch, and the OS
  setting is never read.
- No country flags in notifications. A user id never appears in a notification.
- The app is called RevTile in every mode, and its bundle and package id is
  `chat.charli.revtile`.
- The modes are Raptor, Triceratops, Brontosaurus and Trilobite. Never the word
  "sovereignty".
- Existing suites stay green: Worker 168, dashboard 89, server 46, CLI 47, skill
  scripts 10, release 3. The dashboard files stay byte-for-byte unchanged.
- Expo push endpoint: `https://exp.host/--/api/v2/push/send`, at most 100 messages
  per request.

## Review Focus

1. **Expo answers the whole request with an error** (HTTP 429 or 5xx, a network
   failure or bad JSON). The store webhook must still answer as it does today.
   `notifyDevices` runs in `waitUntil`, never throws, and writes `last_push_error`
   on every targeted device.
2. **Zero-decimal and three-decimal currencies** (JPY, KWD) in the copy and the
   booked sums. `Intl.NumberFormat` formats micros ÷ 1e6, and nothing assumes
   cents.
3. **A device revoked while the app is open.** The next call answers 401, and the
   app drops that server and shows the pair screen. It does not loop or crash.
4. **Reconcile and imports.** A reconcile that records a missed renewal pushes,
   because it is a real sale. Stripe and Apple imports never push. A replayed
   store notification is a duplicate and never pushes twice.
5. **More than 100 devices or demo rows.** Batches split at 100. The demo cap
   evicts the oldest row, never a non-demo row.

Each line has a test in the task that owns it (Tasks 3, 3, 9, 3 and 6).

## Getting through review: what charli-mobile learned

These come from Charli's own store sittings (memory notes `app-review-sitting-facts`,
`apple-rejection-2-312c`, `play-console-first-publish-mechanics`,
`asc-app-privacy-label-gui-mechanics`, `asc-review-submit-mechanics`) and
`apps/charli-mobile/app.config.ts`. Each one is a requirement for Tasks 9, 11 and 13.

**In the build (Task 9 config, Task 11 code):**

- `ios.infoPlist.ITSAppUsesNonExemptEncryption: false`, so export compliance
  never blocks a build.
- `ios.privacyManifests`:
  - `NSPrivacyTracking: false`, no tracking domains, and no collected data types,
    because the app sends nothing to Charli.
  - Declare the required-reason APIs the app's own code uses. Expo modules ship
    their own manifests.
  - Read Expo's push-token privacy note before settling the label (Expo sees the
    device push token).
- `NSCameraUsageDescription`: "RevTile uses the camera only to scan the pairing
  code from your own RevTile server."
- `supportsTablet: false`. Apple's reviewer also opens the app on an iPad (the
  Sept 2026 rejection was on an iPad Air). An iPhone-only app runs there in
  compatibility mode, with no iPad layout to break.
- Android: no `AD_ID` permission (`android.blockedPermissions` if a library adds
  it). The only permissions are `POST_NOTIFICATIONS` and `CAMERA`, so no high-risk
  permission declaration is needed.
- **Apple's automated pass runs in a VM whose network silently drops idle
  connections.** A POST sent after a minute of idling can fail with "network
  connection lost" before it ever reaches the server. Charli's fix was one retry
  (`b0de99bcb`). `DeviceApi` and `/demo/pair` retry once, after 300 ms, on a
  transport error, never on an HTTP answer. A test pins it.
- **Review devices are memory-starved** (an iPhone SE with 3 GB, under thermal
  stress). The dinosaurs stay light: one interval per dinosaur, SVG rects, no
  images in memory. Measure the memory footprint in the simulator during Task 11.
- **Reviewers arrive fresh, never with earlier state, and need no login.** "See
  the demo" must work cold, on a first launch, with notification permission
  denied, and show non-zero numbers. A test notification from Settings proves the
  push path.
- Google's pre-launch automation runs the app from Google's network before the
  human review, so the demo button must work for it too.

**In App Store Connect (Task 13):**

- Creating the app record is GUI-only, signed in as the Account Holder
  (zach.greco), not the Marketing account `apple_ads_account@charli.chat`, whose
  pages show no Edit controls. Open the account menu first.
- The App Privacy label is GUI-only, set on the same session: "Data Not
  Collected", unless Expo's note says otherwise.
- The review notes say:
  - the app is a companion to a self-hosted server;
  - "See the demo" pairs with a demo server, with no login;
  - Settings → "Send a test notification" shows the push;
  - a link to the Task 11 walkthrough recording.

  Set `demoAccountRequired: false`.
- Subtitles cannot contain "→" (Apple answers 409).
- Fill in the age rating questionnaire, with no objectionable content.
- `ascelerate apps review submit … --yes` can 409 after doing most of the work.
  Finish with `PATCH /v1/reviewSubmissions/<id> {submitted:true}`, then confirm
  with `ascelerate apps review status`.
- **After approval, check that the app is actually for sale.** Charli 1.0 sat
  READY_FOR_SALE for a week with no availability record, so it was in no store.
  - Create availability for all 175 territories (`POST /v2/appAvailabilities`,
    `availableInNewTerritories: true`) before submission.
  - Probe `itunes.apple.com/lookup?bundleId=chat.charli.revtile&t=<now>` until
    it answers.
  - Release type is After Approval. Watch for PENDING_DEVELOPER_RELEASE.
- Store state is quoted only from a live `ascelerate apps versions` / `review
  status` read, naming Apple as the reviewer.

**In the Play Console (Task 13):**

- Creating the app and the first production release plus "Send for review" are
  Console-only. On a draft app the API accepts only draft releases. Use the
  Claude-in-Chrome tab or the Claude.app browser pane, which renders the lazily
  loaded forms.
- The App content declarations have no API. Set them as follows:
  - Data safety: import a CSV (export the template, fill it, import, walk Next to
    Preview, Save).
  - Content rating.
  - Target audience: 18+, developers.
  - Sign in details: "No restricted access", and describe "See the demo".
  - Ads: No.
  - Advertising ID: No, a declaration required for targetSdk ≥ 33.
- Org accounts are exempt from the 12-tester / 14-day closed-test rule.
- Play edits are exclusive. Run no Play API call while `eas submit` uploads, and
  watch progress with `eas status --json` only.
- EAS's draft release name can be stale. The production release names itself
  from `versionName`.

## Correction to the spec (ruling)

The spec has `revtile products sync` read Apple names from the App Store Connect
API. The Worker holds only the In-App Purchase key, which works for the App Store
Server API and not for App Store Connect. **Ruling:** the sync reads names from
Stripe and Play only. Apple names are set with `revtile products name`, and the
setup step lists the Apple product ids it found and asks for their names. Cost if
wrong: one more question during setup.

---

### Task 1: Migration 0003 and the devices module

**Files:**
- Create: `worker/migrations/0003_phone.sql`, `worker/src/devices.ts`, `worker/test/devices.test.ts`
- Modify: `worker/test/schema.test.ts`

**Interfaces:**
- Produces:
  - `type DeviceRow = { id, name, pushToken: string|null, notifyTypes: EventType[], includeSandbox: boolean, demo: boolean, createdAt, lastSeenAt, lastPushAt, lastPushError }`
  - `DEFAULT_NOTIFY_TYPES: readonly EventType[] = ['started','trial_started','converted','renewed','refunded']`
  - `createDevice(db, { name, demo?, includeSandbox? }, now): Promise<{ id: string; token: string }>`
  - `deviceForToken(db, token, now): Promise<DeviceRow | null>` (stamps `last_seen_at`)
  - `listDevices(db)`, `deleteDevice(db, id): Promise<boolean>`
  - `setPush(db, id, { pushToken, notifyTypes, includeSandbox })`
  - `pushTargets(db, type: EventType, environment: Environment): Promise<DeviceRow[]>`
  - `recordPushResult(db, id, { at, error: string|null, clearToken: boolean })`
  - `sweepDemo(db, now, { idleDays: 30, cap: 1000 }): Promise<number>`

- [ ] **Step 1: Write the failing tests** in `devices.test.ts`:
  - `createDevice returns a 43-char base64url token and stores only its sha256`: no row contains the token.
  - `deviceForToken finds the row and stamps last_seen_at; unknown token → null`
  - `pushTargets filters by notify type, skips rows without a push token, and skips sandbox events unless include_sandbox`
  - `sweepDemo deletes demo rows idle 30 days, then the oldest demo rows over the cap, and never a non-demo row`

  In `schema.test.ts`: `0003 creates devices and products`.
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/devices.test.ts test/schema.test.ts`. Expected: FAIL, because the module is missing.
- [ ] **Step 3: Write the migration and the module.**
  - The migration holds the spec's `devices` table (with `demo`) and the `products` table.
  - The token is 32 bytes from `crypto.getRandomValues`, base64url, and is hashed with SHA-256 hex through `crypto.subtle`.
  - `notify_types` is stored as JSON.
- [ ] **Step 4:** Run the same command. Expected: PASS. Then run `cd worker && bun run test`. Expected: 168 + the new tests pass.
- [ ] **Step 5: Commit** `feat(worker): devices table and module for paired phones`.

### Task 2: The copy and the booked sums

**Files:**
- Create: `worker/src/copy.ts`, `worker/src/booked.ts`, `worker/test/copy.test.ts`, `worker/test/booked.test.ts`

**Interfaces:**
- Produces:
  - `notificationFor(e: { type: EventType; store: StoreId; environment: Environment; productName: string; priceMicros: number|null; currency: string|null }): { title: string; body: string }`
  - `formatPrice(micros: number, currency: string): string`
  - `bookedFor(db, environment, now): Promise<{ h24: { currency: string; micros: number }[]; d30: { currency: string; micros: number }[] }>`

- [ ] **Step 1: Write the failing tests.**
  - `copy.test.ts`: one test per row of the spec's copy table, with a price and without one. For example, `started` with 51.27 USD on Play and the product "starter" gives `{ title: 'New subscriber 🦖', body: 'Someone just started starter (Play) for $51.27.' }`.
  - `refunded` without a price gives `'Stripe refunded a Pro payment.'`.
  - Sandbox gives a title beginning `'[Sandbox] '`.
  - `formatPrice(1_000_000_000, 'JPY')` is `'¥1,000'`, and `formatPrice(1_500_000, 'KWD')` is `'KWD 1.500'`, as Intl prints it in en-US.
  - No output contains a regional-indicator character.
  - `booked.test.ts`:
    - sums started, converted and renewed, minus refunded, per currency, inside 24 h and 30 d;
    - leaves out the other environment;
    - leaves out events with a null price.
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/copy.test.ts test/booked.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `formatPrice` uses `new Intl.NumberFormat('en-US', { style: 'currency', currency })` on `micros / 1e6`.
  - `bookedFor` is one SQL query grouped by currency, joining `events` to `subscriptions` for the environment.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(worker): notification copy and booked money`.

### Task 3: The push inside recordChange

**Files:**
- Create: `worker/src/push.ts`, `worker/test/push.test.ts`
- Modify:
  - `worker/src/record.ts`
  - `worker/src/admin.ts`: both imports pass `notify: false`
  - `worker/src/apple/routes.ts`: `processAppleNotification` takes `notify` and passes it on

**Interfaces:**
- Consumes: `pushTargets`, `recordPushResult` (Task 1), `notificationFor` (Task 2), `productName` (Task 4; until then the raw id).
- Produces:
  - `notifyDevices(env, sub: Subscription, event: EventInput, fetcher): Promise<void>`. It never throws.
  - `sendTest(env, device: DeviceRow, fetcher): Promise<{ ok: boolean; error: string|null }>`
  - `recordChange(env, ctx, sub, event, fetcher = fetch, opts: { notify?: boolean } = {})`. `notify` defaults to true.

- [ ] **Step 1: Write the failing tests** in `push.test.ts`, with a fake `fetcher` that records requests:
  - `a new Stripe start pushes to a device that wants started`: one POST to the Expo URL, with `to`, `title`, `body` and `sound: 'default'`.
  - `a duplicate (same payload hash) pushes nothing`
  - `a Stripe import and an Apple import push nothing`. These go through the admin import routes with a Stripe or Apple fake.
  - `a reconcile-recorded renewal pushes`
  - `DeviceNotRegistered clears that device's push token and leaves the others`
  - `a 503, a network throw, or bad JSON from Expo records last_push_error on every target, and the Stripe webhook still answers 200`
  - `150 targets are sent as two requests of 100 and 50`
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/push.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - When the change is not a duplicate and `opts.notify !== false`, `recordChange` adds `ctx.waitUntil(notifyDevices(...))` next to the PostHog mirror.
  - `notifyDevices` catches everything and maps the tickets back to devices by index.
- [ ] **Step 4:** Run `cd worker && bun run test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(worker): every new sale pushes to paired phones through Expo`.

### Task 4: Products and their names

**Files:**
- Create: `worker/src/products.ts`, `worker/test/products.test.ts`
- Modify:
  - `worker/src/stripe/routes.ts`: after a recorded change, `waitUntil(ensureStripeName(...))`
  - `worker/src/google/play-api.ts`: adds `listSubscriptionTitles`
  - `worker/src/admin.ts`: registers the routes below

**Interfaces:**
- Produces:
  - `productName(db, store, productId): Promise<string>`. It returns the display name, or the raw id.
  - `setProductName(db, store, productId, name, source: 'store'|'owner')`. A `'store'` write never overwrites an `'owner'` row.
  - `listProducts(db): Promise<{ store, productId, name: string|null, source: string|null }[]>`. It covers every product id in `subscriptions`, named or not.
  - `syncProducts(env, fetcher): Promise<{ named: number; unnamed: number }>`. It reads Stripe price → product name, and Play `monetization.subscriptions.list` with the first listing title.
- Routes:
  - `GET /admin/products` returns `{ items }`.
  - `PUT /admin/products/:store/:productId { name }` returns 204.
  - `POST /admin/products/sync` returns `{ named, unnamed }`.

- [ ] **Step 1: Write the failing tests.**
  - `a hand-set name survives a sync`
  - `a Stripe webhook for a new price fills its product name once`: the second event makes no second Stripe read.
  - `Play sync maps productId to the listing title`
  - `push copy uses the display name, else the raw id`
  - `the routes need ADMIN_TOKEN`
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/products.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Swap `productName` into `notifyDevices`.
- [ ] **Step 4:** Run `cd worker && bun run test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(worker): product display names from Stripe, Play and the owner`.

### Task 5: Device routes and admin device routes

**Files:**
- Create: `worker/src/device-routes.ts`, `worker/test/device-routes.test.ts`
- Modify:
  - `worker/src/index.ts`: mounts `/device`
  - `worker/src/admin.ts`: the device routes; exports `liveRow(db, datasets, environment)`, which `/admin/status` also uses

**Interfaces:**
- Consumes: Tasks 1 to 4.
- Produces: the routes as the spec names them.
  - `POST /admin/devices` returns `{ id, token, pairUrl }`, where `pairUrl` is `revtile://pair?u=<encoded REVTILE_URL or request origin>&t=<token>&n=<encoded name>`.
  - Also `GET /admin/devices`, `DELETE /admin/devices/:id` and `POST /admin/devices/:id/test`.
  - The `/device` routes: `GET status?environment=`, `GET events`, `GET users/:id`, `PUT push`, `POST test` and `DELETE`.
  - `/device/status` returns the live row plus `booked`, `version` and `mode`.

- [ ] **Step 1: Write the failing tests.**
  - `device routes answer 401 for no token, an unknown token, and a revoked token`
  - `/device/status?environment=sandbox is 403 unless include_sandbox, and then counts sandbox rows only`
  - `the live SQL contains exactly one environment = 'production'`. This guards the substitution.
  - `PUT /device/push validates notifyTypes against EventType and stores them`
  - `POST /admin/devices returns a pairUrl whose t is a token deviceForToken accepts`
  - `DELETE /device removes only the calling device`
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/device-routes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The sandbox status swaps `environment = 'production'` for `environment = 'sandbox'` in the live SQL.
  - The `/device/events` and `/device/users` bodies reuse the admin helpers. Export them; do not copy them.
- [ ] **Step 4:** Run `cd worker && bun run test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(worker): device routes for the phone app and admin routes to pair one`.

### Task 6: Brontosaurus ingest and demo pairing

**Files:**
- Create: `worker/src/ingest.ts`, `worker/src/demo.ts`, `worker/test/ingest.test.ts`, `worker/test/demo.test.ts`
- Modify:
  - `worker/src/env.ts`: adds `DEMO_PAIRING?: string`
  - `worker/src/index.ts`: mounts `POST /demo/pair`
  - `worker/src/admin.ts`: registers `POST /admin/ingest`
  - `worker/src/reconcile.ts`: calls `sweepDemo`

**Interfaces:**
- Produces:
  - `parseIngest(body: unknown): { sub: SubscriptionInput; event: EventInput; productName: string|null } | { error: string }`. `payloadHash` is the sha256 of `ingest:<eventId>`.
  - `POST /demo/pair` returns `{ token, name: 'RevTile demo', url }`.

- [ ] **Step 1: Write the failing tests.**
  - `ingest: a missing or invalid field is a 400 naming it`
  - `ingest: a fresh event records, pushes, and fills productName`
  - `ingest: the same eventId again is a duplicate with no second push`
  - `/demo/pair is 404 unless DEMO_PAIRING is 1`
  - `/demo/pair makes a demo row with include_sandbox`
  - `the cron sweep keeps the demo rows at or under 1,000, evicting the oldest`
- [ ] **Step 2:** Run `cd worker && bunx vitest run test/ingest.test.ts test/demo.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `cd worker && bun run test && bun run typecheck`. Expected: all pass, and the typecheck is clean.
- [ ] **Step 5: Commit** `feat(worker): Brontosaurus ingest and per-install demo pairing`. Bump `REVTILE_VERSION` to `'1.3.0'` in the same commit.

### Task 7: Triceratops parity

**Files:**
- Modify: `server/test/server.test.ts`

- [ ] **Step 1: Write the failing test** `a Stripe webhook on the Bun server pushes to a paired device`. It uses the server's fake fetcher and real SQLite, with migration 0003 applied through `migrate`.
- [ ] **Step 2:** Run `cd server && bun test`. Expected: the new test FAILS only if parity is broken. If it passes at once, that is a finding to note: the parity already held, and the test now pins it.
- [ ] **Step 3:** Fix any gap in `server/src`. The `waitUntil` the server hands `createApp` must await pushes before the request's work is dropped.
- [ ] **Step 4:** Run `cd server && bun test`. Expected: 46 + new tests pass.
- [ ] **Step 5: Commit** `test(server): the Bun server pushes the same notification`.

### Task 8: CLI: phone, products, doctor

**Files:**
- Create: `cli/src/commands/phone.ts`, `cli/src/commands/products.ts`, `cli/test/phone.test.ts`
- Modify:
  - `cli/src/commands/index.ts`
  - `cli/src/commands/doctor.ts`
  - `cli/test/fake-admin.ts`: adds the devices and products routes
  - `cli/package.json`: `"version": "1.3.0"`, plus the QR dependency

**Interfaces:**
- Consumes: the admin routes from Tasks 4 to 6.
- Produces the commands:
  - `phone [--name] [--wait <sec>=120]`: prints the QR code and the pair URL, polls `GET /admin/devices` until the new id has a push token, then calls `POST …/test`.
  - `phone list`
  - `phone revoke <id|name>`
  - `phone test [<id|name>]`
  - `products`, `products sync`, `products name <productId> <name> [--store]`
  - `doctor` gains a phones line.

- [ ] **Step 1: Write the failing tests.**
  - `phone prints a QR and the pair URL, then the test result once the fake device registers`
  - `phone --json prints { id, pairUrl } and no QR`
  - `phone list prints no token`: assert the output has no `t=`.
  - `revoke by name`
  - `products name sets an owner name`
  - `doctor reports a device whose last push failed`
- [ ] **Step 2:** Run `cd cli && bun test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The QR library is the builder's choice; it must be pure JS so `bun build --compile` keeps working.
- [ ] **Step 4:** Run `cd cli && bun test && bun run typecheck && bun scripts/compile.ts`. Expected: all pass, and 5 binaries are built.
- [ ] **Step 5: Commit** `feat(cli): revtile phone and revtile products`.

### Task 9: The app's workspace, config, icons and logic modules

**Files:**
- Create:
  - `mobile/package.json` (`@revtile/mobile`; scripts `test: bun test src`, `typecheck`, `icons`, `sprites`)
  - `mobile/app.config.ts`, `mobile/eas.json`, `mobile/tsconfig.json`
  - `mobile/scripts/make-icons.ts`
  - `mobile/src/lib/pair.ts`, `mobile/src/lib/api.ts`, `mobile/src/lib/servers.ts`, `mobile/src/lib/format.ts`
  - `mobile/src/lib/*.test.ts`
- Modify: root `package.json` (workspaces add `mobile`)

**Interfaces:**
- Produces:
  - `parsePairUrl(s: string): { url: string; token: string; name: string } | null`. It accepts `revtile://pair?…`, the same as `https://…`, and a pasted string with whitespace.
  - `class DeviceApi { constructor(server, fetcher); status(env); events(since?); user(id); setPush(p); test(); unpair() }`. It throws `Unpaired` on a 401.
  - `ServerStore` over an injected key-value store (`expo-secure-store` in the app, a Map in tests): `list()`, `add()`, `remove(id)`, `active()`, `setActive(id)`.
  - `formatBooked`, `formatCount`, `relTime`.
- `app.config.ts`:
  - It reads `REVTILE_BUNDLE_ID` (default `chat.charli.revtile`), `EAS_PROJECT_ID` and `REVTILE_DEMO_URL`.
  - The name is `RevTile` and the scheme is `revtile`.
  - Android adaptive icon background `#000000`, `userInterfaceStyle: 'dark'`.
  - The `expo-notifications` plugin is set with `notification-icon.png` and color `#2bff3c`.
- Icons:
  - `make-icons.ts` turns `docs/art/app-icon/revtile-icon-1024.png` into the six files in `mobile/assets/`.
  - It keys pure black to transparent for the adaptive, monochrome, splash and notification icons.
  - It scales the adaptive foreground into the central 66%.
  - The notification icon is white on transparent, 96×96.
  - It uses `pngjs` or `sharp` (builder's choice).
  - `icon.png` is the 1024 source, copied as it is.

- [ ] **Step 1: Write the failing tests.**
  - `pair.test.ts`: a valid URL; a missing token gives null; a non-revtile scheme gives null; a URL-encoded name decodes.
  - `api.test.ts`: a 401 throws `Unpaired`; `status('sandbox')` sends `?environment=sandbox`; the Authorization header carries the token.
  - `servers.test.ts`: add, setActive, then remove the active one, which falls back to the next or null.
  - `format.test.ts`: the largest currency comes first in `formatBooked`.
- [ ] **Step 2:** Run `cd mobile && bun test src`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `bunx create-expo-app` only as a reference; write the files by hand to match the spec. Run `bun run icons` and look at the six outputs (Read the PNGs).
- [ ] **Step 4:** Run `cd mobile && bun test src && bun run typecheck && bunx expo-doctor`. Expected: all pass, and expo-doctor reports no errors.
- [ ] **Step 5: Commit** `feat(mobile): the RevTile app workspace, icons and its logic modules`.

### Task 10: The dinosaurs on the phone

**Files:**
- Create:
  - `mobile/scripts/sync-sprites.ts`
  - `mobile/src/art/sprites.generated.ts`
  - `mobile/src/dino/brain.ts`, `mobile/src/dino/brain.test.ts`
  - `mobile/src/art/sprites.test.ts`
  - `mobile/src/components/Dino.tsx`, `mobile/src/components/Sprite.tsx`

**Interfaces:**
- Produces:
  - `sync-sprites.ts` runs `dashboard/revtile-art.js` in `node:vm` with a stub `window` and `document`. It writes `{ COLORS, SPRITES, DINOS, AWAY_MIN_MS, AWAY_MAX_MS, EAT_MIN_MS, EAT_MAX_MS, BITE_MS, RUN_SPEED, RUN_MIN_MS, RUN_MAX_MS }` as a typed TS module.
  - `brain.ts`: `type DinoState = 'home'|'approaching'|'eating'|'leaving'|'fleeing'|'away'|'returning'`, and `step(state, event: 'tick'|'tap'|'tapFigure', nowMs, rand): Next`. `Next` carries the new state, the target x, the eaten fraction and the droppings flag. It is pure and holds no timers.
- Rules, the dashboard's:
  - A dinosaur eats a figure from the right edge over 60 to 120 s.
  - A whole figure leaves droppings, and the dinosaur wanders off.
  - A tap sends it running off the edge and away for 150 to 210 s, and gives back a half-eaten figure.
  - A tap on the droppings gives the figure back.
  - The constants come from the generated module.

- [ ] **Step 1: Write the failing tests.**
  - `sprites.test.ts`: the generated module equals a fresh run of the sync. This guards against drift from the dashboard.
  - `brain.test.ts`: there is one test per rule above, driven with a fixed `rand` and explicit clock values; a figure is eaten at most once until it is given back; no state reads any motion setting.
- [ ] **Step 2:** Run `cd mobile && bun test src`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `Sprite.tsx` draws the rows as `react-native-svg` `<Rect>`s.
  - `Dino.tsx` drives `brain.step` on a 70 ms interval, moves with Reanimated, and draws the eaten clip as a black overlay that grows from the right over the figure's text.
- [ ] **Step 4:** Run `cd mobile && bun test src && bun run typecheck`, then `cd dashboard && bun run test`. Expected: all pass, the dashboard still shows 89, and `git diff main -- dashboard/` is empty.
- [ ] **Step 5: Commit** `feat(mobile): the dinosaurs, from the dashboard's own sprite table`.

### Task 11: Screens and notifications

**Files:**
- Create:
  - `mobile/app/_layout.tsx`, `mobile/app/index.tsx` (Home), `mobile/app/feed.tsx`, `mobile/app/who.tsx`, `mobile/app/settings.tsx`
  - `mobile/app/pair.tsx`: the scanner, the paste box and "See the demo"
  - `mobile/src/lib/push.ts`: permission, `getExpoPushTokenAsync({ projectId })`, then `setPush` with the defaults
  - `mobile/src/theme.ts`: the dashboard palette and pixel font

**Interfaces:**
- Consumes: Tasks 9 and 10, and the `/device` routes.
- Behaviour:
  - A deep link `revtile://pair?…` opens `pair.tsx` already filled in.
  - `Unpaired` from any call removes that server and routes to `/pair`.
  - Home has the Production / Sandbox switch only when the server allows sandbox, and demo servers open on Sandbox.
  - The dinosaurs sit on the two booked tiles.
  - Tapping a notification opens Feed.

- [ ] **Step 1:** Run `cd mobile && bun run typecheck`. Expected: PASS.
- [ ] **Step 2: Walk the app in the iOS simulator** (ios-simulator-skill) against the proof server, once Task 13 step 1 is done. The walk:
  - pair by pasting a URL from `revtile phone --json`;
  - the Home tiles show numbers and the dinosaurs walk and eat;
  - Feed lists events;
  - Who finds `proof-1`;
  - Settings toggles a type and the change shows in `revtile phone list`;
  - unpairing returns to the pair screen.

  Record it with `mcp__show-your-work__show_video`.
- [ ] **Step 3: App Store readiness (owner, 2026-12-14).** Run the `appstore-review` skill on `mobile/`. Fix every rejection-risk finding (test first where it is code), and ledger every finding that is set aside, with its reason.
- [ ] **Step 4: Commit** `feat(mobile): home, feed, who, settings and pairing screens`.

### Task 12: Skill, docs, versions

**Files:**
- Modify:
  - `skills/revtile/SKILL.md`: the final phone step in setup (Raptor, Triceratops and Brontosaurus), and the products step
  - `README.md`: the phone section, Trilobite Mode under modes, and the data table row for Expo, Apple and Google
  - `docs/brontosaurus.md`: "Send RevTile your sales", with TS, Python and curl
  - `CHANGELOG.md`: the 1.3.0 entry
  - `.claude-plugin/plugin.json` and `marketplace.json`: version `1.3.0`
- Create:
  - `docs/trilobite.md`, opening on the animal: older than the dinosaurs, the arcane way, building your own copy
  - `skills/revtile/reference/trilobite.md`

- [ ] **Step 1:** Run `bun run test` at the root. Expected: every workspace passes.
- [ ] **Step 2: Commit** `docs(revtile): the phone app, Trilobite Mode and Brontosaurus ingest`, with `--no-verify`, because it is docs and json only.

### Task 13: Proof server, builds, real devices

These steps touch outward systems. Each is named to the owner before it runs.

- [ ] **Step 1: Proof server.**
  - Deploy the `phone` branch Worker to `revtile-proof` (`wrangler deploy`), and apply migration 0003 (`wrangler d1 migrations apply revtile-proof --remote`).
  - Set `ADMIN_TOKEN` through wrangler stdin, set `DEMO_PAIRING=1` as a var, and set `REVTILE_URL`.
  - Seed three Stripe test-mode subscriptions through real test-mode checkout or the API, so their webhooks record them.
  - Expected: `revtile status` against the proof server shows them in sandbox counts.
- [ ] **Step 2: Builds.**
  - Create the Expo project `revtile` under `charli_expo` and set `EAS_PROJECT_ID`.
  - Upload push credentials (`eas credentials`): the APNs key on Charli Family Corporation's team, and an FCM v1 service account for a new Firebase project `revtile`, which Claude creates (owner, 2026-12-14). The project's Android app is `chat.charli.revtile`.
  - Run `eas build --platform all --profile preview`, then `eas submit` to TestFlight and Play internal testing.
- [ ] **Step 3: Devices (Claude).**
  - Claude installs the builds on the iOS Simulator (Apple-silicon simulators receive real remote pushes) and on an Android emulator with Google Play services (real FCM).
  - Claude pairs each with `revtile phone`.
  - A Stripe test purchase and an Apple sandbox test notification must each put a notification on both.
  - Claude takes the README screenshot, `docs/art/revtile-notification.png`.
  - If Expo will not issue a push token on the simulator, the iOS end-to-end check moves to the owner's TestFlight install when the owner next opens it. In that case the simulator screenshot uses `xcrun simctl push` with the exact payload `notifyDevices` sends. That is never a blocker.
- [ ] **Step 4: Triceratops.** Run `docker compose up` locally, pair the simulator, trigger a Stripe test webhook, and check that the notification arrives.
- [ ] **Step 4a: Power check (owner, 2026-12-14, after a simulator copy ran at 99% CPU for seven hours).** In the Release build on a simulator, Home open, sample the app's CPU every 5 s for 60 s while the dinosaurs are home or gone and the volcano is between bursts. Measured 2026-12-14 on the iPhone 17 Pro Max simulator: about 6-8% average (1.7-16.5% per 5 s); the owner stands on that, with no 5% target (owner ruling). The cost is react-native-svg redrawing a sprite on each leg/jaw frame; bitmap sprites are the known next step if it ever matters.
- [ ] **Step 4b: App Store readiness, again.** Rerun `appstore-review` on the final build's code, before the store records are filled in. Expected: no open high-severity finding.
- [ ] **Step 5: Listings (Claude).**
  - Write the listing copy, the screenshots, the privacy answers and the review notes for both stores, following "Getting through review" above.
  - Set up both store records up to the point of submission.
  - Then stop and tell the owner it is ready.
  - Submission happens on the owner's single word: "ship".
- [ ] **Step 6: After both listings are live** and the owner gives the word: merge `phone` to `main`, tag `v1.3.0`, run `scripts/release.ts` (binaries and the brew formula), and leave npm publish to the owner.
