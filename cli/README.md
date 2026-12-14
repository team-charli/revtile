# revtile

**Only dinosaurs stand between you and your money.**

The command line for [RevTile](https://github.com/team-charli/revtile), the self-hosted RevenueCat alternative. It runs on your own Cloudflare account or your own server, verifies App Store, Google Play and Stripe subscriptions, and takes no cut.

```
npm i -g revtile        # or: brew install team-charli/revtile/revtile
revtile login https://<your RevTile Worker or server>
revtile status
revtile dashboard
```

| Command | Does |
|---|---|
| `revtile status` | Who just subscribed, who's paying by store, trials |
| `revtile who <user-id>` | Is this person paying, until when, and their whole history |
| `revtile subs` | Subscriptions, filtered by store or status |
| `revtile events --follow` | Subscribes, renewals and cancels as they land |
| `revtile import stripe` / `import apple` | Bring in subscribers you had before RevTile |
| `revtile dashboard` | The pixel-dinosaur dashboard in your browser, served from your own machine |
| `revtile doctor` | Is every store still reaching you? |
| `revtile export` | Every subscription and event as CSV or JSON |

The CLI reads your RevTile's admin API, which stays off until you set `ADMIN_TOKEN` on it. Setup and the rest of the docs are in the [main repository](https://github.com/team-charli/revtile).

MIT © 2026 Charli Family Corporation.
