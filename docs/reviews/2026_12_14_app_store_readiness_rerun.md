# App Store readiness report

**Guidelines fetched:** https://developer.apple.com/app-store/review/guidelines/ on 2026-12-14 (live, uncached). Also read: Apple's "Describing use of required reason API".
**Project profile:**
- **What it is:** RevTile 1.3.0 (`chat.charli.revtile`), iPhone only. Expo SDK 57, expo-router, React Native; build 10 (EAS, commit `18cd73b`) is attached to the version.
- **What it does:** a free companion to a self-hosted subscription server. It pairs by QR code or a `revtile://` link with a confirm screen, and receives push via Expo.
- **What it doesn't have:** accounts, purchases, ads, analytics or tracking SDKs.
- **The demo:** "See the demo" runs on the phone with generated sample data and no network; its test notification is local.
- **Permissions:** camera (pairing code only) and notifications.
**Lanes run:**
- Safety + Business + Design (1, 3, 4).
- Performance + Before You Submit (2).
- Legal + privacy manifest (5, required-reason APIs).

ATT was skipped: there is no tracking SDK or IDFA use. A generative-AI lane was skipped: there is no generative AI. Plus a lead sweep of the usual deal-breakers.

## Verdict

- 🛑 **Will likely be rejected.** 1 blocker. It's a console answer, not code, and App Store Connect won't submit without it. After that: 6 risks, 11 nits.

## Findings

### Blockers

**[2.1(a) / Before You Submit] Content Rights Declaration not answered** — blocker
- *Evidence:* `ascelerate apps review preflight chat.charli.revtile --platform ios` (read live 2026-12-14) shows "Content rights ✗ Not answered"; the other 12 checks pass.
- *Why it fails:* App Store Connect won't submit a version whose content-rights question is unanswered.
- *Fix:* App Information → Content Rights: "does not contain, show or access third-party content". Rerun preflight.

### Risks

**[2.1(a) / 4.0] The demo's test notification fails silently or with a raw error when notifications are denied** (two lanes)
- *Evidence:*
  - The permission prompt only appears on tapping "See the demo" (`src/state.tsx`, `src/lib/push.ts:20-24`).
  - `DemoApi.test` (`src/lib/demo.ts:228-235`) calls `scheduleNotificationAsync` (`src/state.tsx:17-19`) without checking permission.
  - `app/settings.tsx:30-37` shows "Sent. It should land in a moment." or the raw expo-notifications error.
  - The switches look live while iOS blocks notifications.
- *Why it fails:* Reviewers often tap Don't Allow. The notes point them to "Send a test notification", and they get nothing, or a developer error string.
- *Fix:* Check `Notifications.getPermissionsAsync()` first. When it isn't granted, show "Notifications are off for RevTile" with a button that calls `Linking.openSettings()`, and return `ok:false`. Never show the raw rejection. Add to the notes: "Allow notifications when asked."

**[5.1.1(i)] The privacy policy has no retention/deletion section and no way to withdraw consent**
- *Evidence:* `charli-site-worker/content/revtile/privacy.md`: there's no retention text and no mention of Unpair. The old demo section that had both was removed. Unpair exists (`app/settings.tsx:38-42`, `DELETE /device`).
- *Why it fails:* 5.1.1(i) requires the policy to explain retention/deletion and how to revoke consent or request deletion. Apple's standard 5.1.1 rejection quotes this.
- *Fix:* Add a "Keeping and deleting data" section covering:
  - Unpair deletes the server's address, name and key from the phone, and this phone's record (key, push token, notification choices) from your server.
  - Turning notifications off in iOS Settings makes the app tell your server to drop the token.
  - The secure store can outlive an uninstall (Keychain).
  - Expo's retention, by reference.
  - support@charli.chat for deletion requests.

**[5.1.1(i)] The policy doesn't confirm that Expo gives equal protection**
- *Evidence:* `privacy.md` links Expo's policy only.
- *Why it fails:* 5.1.1(i) requires confirming that third parties give the same or equal protection.
- *Fix:* One sentence: Expo (650 Industries) processes this data only to deliver RevTile's notifications, under terms giving the same or equal protection; Apple and Google receive notification content only to deliver it.

