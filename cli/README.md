# revtile

**Only dinosaurs stand between you and your money.**

The command line for [RevTile](https://github.com/team-charli/revtile), the RevenueCat replacement you own. It puts your RevTile up on your own Cloudflare account or your own machine, verifies App Store, Google Play and Stripe subscriptions, and takes no cut. Your coding agent usually runs it for you.

```
npm i -g revtile        # or: brew install team-charli/revtile/revtile
revtile quickstart      # a prompt for your coding agent, which does the rest
```

| Command | Does |
|---|---|
| `revtile quickstart` | A prompt to paste into your coding agent, which sets RevTile up |
| `revtile up` / `up --self-host` | Puts your RevTile up (or updates it) on Cloudflare, or on this machine; logs this CLI in |
| `revtile down` | Stops the RevTile `up --self-host` started |
| `revtile doctor` | What is working: each store, your app's side, a purchase, the phone |
| `revtile key-link <store>` | A one-time page where the owner adds a store key themselves |
| `revtile phone` | Pairs the RevTile phone app (`--link` for a link to tap on the phone) |
| `revtile status` | Who just subscribed, who's paying by store, trials |
| `revtile who <user-id>` | Is this person paying, until when, and their whole history |
| `revtile subs` / `events --follow` | Subscriptions; changes as they land |
| `revtile import stripe` / `import apple` | Bring in subscribers you had before RevTile |
| `revtile egg` | Your numbers with the dinosaurs, in your browser, served from your own machine |
| `revtile export` | Every subscription and event as CSV or JSON |

The rest of the docs are in the [main repository](https://github.com/team-charli/revtile).

MIT © 2026 Charli Family Corporation.
