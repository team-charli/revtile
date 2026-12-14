# RevTile: one understandable product, and the default journey

The aim is that a newcomer can predict what happens next and reach a working app with the fewest moves, counting recovery and upkeep, not only the next click. This records what was explored, what was chosen and why, and the journey that results.

## What a newcomer was asked to understand before

Four dinosaur modes up front (Raptor, Triceratops, Brontosaurus, Trilobite), each bundling unrelated choices: Raptor meant Cloudflare *and* a Claude artifact dashboard; Triceratops meant a separate Bun server *and* a password page. "wd" was a second concept to learn before getting a good default. The Claude dashboard alone needed two connectors, a document build and two dialogs.

## Approaches considered

1. **Modes first** (the old README): pick a dinosaur, then follow its walk. Clear to someone who already knows the trade-offs; a newcomer has to learn hosting, dashboards and billing authority before anything works, and every walk drifts from the others.
2. **One default walk; the dinosaurs name choices at the moment one matters** (chosen). A bare "set up RevTile" does the walk with no preference questions. Each choice appears only when it changes something, in the owner's words: "on my own machine" (Triceratops), "I already have billing" (Brontosaurus). Raptor is simply what happens. The names stay, as personality and as handles for people who know what they want.
3. **The phone app as the installer** (deploys the Worker itself through Cloudflare's temporary-accounts API, no agent). Fewest moves on paper. Rejected for now: Cloudflare's docs say that API belongs on a trusted backend, its proof-of-work is ~16M SHA-256 hashes, and redeploying after the claim needs a public, domain-verified Cloudflare OAuth client. A phone-started cloud agent gets the same single claim tap without those costs.

## wd

A newcomer should never need wd to get a competent default. So:
- **The default walk is the wd walk.** Choosing nothing gets Cloudflare, the stores the app's code uses, and the fewest owner moves.
- **wd remains a shortcut**: answering any question with "wd" takes its named default and keeps taking defaults for the rest of the walk.
- **An explicit preference overrides** a previous wd from then on ("skip Stripe", "on my own machine").
- **Fewest moves counts upkeep**: the RevTile folder lives in the app's repository (`<repo>/revtile`, settings in git, secrets git-ignored), so a later session or another machine finds it; `revtile up` updates in place keeping settings, secrets and data; `revtile doctor` lets any session resume.

## What the agent infers, and what only the owner decides

| From the app and the defaults | Only the owner |
|---|---|
| Stores sold (StoreKit / Play Billing / expo-iap / Stripe in the code) | Signing in: the Cloudflare claim, Google (one code), Apple and Play Console sessions |
| Bundle id, package name | Creating store keys only they can (Stripe's secret key) |
| Backend kind (Worker → service binding; other → .env) | The test purchase on a device |
| Existing billing (RevenueCat, Adapty, own receipts → Brontosaurus) | Exposing their own machine (a public address for self-hosting) |
| Hosting (Cloudflare unless asked) | Tapping the phone's pairing link |

## Cloudflare and Google, searched for moves (14 Dec)

- Temporary accounts + claim: deploy before any sign-in; one tap makes it the owner's. Secrets, the Durable Object and the rate limit work there (proved live).
- workerd: the same Worker self-hosted, no second server.
- Durable Object alarms (free plan since April 2025): the reconcile without a cron, which temporary accounts forbid.
- Browser Run with Live View: **Google refuses sign-in there** ("This browser or app may not be secure"); Browser Run always identifies itself as a bot. Containers: Workers Paid only, data-center IPs. So no remote browser can act in Play Console for the owner.
- Workers VPC (beta, free): a stable workers.dev address for a self-hosted RevTile, no domain, no open port.
- Not on Cloudflare: native push (Expo stays), keyless Google access, Stripe key provisioning.

## The default journey

**Phone first, no server, an iOS + Android app in a GitHub repo.** Owner moves are in bold.

1. **Install RevTile** from the store, **tap Set up RevTile**, **pick Claude Code**: it opens with the shared setup words.
2. The agent clones the app, reads its stores and ids, and runs `revtile up`. "Open this and sign up or sign in; your RevTile is yours from then on." **One tap, Cloudflare sign-up.**
3. App Store: the bundle id is enough to verify purchases. "Open App Store Connect → your app → App Information and set this as both Server URLs: `https://revtile.you.workers.dev/apple/notifications`." **One visit, one value.** (On a computer with the owner's own browser, the agent does it.)
4. Google Play: "Open this and sign in with your Play Console account, then paste me the code." **One sign-in, one paste.** The agent creates the service account, key, Pub/Sub and settings. "In Play Console, invite revtile@…iam.gserviceaccount.com (link), then set this topic: projects/…/topics/revtile-rtdn." **One visit, two values.**
5. The agent writes the app's purchase code and the backend's access check, and opens a pull request.
6. "Install the TestFlight build and buy the subscription with your sandbox tester, then open Pro." **One test purchase.** `revtile doctor`: purchase ✓ "a sandbox purchase unlocked access".
7. "Tap this on your phone: revtile://pair…" **One tap.** A test notification arrives; the phone confirms it; phone ✓.

**About 9 owner moves**, all sign-ins, single values, one purchase and one tap. RevenueCat asks for the same Apple and Google console steps, plus an account and an SDK.

**From a computer**, with Claude Code and its browser: the console visits in steps 3 and 4 become the agent's, leaving the claim, the Google code, the purchase and the pairing tap.

**Already have billing:** the claim, the agent's one call in their backend, the pairing tap.

**Interrupted, returning or upgrading:** `revtile doctor` shows the first item not done; `revtile up` updates in place.

## Owner views: access and paying

Testers and App Review get `access` without paying, so counting only `paying` makes a working test look like nothing happened. `revtile doctor` says it plainly ("a sandbox purchase unlocked access … No real customer yet"). The phone shows production by default, with sandbox behind a switch. Recommended next: a one-line "testing" note on the phone's home ("2 testers have access") while no real customer exists, so the phone and the CLI tell the same story.

## Still open

- A real device purchase through the whole path (needs the owner's TestFlight build).
- Whether Play's Permissions API accepts the owner's `gcloud` sign-in for the invite (would remove one Play Console value).
- A public address for self-hosting through Workers VPC (designed, not built).
