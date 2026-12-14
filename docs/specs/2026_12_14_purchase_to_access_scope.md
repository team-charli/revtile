# Purchase to access: scoping the rest of RevTile's setup

Status: scope proposal (2026-12-14), not implemented. Branch read: `phone` at 18cd73b.

## 1. Where setup stops today (verified)

Setup's last two steps are `/revtile setup` step 12 ("Prove it") and step 13 (the phone):

- **Step 12** runs `/revtile doctor`, which passes when each store's *test notification* arrives as a heartbeat (`skills/revtile/SKILL.md`, step 12). It then *tells* the developer how their app calls `GET /entitlement/<user id>` and points to the README's "Your app's side".
- **`revtile quickstart`** ends the same way: "tell me … how my app asks whether a user is paying" (`cli/src/commands/quickstart.ts`).

So the assessment holds. Setup proves that each store can reach RevTile. It never shows that a customer can buy, end up on the right account, and get access in the app. Nothing in the skill touches the developer's app repository.

Six gaps stand between "notifications arrive" and "the agent finishes the job". Each was checked in code:

1. **Sandbox purchases never grant access.** The paying rule refuses every non-production row (`worker/src/entitlement.ts` `isPaying`: `if (sub.environment !== 'production' …) return false`; README "The paying rule": "Sandbox purchases are recorded and never counted"). Apple sandbox, Play test purchases (`testPurchase` → sandbox, `worker/src/google/map.ts:174`) and Stripe test mode (`livemode:false`) all land as sandbox.
   - **No end-to-end sandbox proof is possible today:** `/entitlement` answers `paying:false` after a successful TestFlight purchase.
   - **App Review would fail.** Apple's reviewers buy with sandbox accounts against the production build, so an app that gates on RevTile would refuse them access. This is the most urgent gap.
2. **Apple and the developer don't share a user id.** `appAccountToken` must be a UUID (`worker/src/apple/map.ts:23`), and Apple echoes it lowercased. RevTile stores the token itself as the `user_id` (`map.ts:248`). A developer whose ids aren't UUIDs (Firebase uids, Clerk `user_…`, integers) gets nothing back from `/entitlement/<their id>` for Apple purchases. No alias or mapping exists (`worker/src/store.ts` `forUser` matches `user_id` exactly).
3. **Ownership rests on whatever the device says.**
   - `/apple/verify` and `/google/verify` are unauthenticated. They check the store signature or token, which is right, and take an optional body `userId` used only when the store carries no account token (`apple/routes.ts:193,209`; `google/routes.ts`).
   - The account token itself is chosen by the client at purchase time.
   - Nowhere does a server that knows the signed-in user confirm that the purchase belongs to that user. The README says as much ("Have your server, not the device, call the verify routes if that matters to you") without supplying the path.
4. **`/entitlement` is server-only** (Bearer `ENTITLEMENT_TOKEN`, `worker/src/index.ts:19`), and rightly so. The docs assume the developer has a backend; an app without one has no supported path.
5. **Setup never inspects the app.** There is no discovery of the app's repo, platforms, sign-in, existing purchase code or backend, and no edits to it.
6. **Setup reports no outcome.** `revtile.local.json` records stores and URLs, but nothing about whether the app is integrated, verified, or blocked.

What already works, and stays:
- **Verification:** Apple JWS chain checks, Play Developer API reads with acknowledgement, and Stripe signed webhooks.
- **Updates:** notifications drive renewals, cancellations, refunds and expiries.
- **The paying rule** for revenue: grace periods and the renewal lag.
- **The rest:** `revtile who`, the dashboard and the phone.

Raptor (Worker) and Triceratops (Bun) share `createApp`, so any route change lands in both.

## 2. The developer journey (proposed)

A new phase, **`/revtile app`**, runs after setup, or alone against an existing RevTile. It is also step 14 of `/revtile setup`. The agent does the work and the developer approves each change.