**[2.3 / 5.1.1(i)] The live privacy page still describes the retired demo server**
- *Evidence:* `https://charli.chat/revtile/privacy/` (live) describes a Charli-run demo server keeping a device record. The app's copy (`app/pair.tsx:105`, `app/settings.tsx:69`) and the review notes say the opposite. The fix is on charli `dev` (2da26e646) but not in production (`d0fcfba8d`).
- *Why it fails:* The policy describes a data flow the binary doesn't have, next to in-app text that denies it.
- *Fix:* The owner promotes charli-site with the policy additions above and a new effective date. Then confirm the live page.

**[2.3.10] Screenshots 1 and 2 show "Play"**
- *Evidence:* The Home screenshot's Paying tile reads "App Store 290 · Play 176 · Stripe 152"; the Sales screenshot has "· Play ·" rows.
- *Why it fails:* 2.3.10 bars other platforms' or marketplaces' names in metadata. The binary is explained in the notes; screenshots are public.
- *Fix:* Retake from build 10 with no "Play" visible: Home cropped above the per-store line, or the demo seeded so the visible Sales rows are App Store and Stripe only.

**[Before You Submit / 2.1(a)] The reviewer can't reach pairing, the confirm screen or a real push**
- *Evidence:* Pairing needs a code from `revtile phone` (`app/pair.tsx:85-101`). The demo has no server. The notes supply no sample code.
- *Why it fails:* Before You Submit names "a sample QR code"; 2.1(a) asks for a demo of full features.
- *Fix:* Either:
  - say in the notes that pairing needs the user's own server, and that the demo covers every screen; or
  - supply a pairing code to a test-data RevTile. The proof server is now offline by the owner's ruling, so this means an owner decision.

### Nits

**[2.3.1(a)] The notes don't explain Production/Sandbox, "Sandbox too" or the server list.** *Fix:* add one line.

**[2.3] Screenshots show the old demo name ("RevTile demo").** *Fix:* retake from build 10.

**[2.1(a)] The demo's test ignores the switches** (it always sends "New subscriber"). *Fix:* use the first switched-on type, or say "Turn on at least one kind first".

**[2.1(a)] Who's result title follows the edited text box.** *Evidence:* `app/who.tsx:44`. *Fix:* keep the looked-up id with the answer.

**[5.1.1(i)] The policy doesn't mention the notification choices sent to the paired server.** *Fix:* add a clause.

**[5.1.1(ii)] Unpair silently forgets a server it couldn't reach.** *Evidence:* `app/settings.tsx:39`. *Fix:* say the server still has this phone, and point to iOS Settings to stop notifications.

**[5.1.1(ii)] No `NSLocalNetworkUsageDescription` in release builds, though LAN servers are allowed.** *Evidence:* `src/lib/pair.ts:30,36-44`. *Fix:* add a purpose string in `app.config.ts`.

**[1.1.6] A partly eaten figure reads as a smaller number** ("$1,23"). *Fix:* give the eaten part a visible bite edge.

**[1.5] Help goes to GitHub issues (it needs a login); the support email is only inside the policy.** *Fix:* point Help and the Support URL at charli.chat/revtile with support@charli.chat.

**[1.6] The pairing link carries the long-lived device token.** *Fix:* a single-use pairing code exchanged at a claim route (server change, a later version).

**[2.4.2] Home never goes idle while open** (the volcano and the chewing redraw at 70 ms). *Fix:* profile on a low-end iPhone; move motion to native-driven animation if the impact isn't Low. The owner set the current bar at about 6% (2026-12-14).

## Notes & limitations
- **App Privacy answers** (Device ID, not linked, App Functionality) were checked against the privacy manifest, not read back from App Store Connect.
- **Clean:**
  - the privacy manifest's required-reason codes, which are exactly the union of every dependency's manifest;
  - the camera purpose string;
  - notifications are never required;
  - no accounts, sign-in or purchases;
  - the dinosaurs and droppings (cartoon, 4+);
  - 4.2 (the demo covers every screen with no server);
  - 4.1 (original art and name).
- **Ordering before "ship":** answer Content Rights, fix the notification-permission path in code (needs a new build), extend the policy and promote charli-site, retake screenshots, then rerun preflight.
