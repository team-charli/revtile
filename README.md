<p align="center"><img src="docs/art/revtile-hero.png" alt="RevTile: pixel money travels from customer to store to a marble bank on the Acropolis, chased by an orange stegosaurus while a purple dinosaur bites the bank's facade" width="100%"></p>

# RevTile by [Charli](https://charli.chat)

**Only dinosaurs stand between you and your money.**

<p align="center"><img src="docs/art/revtile-dashboard.png" alt="The RevTile dashboard, shown with sample data: new subscribers, recurring revenue, revenue by store, and pixel dinosaurs eating the revenue figures" width="100%"><br><sub>The dashboard, shown with sample data.</sub></p>

The dinosaurs are hungry. Leave one alone and it eats your revenue figure, bite by bite, and leaves green droppings where the number was. Tap it and it runs off for about three minutes. Tap the droppings and your number comes back. The real number never changes underneath. There is no off switch.

RevTile is your own subscription backend and revenue dashboard, set up for you by Claude Code. It does the job RevenueCat does: it hears from the App Store, Google Play and Stripe every time someone subscribes, renews, cancels or gets refunded. It checks that each message is genuine, keeps the record of who is paying, and answers your app when it asks. Then it draws the whole business as a loud, 8-bit dinosaur dashboard: inside Claude, in your browser, or on your phone, where every sale also lands on your lock screen.

> **RevTile is self-hosted.** There is no RevTile service, no RevTile account and no RevTile server. You run the code on **your** Cloudflare account or **your** own server, it writes to **your** database and **your** PostHog, and the dashboard lives in **your** Claude or **your** browser. Charli Family Corporation never sees your data, never touches your money and takes no cut. If this repository disappeared tomorrow, your copy would keep running.

## Why

RevenueCat charges nothing below $2,500 a month of tracked revenue, then 1% of all of it. The $2,500 is a threshold, not an allowance: at $2,520 a month you pay 1% of the whole $2,520. The 1% is taken on what your customers paid, before Apple's and Google's commission and before tax. RevenueCat doesn't move your money. It watches the stores' notifications and keeps a table.

### What it costs

At $60 a month per subscriber, with RevenueCat's list price ([pricing](https://www.revenuecat.com/pricing); Enterprise prices are negotiated):

| Paying subscribers | Your revenue per month | RevenueCat per month | RevenueCat per year | 🦖 RevTile per year |
|---:|---:|---:|---:|---:|
| 41 | $2,460 | $0 | $0 | $0 |
| 42 | $2,520 | $25.20 | $302 | $0 |
| 100 | $6,000 | $60 | $720 | $0 |
| 1,000 | $60,000 | $600 | $7,200 | $0 |
| 10,000 | $600,000 | $6,000 | $72,000 | $0 |
| 100,000 | $6,000,000 | $60,000 | $720,000 | $0 to $60 |

RevTile's column is what its pieces cost on their own free tiers:

- **Cloudflare Workers:** 100,000 requests a day ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)).
- **D1:** 100,000 rows written and 5 million read a day, 5 GB stored ([pricing](https://developers.cloudflare.com/d1/platform/pricing/)).
- **PostHog:** 1 million events and 1 million warehouse rows a month ([pricing](https://posthog.com/pricing)).

That's Raptor Mode. In Triceratops Mode the column is whatever your own server already costs, and Brontosaurus Mode adds nothing to the backend you already run.

Store notifications use a sliver of that. A renewal is one request and two rows, so 100,000 subscribers renewing monthly is about 3,300 a day. What can pass the free tier is your own app asking `/entitlement` more than 100,000 times a day. Cloudflare's Workers Paid plan then costs $5 a month, which is the $60. The stores' own commission is the same either way.

### Where your data lives

| Your data | With RevenueCat | 🦖 With RevTile |
|---|---|---|
| Who subscribed, to what, at what price, until when | RevenueCat's servers | Your Cloudflare account (a D1 database) |
| Every renewal, cancellation, refund and billing failure, as history | RevenueCat's servers | Your Cloudflare account (the same database) |
| The stores' notifications as they arrive | Sent to RevenueCat | Sent to your Cloudflare account (your Worker). Google Play's pass through your Google Cloud account (Pub/Sub) first |
| Your App Store key, Play service account and Stripe key | Uploaded to RevenueCat | Your Cloudflare account (Worker secrets) |
| Your users' ids, linked to their purchases | RevenueCat's servers | Your Cloudflare account, and your PostHog account if you send events there |
| Subscription events for analytics | RevenueCat's charts, plus the integrations you switch on | Your PostHog account |
| What reached your bank (Apple's sales reports, Stripe's balance) | RevenueCat's servers | Your PostHog account, pulled from your own App Store Connect and Stripe accounts |
| The revenue dashboard | RevenueCat's website | Your Claude account, reading through your own Cloudflare and PostHog connectors |
| The answer to "is this user paying?" | RevenueCat's API | Your Cloudflare account (your Worker), behind a password only you hold |
| The code that runs all of it | RevenueCat's, closed | Your own copy of this repository (MIT) |

The table is Raptor Mode. In Triceratops Mode, the Cloudflare rows become your own machine (the same Worker under workerd, its database on that machine's disk), and the dashboard can be your browser instead of Claude. In Brontosaurus Mode, the subscription rows stay wherever you already keep them. Every account in RevTile's column is one you already own or open yourself. No row says "RevTile", because there is no RevTile server for anything to live on.

The phone app adds one path: a notification's text goes from your server through Expo's push service to Apple (APNs) or Google (FCM). The app itself sends nothing to Charli. "See the demo" runs inside the app on sample data and talks to no server at all.

RevenueCat keeps more than custody. Its [Terms](https://www.revenuecat.com/terms) (§4.3 and §4.4, last modified March 20, 2024) let it analyze information "concerning Customer Data and data derived therefrom" and use it "for other RevenueCat offerings". They also let it disclose that information "in aggregate or other de-identified form", during and after your contract, and RevenueCat owns that aggregate. Its [State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps) report is built that way, from 115,000+ apps. Its sub-processors are listed [here](https://www.revenuecat.com/subprocessors). To be fair: we found no evidence that RevenueCat sells your customers' personal data, and its [privacy policy](https://www.revenuecat.com/privacy) and [data processing agreement](https://www.revenuecat.com/dpa) set limits on it.

RevTile is Charli Family Corporation's first open-source release. It is the setup [Charli](https://charli.chat) runs in production, packaged so you can run it too.

## Install

Add the plugin in Claude Code, then pick the setup for your mode (below):

```
/plugin marketplace add team-charli/revtile
/plugin install revtile@revtile
```

| Mode | Run | What it sets up |
|---|---|---|
| 🦖 Raptor (Cloudflare) | `/revtile setup` | Your database and Worker on Cloudflare, each store's notifications pointed at it, PostHog, the Claude dashboard, and a test notification through every pipe |
| 🦏 Triceratops (your own server) | `/revtile setup --anywhere` | The same RevTile Worker on your own machine under workerd, Cloudflare's open-source Workers runtime, with no Cloudflare account; the dashboard in your browser; the stores pointed at it |
| 🦕 Brontosaurus (your own backend) | `/revtile brontosaurus` | The dashboard over the subscriptions you already keep. For the phone app, a RevTile with no store keys that your backend tells about each sale |

Each takes one sitting. Then, in any mode, the [phone app](#the-phone-app) and [the CLI](#the-cli).

## Four modes

**🦖 Raptor Mode** is the default: everything runs on your own Cloudflare account, and everything is created for you:

```
 App Store ──┐                        ┌──▶ D1 (subscriptions + every event)
 Google Play ─┼──▶ your RevTile Worker ┼──▶ PostHog (revtile.subscription.*)
 Stripe ─────┘    (verifies each one)  └──▶ GET /entitlement/:user_id ◀── your app
                                             │
          Claude dashboard ◀── Cloudflare connector + PostHog connector
```

**🦕 Brontosaurus Mode** is bring-your-own. You already keep subscriptions somewhere, and you want the dashboard (and, if you like, the phone app) without moving them. `/revtile brontosaurus` points the dashboard at your own queries; for the phone, your backend reports each sale to a RevTile with one call. See [docs/brontosaurus.md](docs/brontosaurus.md).

**🦏 Triceratops Mode** runs anywhere. It's not a port: it's the same Worker, run by [workerd](https://workerd.dev), the open-source runtime Cloudflare Workers itself runs on, on your own server or laptop. The same store checks, the same paying rule, the same database schema, kept on that machine's disk. No Cloudflare account and no Claude needed to run it.

```
revtile up --self-host      # copies the Worker, makes its secrets, starts it on 127.0.0.1:8787
revtile dashboard           # the dashboard in your browser
```

Each store still has to reach it, so it needs a public HTTPS address: your own domain behind a reverse proxy, or a tunnel. See [docs/triceratops.md](docs/triceratops.md). `/revtile setup --anywhere` walks it.

**Trilobite Mode** is the phone app built yourself: the same open-source app under your own Apple, Google and Expo accounts, installed through TestFlight or Play internal testing, with nothing depending on Charli. Older than the dinosaurs, like building your own copy. See [docs/trilobite.md](docs/trilobite.md).

## The phone app

**RevTile** for iPhone and Android shows your RevTile's numbers and puts every sale on your lock screen: *"New subscriber 🦖 · Someone just started Starter (App Store) for $9.99."* It works with Raptor, Triceratops and Brontosaurus.

<img src="docs/art/revtile-notification.png" alt="A RevTile sale notification on an iPhone lock screen: New subscriber, someone just started Pro (monthly) on the App Store for €9.99" width="300">

```
revtile phone          # prints a QR code: scan it with the RevTile app
revtile phone list     # paired phones, notifications on, last push
revtile products       # the names notifications use for your products
```

- Your server sends each notification through Expo's push service, which hands it to Apple or Google. Pairing gives the phone its own key, which `revtile phone revoke` takes back.
- Brontosaurus owners report each sale to their RevTile with one call, `POST /admin/ingest` ([docs/brontosaurus.md](docs/brontosaurus.md#send-revtile-your-sales)).
- The app's privacy policy: [charli.chat/revtile/privacy](https://charli.chat/revtile/privacy/).

## The CLI

`revtile` runs your RevTile from the terminal, in any mode.

```
brew install team-charli/revtile/revtile      # macOS and Linux
npm i -g revtile                              # or: bunx revtile
```

There are also single-file downloads for macOS, Linux and Windows on each [release](https://github.com/team-charli/revtile/releases).

```
revtile quickstart --mode raptor                # a prompt to paste into your agent (Claude Code or any other) that sets RevTile up
revtile up                                      # puts RevTile up on Cloudflare (no account yet? it prints a link to claim it) and logs in
revtile up --self-host                          # or on this machine, under workerd
revtile login https://revtile.you.workers.dev   # from another machine; asks for your ADMIN_TOKEN, never echoes it
revtile status                                  # who just subscribed, who's paying, trials
revtile who <user-id>                           # is this person paying, and their whole history
revtile events --follow                         # subscribes, renewals and cancels as they land
revtile import stripe                           # bring in subscribers you had before RevTile
revtile dashboard                               # the dashboard in your browser, no Claude needed
revtile doctor                                  # is every store still reaching you?
revtile export --out revtile.csv                # every subscription and event
```

`revtile dashboard` serves the same pixel-dinosaur page from your own machine, reachable only from it, and opens your browser. Your token stays in the terminal, never in the page. The CLI reads your Worker through its admin API, which stays off until it has an `ADMIN_TOKEN` (`revtile up` makes one).

## What you need

| | 🦖 Raptor | 🦏 Triceratops | 🦕 Brontosaurus |
|---|---|---|---|
| Where it runs | A Cloudflare account (free is fine). With none yet, `revtile up` deploys to a temporary one you claim with one tap | A server or laptop with Node 22.19+, reachable over public HTTPS | Your existing backend; a Cloudflare account too if you want the phone app |
| Claude | Claude Code, plus the Cloudflare and PostHog connectors for the dashboard | Claude Code for setup only; the dashboard is in your browser | Claude Code, plus a connector to wherever your subscriptions live |
| PostHog | A project. Its Stripe and App Store Connect sources supply "what reached the bank" | The same, optional | Optional |
| Store credentials | Each store you sell on (below) | Each store you sell on (below) | None: your backend already handles the stores |

The store credentials, for Raptor and Triceratops:

| Store | What it needs |
|---|---|
| App Store | An In-App Purchase key (for the App Store Server API), an App Store Connect API key with the Admin role (for sales reports), your bundle id and vendor number |
| Google Play | A service account with Play Console access to your app, and a Google Cloud project for Pub/Sub |
| Stripe | A secret key |

Sell on only one or two stores? Skip the rest. A store without credentials is simply off.

## Deploy without an agent

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/team-charli/revtile/tree/main/worker)

The button copies RevTile's Worker into your own GitHub and deploys it on your own Cloudflare account: the database is created for you, and it asks for the two tokens. With an agent you never need it: `revtile up` does this for you, without a Cloudflare account to start with.

## Your app's side

This is for Raptor and Triceratops, where RevTile is your subscription backend. (In Brontosaurus Mode your own backend keeps that job.) RevTile has no SDK: your app uses the stores' own purchase libraries (StoreKit 2, Play Billing, or expo-iap in an Expo app), and your server talks to RevTile with your `ENTITLEMENT_TOKEN`, which never goes into the app.

1. **One account token per user.** When a user signs in, your server asks RevTile for that user's token and hands it to the app:

   ```http
   POST /accounts/token          Authorization: Bearer <ENTITLEMENT_TOKEN>
   { "userId": "<your user id>" }
   → { "userId": "...", "appAccountToken": "<uuid>", "obfuscatedAccountId": "<uuid>" }
   ```

   Your user ids keep whatever shape they have (Firebase, Clerk, numbers). The app passes `appAccountToken` with every App Store purchase and `obfuscatedAccountId` with every Play purchase. On the web, set Stripe Checkout's `client_reference_id` to your user id.

2. **Verify through your server.** After a purchase or a restore, the app sends what the store gave it (StoreKit 2's signed transaction, or Play's purchase token) to **your** server, which forwards it with the signed-in user's id:

   ```http
   POST /apple/verify            Authorization: Bearer <ENTITLEMENT_TOKEN>
   { "signedTransaction": "...", "userId": "<your user id>" }

   POST /google/verify           Authorization: Bearer <ENTITLEMENT_TOKEN>
   { "purchaseToken": "...", "userId": "<your user id>" }
   ```

   RevTile checks the store's signature, records the purchase for that user, and answers `{ "access": true, "paying": true, … }`. If the purchase's account token belongs to a different user, it answers **409** `belongs_to_another_account` and binds nothing. The app should finish (iOS) or let RevTile acknowledge (Play) a purchase only after this answer.

3. **Gate on `access`.** To ask whether a user may use the paid part of your app, your server calls:

   ```http
   GET /entitlement/<your user id>    Authorization: Bearer <ENTITLEMENT_TOKEN>
   → { "access": true, "paying": true, "store": "apple", "productId": "pro_monthly",
       "until": "2027-01-14T08:00:00Z", "environment": "production" }
   ```

   `access` is what unlocks the app. It counts test purchases too, so TestFlight, Play testing and App Review all work; only test accounts can make those. `paying` is real money only, and is what revenue and the dashboard count.

**If your backend is a Worker on the same Cloudflare account,** skip the token entirely: bind RevTile and call it directly, with no public URL in between.

```jsonc
// your Worker's wrangler.jsonc
"services": [{ "binding": "REVTILE", "service": "revtile", "entrypoint": "RevTile" }]
```

```ts
const { appAccountToken } = await env.REVTILE.accountToken(userId)
const verified = await env.REVTILE.verifyApple(signedTransaction, userId)  // { status, body }
const { access } = await env.REVTILE.entitlement(userId)
```

The store notifications you set up keep every subscription current: renewals, cancellations, refunds and expiries change the answer without the app doing anything. A verify call from the device itself (no token) still records the purchase, but only the store's own account token can tie it to a user.

## The paying rule

A subscription counts as paying while it is a production subscription in a live state (active, trialing or in a billing grace period) and its period, or its grace period, is still ahead. Cancelling stops renewal, not access: a cancelled subscription keeps paying until its period ends. A refund ends it at once. Sandbox (test) purchases are recorded and never counted as paying; they do give `access`, so testers and App Review can use the app. Because stores renew a little after the period ends (Stripe charges about an hour later, Play and Apple around expiry), an auto-renewing subscription stays paying for a renewal lag of 24 hours past its period, then stops unless the renewal arrives. The lag is the setting `RENEWAL_LAG_HOURS` (a Worker var), and `0` turns it off. A subscription set not to renew gets no lag. Every 6 hours your RevTile re-reads, from its store, any live subscription whose period ended without a renewal (after 6 hours for Stripe, 12 for Apple and Play). That way a missed renewal is caught before the lag runs out.

## Project layout

```
.claude-plugin/   the Claude Code plugin
skills/revtile/   the /revtile skill and its setup scripts
worker/           the RevTile Worker (TypeScript, Hono, D1), on Cloudflare or self-hosted under workerd
cli/              the revtile command
dashboard/        the dashboard's page, logic and datasets
mobile/           the RevTile phone app (Expo)
docs/             art, the Brontosaurus, Triceratops and Trilobite guides, design and plans
```

## Coming later

A widget, and the dashboard's dinosaurs learning the phone's tricks (any corner, either side, one eager eater). Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT © 2026 Charli Family Corporation. Free for all, RevenueCat included.