1. **Discover (read-only).** The agent finds the app repo and reports in a few lines:
   - **Platforms and framework:** Expo/React Native, native Swift, native Kotlin, Flutter, web.
   - **Sign-in:** Supabase, Firebase Auth, Clerk, Auth0, the developer's own, or none.
   - **Existing purchase code:** StoreKit 2, Play Billing, expo-iap or react-native-iap, RevenueCat `react-native-purchases`, Stripe.
   - **Backend:** none, Supabase Edge Functions, Firebase Functions, their own Node/Bun/Python server, or Cloudflare Workers.
   - **Products:** the store product ids it finds.

   It names the supported path that applies, or says the case is unsupported and stops with a written plan.
2. **Plan.** One screen listing:
   - which files change in the app and in the backend;
   - what is reused (working purchase calls stay);
   - what the developer must do in App Store Connect or Play Console;
   - what can only be verified on a device.
3. **Bind identity.** The developer's backend calls RevTile's new **`POST /accounts/token`** (server-authenticated) with its own user id. RevTile answers with that user's `appAccountToken` (a UUID) and `obfuscatedAccountId` (opaque, under Play's 64-character limit), and records the mapping. The app fetches these from its own backend and passes them to every purchase.
4. **Verify through the trusted path.** After a purchase, the app sends the StoreKit 2 JWS or the Play purchase token to its **own backend**, over its authenticated session. The backend calls RevTile's `/apple/verify` or `/google/verify` with `Authorization: Bearer <ENTITLEMENT_TOKEN>` and the signed-in user id. RevTile:
   - verifies the transaction as today;
   - checks that its account token maps to that user;
   - answers 409 `belongs_to_another_account` if not.

   The app finishes or acknowledges the transaction only after RevTile has verified it.
5. **Gate access on the server's answer.** The backend reads the entitlement (step 6 below) and passes the app an answer it can enforce. Server-side checks that protect content ("is this request from a paying user?") call the same entitlement.
6. **Handle the customer paths** (§3), each with the app UI the agent writes: purchase, pending, failed, restore and reinstall, account change, cancellation, expiry, refund.
7. **Prove it in sandbox** (§5) and write the outcome ledger: each item complete, unverified or blocked, with the reason. `revtile doctor` prints it; `revtile.local.json` keeps it.

Developers who want **backend-only setup** or **have no app yet** stop after setup: `/revtile app` reports "not started", and the quickstart prompt offers that choice up front. **Brontosaurus** is unchanged. Its backend stays authoritative, and `/revtile app` is not offered there (beyond pointing to "Send RevTile your sales").

## 3. Customer paths in the first release

| Path | First release | How |
|---|---|---|
| Purchase | Yes | Account token on the purchase → backend verify (bound) → access |
| Pending (Ask to Buy, Play pending payment) | Yes | App shows "pending", grants nothing; the store notification or the next verify finishes it |
| Failed or cancelled purchase sheet | Yes | App message only; nothing sent to RevTile |
| Restore and reinstall | Yes | iOS: send `Transaction.currentEntitlements` JWS through backend verify. Android: `getAvailablePurchases` tokens through backend verify |
| Account change (a purchase made under user A, now signed in as B) | Yes | Verify answers 409; the app says the subscription belongs to another account, with no access for B |
| Cancellation | Yes (already server-side) | Access until period end, from the existing rule |
| Expiry | Yes (already server-side) | Notifications and the 6-hourly reconcile |
| Refund or revocation | Yes (already server-side) | Access ends at once, from notifications |
| Billing retry and grace period | Server already handles; app shows nothing special | Deferred UX |
| Upgrades, downgrades, crossgrades, offer codes, promotional offers, family sharing | Deferred | §6 |

## 4. Support matrix for the first release

