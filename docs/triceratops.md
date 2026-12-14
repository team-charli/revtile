# 🦏 Triceratops Mode: RevTile on any server

Raptor Mode runs RevTile on Cloudflare. Triceratops Mode runs the same Worker on your own machine, a VPS, a home server or a spare laptop, under [workerd](https://workerd.dev): the open-source runtime that Cloudflare Workers itself runs on. It is not a port or a second implementation. The Worker, its store checks, its paying rule and its database schema are the same files in both modes.

## Run it

You need Node 22.19 or later.

```
revtile up --self-host
```

That copies the Worker to `~/revtile-worker` (or `--dir`), installs it, and makes its secrets. Then it starts it on `127.0.0.1:8787` (or `--port`) and logs the `revtile` CLI in to it. It listens on that machine only.

- **The secrets** are in `~/revtile-worker/.revtile.env`, readable only by you and ignored by git. They are two random tokens (`ENTITLEMENT_TOKEN` for your server, `ADMIN_TOKEN` for the CLI and the phone), plus the store keys you give with `--apple-key` and `--google-service-account`.
- **The data** is in `~/revtile-worker/.revtile-state`. The database creates and migrates itself on first start.
- **The six-hourly reconcile** runs on a Durable Object alarm, as on Cloudflare.

`revtile up --self-host` again stops the RevTile it started (and only that one), starts it with whatever you changed, and checks the new one answers; it keeps the tokens and the data. `revtile down` stops it. Store keys can also be added through a one-time page your RevTile serves (`revtile key-link`), which works on this machine's address. Non-secret settings (`APPLE_BUNDLE_ID`, `GOOGLE_PLAY_PACKAGE_NAME`, `POSTHOG_PROJECT_API_KEY` and the rest) go in `wrangler.jsonc` under `vars`, as in Raptor Mode.

It stops when the machine restarts; `revtile up --self-host` brings it back with its data, and `revtile doctor` says so when it finds it stopped. To have it start with the machine instead, run `revtile down`, then run what `revtile up --self-host` starts as a service (systemd, launchd):

```
~/revtile-worker/node_modules/workerd/bin/workerd serve --experimental -s http=127.0.0.1:8787 \
  --env-file ~/revtile-worker/.revtile.env --data-dir ~/revtile-worker/.revtile-state ~/revtile-worker/wrangler.jsonc
```

workerd marks its D1 support experimental, hence the flag.

## The egg

`revtile egg` serves the egg (your numbers with the dinosaurs) on your machine and opens your browser. The PostHog figures need `POSTHOG_PERSONAL_API_KEY` and `POSTHOG_PROJECT_ID` in that shell.

## A public address

Apple, Google and Stripe have to reach your RevTile over HTTPS. Pick one:

- **Your own domain and a reverse proxy** in front of the port (Caddy gets the certificate for you).
- **A tunnel**, if the machine has no public address.

Then:

- Point each store at `https://<your address>/apple/notifications`, `/google/rtdn` and `/stripe/webhook`, exactly as in Raptor Mode.
- Set `REVTILE_URL` to that address.
- Set `CLIENT_ADDRESS_HEADER` to the header your proxy puts the visitor's address in: `X-Forwarded-For` for most proxies, or `CF-Connecting-IP` behind a Cloudflare Tunnel. The phone app's routes are rate-limited by that address. With no header named, RevTile trusts none, because a visitor could set one themselves.

## Backups

Your subscriptions are the SQLite files under `.revtile-state/d1`. Copy that folder somewhere safe on a schedule. `sqlite3 <file> ".backup backup.sqlite"` makes a consistent copy of one file while RevTile runs.

## Several machines

workerd can run one RevTile across several machines that share an S3, R2, GCS or Azure bucket. That is its cluster mode, which workerd marks experimental. One machine is plenty for RevTile.
