# Triceratops Mode: RevTile on any machine with Docker.
#   docker build -f server/Dockerfile -t revtile .     (from the repo root)
#   docker compose up -d                                (or this, with a .env)
FROM oven/bun:1

WORKDIR /app

# The workspace manifests first, so a source change does not reinstall.
COPY package.json bun.lock ./
COPY worker/package.json worker/
COPY dashboard/package.json dashboard/
COPY server/package.json server/
COPY cli/package.json cli/
RUN bun install --frozen-lockfile --production

COPY worker/ worker/
COPY dashboard/ dashboard/
COPY server/ server/

# The one SQLite file lives here: mount a volume, back it up by copying it.
RUN mkdir -p /data && chown bun:bun /data
VOLUME /data

ENV NODE_ENV=production \
    REVTILE_DB=/data/revtile.sqlite \
    PORT=8787

USER bun
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["bun", "-e", "const r = await fetch('http://127.0.0.1:' + (process.env.PORT || 8787) + '/health'); process.exit(r.ok ? 0 : 1)"]

CMD ["bun", "server/src/main.ts"]
