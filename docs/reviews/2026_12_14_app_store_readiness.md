# App Store readiness report

**Guidelines fetched:** https://developer.apple.com/app-store/review/guidelines/ (Last Updated October 16, 2026) on 2026-12-14. The privacy manifest and required-reason API pages were read live the same day.

**Project profile:**
- **What it is:** RevTile mobile (`mobile/`), Expo SDK 57 with expo-router, iPhone only. A free companion app for a self-hosted subscription-tracking server.
- **Not present:** accounts, sign-in, purchases, ads, analytics, tracking, generative AI, user-generated content.
- **Pairing:** pairs with the user's own server (QR code, pasted link or `revtile://` link), or with a demo server Charli Family Corporation runs ("See the demo", no login).
- **Permissions:** camera (QR only) and notifications (Expo push).

**Lanes run:**
- Safety + Design (1, 4).
- Performance + Business (2, 3).
- Legal + App Privacy / required-reason APIs (5, 2.5).
- The App Tracking Transparency lane was skipped: the app has no tracking surface, no ad or attribution SDK, and no IDFA.

## Verdict

🛑 **Will likely be rejected.** One blocker (no privacy policy), plus risks that map to rules Apple enforces often (2.1 demo robustness, App Privacy accuracy).

## Findings

### Blockers

**[5.1.1(i)] No privacy policy, and none linked in the app** — blocker
- *Evidence:* absent: any privacy-policy URL in `mobile/app/*.tsx` or `mobile/src/**`. No policy document exists anywhere.
- *Why it fails:* Every app must link its privacy policy in App Store Connect and inside the app.
- *Fix:* Publish `https://charli.chat/revtile/privacy/` (owner, 2026-12-14: hosted by charli.chat) and link it from Pair and Settings.

### Risks

**[5.1.1 / 5.1.2(i)] "Data Not Collected" is not accurate** — risk
- *Evidence:*
  - `app.config.ts`: `NSPrivacyCollectedDataTypes: []`.
  - The demo stores the Expo push token on the publisher's proof server (`worker/migrations/0003_phone.sql`, `push_token`).
  - `getExpoPushTokenAsync` sends Expo the device token and an installation id.
- *Why it fails:* Collection by the developer or its partners covers both of these.
- *Fix:* Declare Device ID, not linked to the user, not used for tracking, for App Functionality, in the manifest and in App Store Connect. Name Expo and the demo in the policy.

**[5.1.2(i)] In-app privacy statements are inaccurate** — risk
- *Evidence:* `app/pair.tsx` ("talks only to your own RevTile server … nothing sent to Charli"), `app/settings.tsx`.
- *Fix:* Reword to say what actually happens (your server, plus Expo, Apple and Google for notifications, and the demo's own record), and link the policy.

**[5.1.1 / 2.5, ITMS-91053] DiskSpace required-reason API not declared** — risk
- *Evidence:* the prebuilt `ExpoFileSystem` framework uses `NSFileSystemFreeSize` and related APIs. The app manifest declares no DiskSpace entry.
- *Fix:* Declare every category in `app.config.ts`: DiskSpace E174.1/85F4.1, FileTimestamp C617.1/0A2A.1/3B52.1, UserDefaults CA92.1, SystemBootTime 35F9.1.

**[1.6 / 4.5.3] A deep link or scanned code pairs silently with any server, which then gets a push token** — risk
- *Evidence:* `app/pair.tsx` (a deep link pairs at once), `src/lib/pair.ts` (any `http:` server is accepted).
- *Fix:* Confirm before pairing, naming the server's host. Accept `http:` only for local-network servers.

**[4.2 / 2.1] The reviewer's way in is a muted third button, with no explanation of what RevTile is** — risk
- *Evidence:* `app/pair.tsx`.
- *Fix:* One line on what RevTile is, a link to `charli.chat/revtile`, "See the demo" as the primary button, and review notes.

**[2.1] Home can show production numbers labelled "sandbox"** (a race on the demo's first load) — risk
- *Evidence:* `app/index.tsx`, where `env` starts at production and the focus load races the switch.
- *Fix:* Start from the active server's side and drop answers whose `environment` doesn't match.

**[2.1] "See the demo" can hang for about 2 minutes on a slow server** — risk
- *Evidence:* `src/lib/api.ts` has no timeout, and the retry doubles the wait.
- *Fix:* A 10-second timeout per attempt, a visible "Connecting…" state and a plain error with a retry.

**[2.1] The reviewer's demo pairing can be pushed out by a flood of `/demo/pair` calls** — risk
- *Evidence:* `worker/src/demo.ts` and `devices.ts` evict the oldest by creation time, and there is no rate limit.
- *Fix:* A per-IP limit on `/demo/pair`, and evict the least recently seen first.

**[2.1] The demo shows zeros in its 24-hour figures** — risk
- *Evidence:* the proof server is seeded with monthly test subscriptions.
- *Fix:* A Stripe test-mode subscription on a daily price, so a renewal (and a sandbox push) lands every day of the review.

**[2.1] Who can't be demonstrated** — risk
- *Evidence:* `app/feed.tsx` (rows never show `userId`), `app/who.tsx`.
- *Fix:* Show the user id on feed rows, and let a row open Who filled in.

**[2.1] The dinosaurs blank the money figures with no visible hint** — risk
- *Evidence:* `src/components/ChompTile.tsx`.
- *Fix:* A small visible "tap to get it back" by the droppings, plus review notes. There is still no off switch (owner ruling).

**[2.3.1(a)] Review notes are needed** — risk
- *Fix:* Cover:
  - that the app is a companion to a self-hosted server;
  - "See the demo";
  - Settings → "Send a test notification";
  - a demo user id;
  - the dinosaurs;
  - that the store names are data sources.

**[2.3.10] "Play" appears in the UI** — risk
- *Evidence:* `app/index.tsx` (the paying breakdown).
- *Fix:* Explain in the review notes that it is a data source the server reports. Keep Android and Play out of the listing text and the hero screenshot.

**[4.1] Third-party product name in the listing** — risk
- *Fix:* Keep "RevenueCat" out of the name, subtitle, keywords, screenshots and promotional text.

### Nits

**[5.1.1(ii)/(iii)] Generic Face ID purpose string from the expo-secure-store plugin** — nit
- *Fix:* `['expo-secure-store', { faceIDPermission: false }]`.

**[2.1] "$0.00" booked shown before the status loads or on error** — nit
- *Fix:* Show "—" until the server answers.

**[2.1] No error boundary, and missing arrays in an answer crash the render** — nit
- *Fix:* Coerce answer shapes in `api.ts` and export an `ErrorBoundary` from `app/_layout.tsx`.

**[2.4.2] The dinosaur tick keeps running while Home is covered** — nit
- *Fix:* Pause the interval when the screen isn't focused.

**[1.5] No support link in the app** — nit
- *Fix:* A Help link (the GitHub issues page) in Settings, and the same as the Support URL.

**[4.0] Reduce Motion is not supported** — nit
- *Fix:* Owner ruling: no motion setting. Do not claim Reduced Motion in App Store Connect's accessibility answers.

**[4.3] Trilobite builds are the same app under other bundle ids** — nit
- *Fix:* `docs/trilobite.md` says these are for internal TestFlight and Play internal testing only, never for review.

**[2.3.9] Screenshots must use demo data** — nit
- *Fix:* Take every capture from the demo pairing.

## Notes & limitations

- **No listing artifacts:** no App Store Connect listing copy, screenshots, privacy answers or review notes exist in the repo yet. Findings about them are about what they must say.
- **Rerun:** after the fixes, the pass runs again before submission (plan Task 13 step 4b).