| Case | First release |
|---|---|
| **iOS, Expo/React Native, with a backend the developer controls** | **Supported: the one dependable path** |
| Android, Expo/React Native, same library | Supported in code. Sandbox-proven only when the developer has Play internal testing set up; otherwise reported "unverified" |
| Native Swift (StoreKit 2) with a backend | Recipe only (same server contract); not proven by the fixture |
| Native Kotlin (Play Billing) with a backend | Recipe only; not proven |
| Apps already on RevenueCat `react-native-purchases` | Unsupported in the first release (a migration path is deferred). Discovery says so and leaves the app untouched |
| Flutter, Unity, Capacitor | Unsupported; discovery says so |
| No backend at all | Unsupported for enforced access. Offered: backend-only setup, plus a written choice (decision Decision 2) |
| Stripe web checkout | Unchanged (`client_reference_id` / `metadata.user_id`). Proven by setup's test webhook only; web paywall integration deferred |
| Backends: Supabase Edge Functions, a plain Node/Bun/Hono server | Recipes for both; the fixture uses Hono on Bun |

- **Expo apps: expo-iap 6.7.3 or newer.** It's the Expo module of the OpenIAP API.
  - It sets `appAccountToken` and `obfuscatedAccountId`.
  - Its unified `purchase.purchaseToken` is the StoreKit 2 JWS on iOS and the Play token on Android.
  - Pin ≥ 6.7.3: versions 6.7.0 to 6.7.2 could crash release builds on a cancelled Android purchase.
  - It doesn't run in Expo Go; it needs EAS dev builds.
- **Bare React Native: react-native-iap 17.** It has the same API, but it ended Expo support at v15.

  These library facts come from GPT-5.6 with live search (openiap.dev, 2026-12-14). I'll check them again when the first recipe is written.
- **Existing apps** keep their library when it is one of these two. A working StoreKit 2 or Play Billing flow is kept and wired into the verify path, not replaced.

## 5. Acceptance criteria and the sandbox proof

**The proof uses a fixture app,** `examples/sample-app/`:
- an Expo app with one subscription and a fake sign-in (two named test users);
- a tiny Hono-on-Bun backend holding `ENTITLEMENT_TOKEN`, run against a Triceratops RevTile on the owner's own machine. Nothing in the proof runs on Cloudflare or on any account shared with Charli (owner, 2026-12-14).

The agent runs `/revtile app` against this fixture, and against nothing hand-wired, so the proof tests the skill as well as the code.

**Acceptance: all from TestFlight and the iOS sandbox.**
1. User A buys. RevTile records:
   - one subscription with `user_id = A`;
   - the event in `revtile events`, and A in `revtile who A`;
   - a sale notification on the paired phone (sandbox switch on);
   - the purchase on the dashboard's sandbox view.
2. The backend's entitlement for A grants access, and the app's gated screen opens. For B it doesn't.
3. After deleting and reinstalling the app, restore as A grants access again. Restore while signed in as B gets the 409 path and no access.
4. A sandbox refund, or a cancellation that runs to expiry (sandbox renewals are accelerated), removes access on the next foreground check. The dashboard and the phone both show the change.
5. A pending purchase (Ask to Buy in the sandbox) grants nothing until it is approved.
6. Revenue figures and `paying` still exclude sandbox rows. Only access includes them.
7. `revtile doctor` shows the ledger: each item complete or unverified, with no item claimed without its evidence.

**Automated coverage, in CI:**
- Worker tests for the account-token route, the bound verify (match, mismatch, unauthenticated legacy), the sandbox access answer, and alias lookup.
- The same through the Bun server (parity).
- CLI tests for the ledger output.

The device steps are a written runbook the agent walks with the developer. They can't run in CI.

## 6. First implementation, and what is deferred

**First release (in build order):**
1. **Server.** Migration `0004_account_tokens.sql`: `account_tokens(user_id, apple_token UNIQUE, play_token UNIQUE, created_at)`.
   - `POST /accounts/token`, Bearer `ENTITLEMENT_TOKEN`.
   - Bound verify on `/apple/verify` and `/google/verify` when a Bearer token is present.
   - `forUser` resolves through the mapping.
   - An **access** answer that counts sandbox rows (Decision 1).
   - Every change applies to both Raptor and Triceratops.
