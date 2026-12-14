# RevTile: design

> Only dinosaurs stand between you and your money.

Charli Family Corporation's first open-source release. MIT license, public at
`github.com/team-charli/revtile`. Date: 2026-12-14.

## Why

RevenueCat takes 1% of gross tracked revenue once an app passes $2,500 a month: a fee
charged on the sticker price, before Apple's and Google's cut and before tax. It
does not move the money. It watches the stores' notifications, keeps a table of who
is paying, and draws charts. Charli does all of that on its own infrastructure and
pays nothing per dollar. RevTile packages Charli's setup so any app developer can run
the same thing on their own accounts, with Claude Code doing the setup.

Nobody runs RevTile as a service. Every piece lives on the developer's own Cloudflare,
PostHog, store and Claude accounts. RevTile is code, a skill that bootstraps it, and a
dashboard.

## The look

**Revised 2026-12-14 by the owner's mockup:** 8-bit pixel art on pure black. A
slime-dripping green RevTile logo, tabs (Overview, Revenue, Subscriptions,
Stores), cards with pixel borders and slime drips, a stepped recurring-revenue
chart, revenue-by-store bars, palms, a volcano and a lava band. Pixel dinosaurs
try to eat the revenue figures. Tapped, a dinosaur runs away for about three
minutes. One that eats a whole revenue figure leaves green dino-droppings. The
figure's value never changes underneath, and tapping the droppings restores it.
The paragraph below is the first direction, kept for the record.

RevTile is loud on purpose: neon cartoon dinosaurs in the style of children's dino
pajamas, never stone-age cartoons. Think hot magenta, acid green, electric cyan and
sunset orange on a near-black night sky, chunky rounded type, a friendly T. rex,
Raptor and Brontosaurus as mascots, glow, stickers and stars. The page should be
a showcase of over-the-top attention, and the numbers must still read in one glance.
The theme covers the dashboard, the README and the skill's printed output.

## Two modes

- **Raptor Mode** is the opinionated default and runs out of the box. The skill creates
  everything on the developer's accounts: one RevTile Worker on Cloudflare with a D1
  database, the stores' notifications pointed at it, PostHog wired up, and the
  dashboard in Claude. Nothing to find, nothing to host.
- **Brontosaurus Mode** is bring-your-own. The developer already keeps subscriptions
  somewhere, as Charli does in Supabase, and points the dashboard at their own
  queries. In version 1 this is a documented recipe with Charli's own setup as the
  worked example. No Brontosaurus code beyond the dashboard's swappable datasets.

## Goals for version 1

1. A Raptor setup that a developer with an app on the App Store, Google Play or the
   web with Stripe, any one of them or all three, completes with Claude Code in one
   sitting.
2. The Worker is the system of record for who is paying, verified against each store,
   with a full history of every change.
3. The developer's own app asks the Worker whether a user is paying.
4. A dashboard in Claude that answers, head-count first: who just subscribed in the
   last 5, 12 and 24 hours, how many pay by store, trials in flight, then the money with
   the sticker price and what reached the bank on one card, by store, who joined and
   who left, and the subscribers themselves.
5. Every change also goes to the developer's PostHog as an event, so their product
   analytics can join revenue.

## Non-goals for version 1

- A purchase SDK, paywall builder, or experiments. Developers use Apple's StoreKit,
  Google Play Billing and Stripe Checkout directly and hand the result to their Worker.
- Google Play's financial reports. The Play "reached the bank" figure is marked not
  wired, as on Charli's page.
- A hosted RevTile, a localhost server, a CLI, or mobile apps. Designed for, not built.
- Charli-specific rules: Charli's beta trial, account types, the Play crawler filter.

## Anti-goals

- RevTile touching money, or any third party seeing a developer's data.
- Any component RevTile itself must keep running.
- A dashboard that writes anything. Every query it stores only reads.
- Numbers that lie quietly. A figure that is missing, estimated or not yet reported
  says so on the page, never shows as zero.

## Approaches considered

1. **The view only**, reading a subscriptions table the developer already has. Quick,
   but it does not replace RevenueCat for anyone who lacks the table. Kept as
   Brontosaurus Mode.
2. **View plus plumbing**: a Worker receives and verifies the three stores'
   notifications and keeps its own store; the dashboard reads it. Chosen by the owner.
3. Plumbing first, view later. Rejected: the view is half the reason.

