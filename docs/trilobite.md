# Trilobite Mode: build the phone app yourself

Trilobites are older than the dinosaurs, and building your own copy of an app is about as old a way of getting one. Trilobite Mode is for owners who want nothing between them and their notifications that Charli runs: the same open-source RevTile app, built under your own Apple, Google and Expo accounts.

It works with any RevTile server (Raptor, Triceratops, or a Brontosaurus Worker taking `/admin/ingest`). The server needs no change: Expo delivers a push token to whichever Expo project issued it.

**For your own phones only.** Install it through TestFlight internal testing and Play internal testing. Never submit a Trilobite build for review or to a store: it is the same app as the published RevTile, and Apple and Google refuse duplicates.

## Steps

1. An Expo account, and `eas login`.
2. In `mobile/`, set your own identifiers (shell or `.env`):
   - `REVTILE_BUNDLE_ID=com.you.revtile`
   - `EXPO_OWNER=<your Expo account>`
   - `EAS_PROJECT_ID=` (from `eas init`)
   - `REVTILE_DEMO_URL=` (empty: no demo button)
3. Android: create a Firebase project with an Android app for your bundle id. Download its `google-services.json` into `mobile/` (it is git-ignored), and upload an FCM v1 service account key with `eas credentials`.
4. iOS: `eas credentials` creates or reuses your team's Apple Push Notifications key.
5. Build and install:
   - `eas build --profile preview --platform all`
   - `eas submit --profile preview` (TestFlight internal, Play internal track)
6. Pair as usual: `revtile phone`.