2. **Skill.** `/revtile app` in `SKILL.md`, plus `reference/app_integration.md` and per-stack recipes:
   - `reference/app/expo_iap.md`
   - `reference/app/backend_supabase.md`
   - `reference/app/backend_hono.md`
   - `reference/app/storekit2_swift.md` and `reference/app/play_billing_kotlin.md` (recipes only)
3. **Discovery script.** `scripts/app-discover.ts`, read-only: it prints platforms, sign-in, purchase library and backend guesses with evidence paths.
4. **The ledger.** The `integration` block in `revtile.local.json`, and its lines in `revtile doctor`. `quickstart` gains the app-integration step and the backend-only / no-app choice.
5. **The fixture app and the runbook.** The proof in §5, run on Triceratops on the owner's machine. Raptor shares the same route code, and its Worker test suite covers it; no Cloudflare deploy is part of the proof.
6. **README.** "Your app's side" rewritten around the bound path.

**Deferred, each named in the ledger as "not covered":**
- RevenueCat migration;
- native-only sandbox proofs (Swift and Kotlin);
- Flutter, Unity and Capacitor;
- web paywall work for Stripe;
- upgrades, downgrades and crossgrades UX;
- offer codes and promotional offers (they need server signing);
- family sharing;
- billing-retry messaging;
- a client-callable access token for apps with no backend (Decision 2);
- a RevTile SDK. None is needed: the stores' own libraries plus the server contract cover the first release.

## 7. Account-owner actions and prerequisites

- **App Store Connect:**
  - an app record, and a subscription group and product (in "Ready to Submit" or approved; sandbox works once metadata is complete);
  - Paid Apps agreement active;
  - at least one sandbox tester account;
  - TestFlight for the fixture build;
  - the App Store Server Notifications URL (already in setup step 8).
- **Play Console** (Android proof only):
  - the app uploaded to internal testing once, by hand (the first upload can't come from the API);
  - a subscription product;
  - license testers;
  - RTDN configured (setup step 7).
- **Developer's backend:** a place to keep `ENTITLEMENT_TOKEN` as a server secret, and a deploy the agent can run or the developer runs.
- **For the fixture under Charli Family Corporation's accounts:** an App Store Connect app record "RevTile Sample" with one sandbox subscription, and a sandbox tester. This is the owner's work (agreements, tester creation).

## 8. Decisions that need the owner

**Decision 1. Sandbox and access.**
- **Recommendation:** split the answer. `paying` stays production-only for revenue, the dashboard and push "booked" figures. A new `access` field counts sandbox subscriptions, on by default, and a server setting (`SANDBOX_ACCESS=off`) turns it off.
- **Why it's safe:** only sandbox and test accounts can make sandbox purchases, so this opens nothing to the public.
- **What it fixes:** App Review and TestFlight work, and the §5 proof becomes possible.
- **Alternative:** leave it to the developer's backend to ask for `?environment=sandbox`. It is safer on paper, but it fails App Review unless the developer knows to do it, which defeats the point.

**Decision 2. Apps with no backend.**
- **Recommendation:** the first release requires a backend for enforced access. The agent offers to add the smallest one that fits the developer's stack (for example a Supabase Edge Function, or a route on the developer's own server).
- **Alternative:** a client-callable, per-user, short-lived signed access token minted by RevTile. It trusts the device to request its own user's token, so it needs the developer's sign-in to issue a verifiable identity (a JWT RevTile can check). It's possible, but it's a second contract per sign-in provider, so it is deferred.

**Decision 3. The first path to prove.**
- **Recommendation:** iOS, Expo with expo-iap ≥ 6.7.3, with a Hono backend, against Triceratops on the owner's machine.
- **Alternative:** prove Android in the same release. It doubles the device work and needs the Play internal-testing upload the owner does by hand.

**Decision 4. The fixture app's home.**
- **Recommendation:** `examples/sample-app` in the RevTile repo, under Charli Family Corporation's developer accounts as an unlisted TestFlight-only app ("RevTile Sample"), never submitted for sale. Its RevTile runs as Triceratops on the owner's machine; no Cloudflare.
