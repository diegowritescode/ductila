# syntax=docker/dockerfile:1
# The web app as one image, run with `next start`. deploy/compose.yml runs it behind the server's
# Traefik, and the same image runs the database migration (apps/web/scripts/migrate.mjs).
# Build from the repository root: docker build -t ductila-web .

FROM node:24-alpine AS build
WORKDIR /app
ENV CI=1 NEXT_TELEMETRY_DISABLED=1 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
RUN corepack enable
# The lockfile alone decides what is downloaded, so this layer survives code changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=ductila-pnpm,target=/pnpm-store pnpm fetch --store-dir /pnpm-store
COPY . .
# Read by next.config.mjs while building: 1 lets search engines in (deploy.sh passes it from deploy/.env).
ARG ALLOW_INDEXING=
RUN --mount=type=cache,id=ductila-pnpm,target=/pnpm-store \
    pnpm install --frozen-lockfile --offline --store-dir /pnpm-store \
 && pnpm --filter @strukt/web build \
 # Keep only what runs: production dependencies, linked again from the store.
 && rm -rf node_modules apps/*/node_modules packages/*/node_modules \
 && pnpm install --prod --frozen-lockfile --offline --store-dir /pnpm-store \
 && rm -rf apps/web/.next/cache

FROM node:24-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Owned by root and run as `node`: the app cannot change its own files.
COPY --from=build /app /app
USER node
WORKDIR /app/apps/web
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node_modules/.bin/next", "start"]