For the store: **D1** (chosen, builder's call within Raptor) against a Durable Object
with SQLite. A Claude dashboard reads only through Claude connectors. The stock
Cloudflare connector queries D1 through the Cloudflare API; nothing outside a Worker
can read a Durable Object's database, so a Durable Object would need each developer's
Worker to serve its own sign-in connector. D1 is created by the skill in one command,
so it runs out of the box just the same. If notification ordering ever needs a single
writer per subscription, a Durable Object can sit in front of D1 without moving data.

## The pieces

```
revtile/
  .claude-plugin/          Claude Code plugin manifest (install: /plugin marketplace add team-charli/revtile)
  skills/revtile/          the skill: SKILL.md + setup scripts
  worker/                  the RevTile Worker (TypeScript, Hono, D1)
  dashboard/               the dashboard's sources (page, scripts, datasets template)
  docs/                    README art, the Brontosaurus recipe, specs
```

### The Worker (`worker/`)

Routes, each verifying its caller before anything is written:

| Route | Caller | Verification |
|---|---|---|
| `POST /apple/notifications` | App Store Server Notifications V2 | JWS signed by Apple; chain checked to Apple Root CA G3 |
| `POST /apple/verify` | the developer's app after a StoreKit 2 purchase | the signed transaction, same chain |
| `POST /google/rtdn` | Google Pub/Sub push | Pub/Sub's OIDC token: issuer, audience, service account |
| `POST /google/verify` | the developer's app after a Play purchase | `purchases.subscriptionsv2.get` with the developer's service account; then acknowledge |
| `POST /stripe/webhook` | Stripe | Stripe's signature header |
| `GET /entitlement/:user_id` | the developer's server | bearer token the skill generates |
| `GET /health` | anyone | none; reveals nothing |

A daily cron re-reads every subscription whose period has ended without a renewal
from its store's API, and checks that each store's notification pipe still exists
(Charli's billing watch, ported).

The user is the developer's own id, supplied at purchase: Apple `appAccountToken`,
Play `obfuscatedExternalAccountId`, Stripe `client_reference_id` or subscription
metadata `user_id`. A purchase without one is kept and shown as unattributed, never
dropped.

D1 schema, two tables:

- `subscriptions`: one row per store subscription: `id`, `user_id`, `store`
  (`apple` | `google_play` | `stripe`), `store_ref` (original transaction id, purchase
  token or Stripe subscription id), `product_id`, `status` (`active` | `trialing` |
  `grace` | `past_due` | `canceled` | `expired` | `refunded`), `period_start`,
  `period_end`, `grace_until`, `auto_renew`, `price_micros`, `currency`, `environment`
  (`production` | `sandbox`), `created_at`, `updated_at`.
- `events`: append-only, one row per verified notification or verification: `id`,
  `subscription_id`, `store`, `type` (`started` | `trial_started` | `converted` |
  `renewed` | `canceled` | `uncanceled` | `billing_issue` | `recovered` | `expired` |
  `refunded`), `store_type` (the store's own name for it), `occurred_at`,
  `price_micros`, `currency`, `received_at`, `payload_hash` (unique, so a resent
  notification writes nothing twice).

The events table is what Charli lacks: churn and "paying on a past day" are read
from history, not guessed from current status.

Prices come from the stores: Apple's transaction `price` and `currency`; Play's
`lineItems[].autoRenewingPlan.recurringPrice`; Stripe's invoice amount. Annual and
other periods are normalized to a monthly figure for recurring revenue.

**The paying rule** (the entitlement): status `active`, `trialing` or `grace`, and
`period_end` (or `grace_until`) still ahead, production only. No hidden backstop:
the daily reconcile is what catches a missed notification.

Each change is also sent to the developer's PostHog as `revtile.subscription.<type>`
with store, product, price, currency, environment and the user id as distinct id.

Design for later: the routes and the store sit behind a small storage interface, so a
Durable Object, a local SQLite file or Postgres can replace D1. The Worker's HTTP
API is the seam a CLI, a local server or mobile apps will read.

### The dashboard (`dashboard/`)

A Claude Dashboard artifact, built from Charli Revenue's page and logic and themed
neon-dino. Two connectors on the developer's Claude account:

- **Cloudflare** (the stock connector): every live figure, by read-only SQL against
  the D1 database through the Cloudflare API. Account and database ids are written
  into the datasets by the skill at setup.
- **PostHog**: what reached the bank, from PostHog's Stripe source (balance
  transactions) and App Store Connect source (sales reports), both created by the
  skill on the developer's PostHog project.

Layout, as Charli Revenue: three stacked hero cells fill the first screen; the
window control, money tiles, one chart card and closed sections sit below the fold,
with definitions at the end. The counting rules live in one DOM-free script that the
tests load, and that a later CLI can reuse.

### The skill (`skills/revtile/`)

- `/revtile setup` walks Raptor Mode: checks the tools (wrangler, a Cloudflare login,
  bun), asks which stores the app sells on, collects each store's credentials (Apple
  App Store Connect API key, issuer, bundle id, vendor number; Google Play service
  account and package name; Stripe secret key), creates D1 and applies the schema,
  deploys the Worker with its secrets, points each store's notifications at it
  (Stripe webhook endpoint by API; Google Pub/Sub topic and push subscription;
  Apple's notification URL, by API where Apple allows and otherwise one guided
  click), wires PostHog, creates the dashboard, and fires a test notification
  through each store to prove the pipe end to end.
- `/revtile` prints the hero in the terminal with the dashboard link.
- `/revtile open`, `/revtile runs`, `/revtile doctor` (every pipe's health and the
  last notification from each store).
- `/revtile brontosaurus` walks pointing the dashboard at the developer's own queries.

Secrets go to Cloudflare Worker secrets, never into the repo, the dashboard or the
chat transcript beyond what the developer pastes.

## Version 1 is released when

1. The Worker's tests pass: every route against signed fixtures (Apple JWS built from a
   test chain, Stripe signatures from a test secret, Pub/Sub tokens from a test key),
   the paying rule, idempotent replays, the reconcile.
2. The dashboard logic's tests pass.
3. A proof instance runs end to end on the owner's Cloudflare account: deployed by the
   skill itself, with a Stripe test-mode webhook and an App Store sandbox test
   notification arriving and showing on a RevTile dashboard created from the
   owner's Claude account. Play's test notification is sent if a Play
   service account is on hand.
4. The repository is public at `team-charli/revtile`, MIT, tagged `v1.0.0`, with the
   themed README and the tagline.

## Left to the builder

The Worker's internal layout, test tooling (vitest with the Workers pool), the exact
D1 migrations, the dashboard's art within the theme, the skill's step wording, and
how each store's notification URL is set where the stores allow more than one way.
