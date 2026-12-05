# Ductila infrastructure

This document describes where Ductila runs, how a change gets from a commit to production, which
settings it needs, and how to operate it. It is written for the engineer who keeps it running.

> Checked against commit `0245b0b` (2026-12-04) on branch `h16/self-host`, which adds the deployment
> files ([Dockerfile](../Dockerfile), [.dockerignore](../.dockerignore),
> [deploy/](../deploy/README.md)) to `main` at `c5df53d` (pull requests up to #44), and the decision
> records up to ADR-022. **Production moved to the owner's server on 2026-12-05.** The first deploy
> (`3fbf542`, 00:12 UTC, `deploy/history.log` on the server) copied the Neon database, and the DNS
> record `ductila` became an A record to the server the same night; Traefik then got a Let's
> Encrypt certificate. Until that night the site ran on Vercel with the Neon database: Vercel last
> deployed `c5df53d`, on 2026-12-04 at 23:22 UTC (its `Vercel` commit status), and the runbooks of
> that period are this page at `c5df53d` (`git show c5df53d:docs/infrastructure.md`). The Vercel
> project and the Neon database are kept for a week as a way back, then deleted (step 7 of the
> move, [deploy/README.md](../deploy/README.md#first-setup-and-the-move-from-vercel)). What was
> observed on the live site is marked as such. Every statement comes from a file in this repository or from GitHub's records of it
> (commit statuses, workflow runs). When something is not in the repository, this document says so.
> When this page and the code disagree, the code is right.

Running the code on a laptop: [repository.md](repository.md) and
[apps/web/README.md](../apps/web/README.md). How the project got here: [history.md](history.md).
The commands for the server, step by step: [deploy/README.md](../deploy/README.md). The decisions
behind this setup: [ADR-008](adr/ADR-008-replay-y-versionado.md) (engine versions and replays),
[ADR-010](adr/ADR-010-pruebas-doradas.md) (golden tests),
[ADR-016](adr/ADR-016-telemetria-y-privacidad.md) (telemetry),
[ADR-017](adr/ADR-017-embed-licenciable.md) (embeddable player),
[ADR-021](adr/ADR-021-checks-run-locally.md) (checks on the owner's machine) and
[ADR-022](adr/ADR-022-accounts-with-a-password.md) (accounts with a password). Hosting and the
database are reversible defaults, listed in section 3 of [05-mvp.md](05-mvp.md), not ADRs; no ADR
records the move to the owner's server either.

## Contents

1. [Terms](#1-terms)
2. [Environments](#2-environments)
3. [The server](#3-the-server)
4. [Database (Postgres on the server)](#4-database-postgres-on-the-server)
5. [Environment variables](#5-environment-variables)
6. [Domains and sign-in](#6-domains-and-sign-in)
7. [Checks](#7-checks)
8. [Runbooks](#8-runbooks)
9. [Known gaps and risks](#9-known-gaps-and-risks)

## 1. Terms

| Term | Meaning in this document |
|---|---|
| The server | The owner's VPS, SSH host `aitera-vps` (address `2.25.188.131`): Hostinger, United States, 2 cores, 8 GB of memory, shared with his other projects ([deploy/README.md](../deploy/README.md)). Production runs there. |
| Image | `ductila-web:<tag>`, built from the [Dockerfile](../Dockerfile). The tag is the first 12 characters of the commit. The same image runs the app and the migration. |
| Docker Compose, compose project | The tool that runs the containers described in [deploy/compose.yml](../deploy/compose.yml). Its project is `ductila`, so Compose names its network `ductila_internal` and prefixes its containers and its volume with `ductila`. |
| Traefik | The reverse proxy that is the only thing on the server publishing ports 80 and 443. It belongs to the AiteraLabs stack, another of the owner's projects, and routes each domain to its container. Its version (3.7.13) and its configuration are not in this repository. |
| `edge` network | The external Docker network that Traefik and the containers it serves share. `web` joins it; the database does not. |
| Router, middleware | Traefik objects, declared as labels on the `web` container: the router `ductila` (which host name, which entrypoint, which certificate) and the middleware `ductila-headers` (adds `Strict-Transport-Security`). |
| Let's Encrypt, resolver `le` | The certificate authority Traefik asks for the site's certificate. `le` is the name of that configuration in Traefik. |
| buildx builder | `ductila-builder`, a BuildKit builder in its own container that [deploy.sh](../deploy/deploy.sh) creates the first time. It builds the image with 1 core and 3 GB, so the other apps on the server keep a core. |
| `deploy/.env` | The variables of production, on the server only (mode 600, ignored by git). [deploy/.env.example](../deploy/.env.example) lists them. |
| `deploy/history.log` | One line per deploy on the server: time (UTC), commit, user. The last three lines decide which images stay. |
| Vercel, Neon | The hosting platform and the hosted Postgres that served Ductila until 2026-12-05, kept for a week as a way back. Neon offers a pooled and a direct connection string; the one-time copy to the server uses the direct one (section 4). |
| better-auth | The sign-in library ([apps/web/lib/server/auth.ts](../apps/web/lib/server/auth.ts)). It owns the tables `user`, `session`, `account`, `verification` and `rateLimit`. |
| OAuth App | A GitHub application that lets a person sign in with GitHub. It has one callback address. |
| Commit status | A label GitHub shows on a commit and its pull request, with a state (pending, success, failure). The local checks write `ci/local`. Vercel writes `Vercel` until its Git connection is removed (step 7 of the move). |
| Pinned case, golden run | A model and run options whose output fingerprint is fixed in [packages/engine/src/golden.ts](../packages/engine/src/golden.ts) (11 cases at engine 0.9.0). A golden run checks that every engine and browser still gives those fingerprints ([ADR-010](adr/ADR-010-pruebas-doradas.md)). |
| Engine version, frozen version | `ENGINE_VERSION` in [packages/engine/src/engine.ts](../packages/engine/src/engine.ts) (0.9.0). A frozen version is that engine bundled into one file in [packages/engine-archive/versions](../packages/engine-archive/versions), so a replay runs on the version that made it ([ADR-008](adr/ADR-008-replay-y-versionado.md)). |
| Playwright | The tool that drives Chromium, Firefox and WebKit for the end-to-end tests and the golden runs. |
| `_test` database | A Postgres database whose name ends in `_test`. The API tests refuse any other name, because they empty its tables ([apps/web/test/setup.ts](../apps/web/test/setup.ts)). |

## 2. Environments

### 2.1 Local development

[apps/web/README.md](../apps/web/README.md) gives the full steps. In short:

- **Postgres 17** runs in a Docker container named `strukt-pg`, on port 54329, with password `dev`
  and database `strukt` ([apps/web/.env.example](../apps/web/.env.example)).
- **The app** reads `apps/web/.env.local`, copied from `.env.example`. Without `DATABASE_URL` and
  `BETTER_AUTH_SECRET` it runs with accounts off: progress stays in the browser and shared runs use
  the long link ([apps/web/lib/server/env.ts](../apps/web/lib/server/env.ts), `backendEnabled`).
- **The dev server** listens on `http://localhost:3000` (`pnpm dev` from the repository root).

```bash
docker run -d --name strukt-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=strukt -p 54329:5432 postgres:17-alpine
cd apps/web
cp .env.example .env.local        # then fill BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm migrate                      # node --env-file-if-exists=.env.local scripts/migrate.mjs
cd ../.. && pnpm dev
```

The production image can also be built on a laptop, from the repository root:
`docker build -t ductila-web .` (the [Dockerfile](../Dockerfile)'s header). `.dockerignore` keeps
every `.env` file out of the image, in any folder, except `.env.example`.

### 2.2 Test databases

- **API tests** (`pnpm test:api`) read `TEST_DATABASE_URL`, which must name a database ending in
  `_test`. They create the tables, then truncate every table, `rateLimit` included
  ([apps/web/test/setup.ts](../apps/web/test/setup.ts)). Locally that is a second database,
  `strukt_test`, in the `strukt-pg` container.
- **End-to-end tests** (`pnpm test:e2e`) start the production build on port 4311 with a fixed set
  of variables: a test secret, `DUCTILA_AUTH_RATE_LIMIT=off`, no GitHub or email keys, and one embed
  licence for the domain `client.example` ([apps/web/playwright.config.ts](../apps/web/playwright.config.ts)).
  The server's output goes to `apps/web/e2e/.server.log`.
- **`pnpm ci:local`** starts its own Postgres 17 container, `ductila-ci-pg`, on `127.0.0.1:54331`
  with database `strukt_test`, and removes it after the run with its data volume
  ([tools/ci/local.mjs](../tools/ci/local.mjs)). Until 2026-12-05 the volume stayed behind, about
  50 MB a run.

### 2.3 Production

- **Status.** Production runs on the server since 2026-12-05 (see the note at the top). Before,
  it was the Vercel project with root `apps/web` and the Neon database that served the site from
  pull request #11 ([history.md](history.md)). Observed after the move: `/api/health` answered
  `{"ok":true,"accounts":true,"database":"ready","email":false,"github":true}`, with
  `Strict-Transport-Security: max-age=63072000` and `X-Robots-Tag: noindex, nofollow`.
- **Host.** The server `aitera-vps`, a Hostinger VPS in the United States with 2 cores and 8 GB of
  memory, shared with the owner's other projects ([deploy/README.md](../deploy/README.md)). The
  privacy page says the site and its database run on a server Ductila rents from Hostinger, in the
  United States ([apps/web/lib/pages.ts](../apps/web/lib/pages.ts)). The server's operating system
  and Docker version are not in the repository.
- **Containers.** One compose project, `ductila` ([deploy/compose.yml](../deploy/compose.yml)):
  `web` runs the image with `next start`; `postgres` holds the database; `migrate` runs the
  migration and exists only while it runs (profile `ops`). On the server everything lives in
  `~/apps/ductila`, a clone of the GitHub repository; the backups are in `~/backups/ductila`.
- **Address.** `https://ductila.deviego.xyz`, the `SITE_HOST` of `deploy/.env`. Traefik sends the
  requests for that name to `web` on port 3000. No other address serves the app.
- **Deploys.** By hand: `pnpm ship [commit]` on the owner's machine builds the image on the server,
  backs up the database, migrates it and restarts the app (runbook 8.1). A merge to `main` changes
  nothing on the server.
- **Database.** Postgres 17 in the `postgres` container, its data in the volume `pgdata`, reachable
  only from the app (section 4).
- **Version.** What runs on the server is recorded only there, in `deploy/history.log`. Until the
  move, Vercel serves `main` at `c5df53d`: engine 0.9.0, sign-in with a password or GitHub
  (section 6). Search engines are kept out (`ALLOW_INDEXING` empty, section 8.6).
- **No staging environment** is in the repository.

### 2.4 Previews

There are none on the server. Nothing builds a branch: `pnpm ship` puts one commit in production.
It accepts any commit that is on GitHub, a branch's included, so shipping a branch replaces
production rather than giving it an address of its own.

Until its Git connection is removed (step 7 of the move), Vercel still builds a preview of each
pushed commit on another branch (`c1f1f85`, on `h11/brand`, carries a `Vercel` status). To try a
branch before a merge, run its checks (runbook 8.5) or build the image locally (section 2.1).

## 3. The server

```mermaid
flowchart LR
  owner["Owner's machine<br/>pnpm ship, deploy/ship.sh"]
  browser["Browser"]
  subgraph server["Server aitera-vps, Hostinger, United States"]
    traefik["Traefik 3.7.13<br/>AiteraLabs stack<br/>ports 80 and 443, Let's Encrypt"]
    deploy["deploy/deploy.sh<br/>in ~/apps/ductila"] --> builder["buildx builder<br/>ductila-builder, 1 core, 3 GB"]
    builder --> image["image ductila-web:commit"]
    subgraph ductila["compose project ductila"]
      web["web<br/>next start, port 3000<br/>networks edge and internal"]
      migrate["migrate, profile ops<br/>node scripts/migrate.mjs"]
      pg[("postgres 17<br/>network internal<br/>volume pgdata")]
    end
    traefik -->|"network edge,<br/>router ductila"| web
    web --> pg
    migrate --> pg
    image -.-> web
    image -.-> migrate
    cron["cron, 03:25 UTC"] --> backup["deploy/backup.sh<br/>~/backups/ductila, 14 days"] --> pg
  end
  owner -->|"SSH aitera-vps"| deploy
  browser -->|"HTTPS, ductila.deviego.xyz"| traefik
```

| Setting | Value | Where it is recorded |
|---|---|---|
| Base image | `node:24-alpine`, a tag, not pinned to a digest | [Dockerfile](../Dockerfile) |
| Install | `pnpm fetch` from the lockfile into a build cache (`ductila-pnpm`), then `pnpm install --frozen-lockfile --offline` | Dockerfile; `packageManager: pnpm@9.12.0` in [package.json](../package.json) |
| Build command | `pnpm --filter @strukt/web build`, which is `next build` | Dockerfile, [apps/web/package.json](../apps/web/package.json) |
| What the image keeps | the repository after the build, with production dependencies only (reinstalled after the build) and no `.next/cache` | Dockerfile |
| What the build never sees | `node_modules` and `.next` anywhere; at the repository root, `.git`, `.github`, `.vercel`, `.ci-local`, `deploy`, `docs`, `experiments`, `artifacts`, `brand`, `tools`, `LICENSE` and test output; in any folder, Markdown files, and `.env` and `.env.*` except `.env.example` (so a change to text alone does not rebuild the image) | [.dockerignore](../.dockerignore) |
| Process | `next start` in `/app/apps/web`, as the user `node`; the files belong to root, so the app cannot change them | Dockerfile |
| Run-time settings | `NODE_ENV=production`, `PORT=3000`, `HOSTNAME=0.0.0.0`, `NEXT_TELEMETRY_DISABLED=1` | Dockerfile |
| Health check | `wget` on `http://127.0.0.1:3000/api/health` every 30 s, 5 s timeout, 3 retries, 20 s start period | Dockerfile |
| Builder | `ductila-builder`, buildx driver `docker-container`, 1 core (`DUCTILA_BUILD_CPUS`) and 3 GB | [deploy.sh](../deploy/deploy.sh) |
| Containers `web` and `migrate` | read-only filesystem; `tmpfs` on `/tmp` and `/app/apps/web/.next/cache`; every capability dropped; `no-new-privileges`; memory 512 MB (`web`) and 256 MB (`migrate`) | [compose.yml](../deploy/compose.yml) |
| Container `postgres` | `postgres:17-alpine` pinned by digest, memory 256 MB, network `internal` only, health check `pg_isready` | compose.yml |
| Restart | `web` and `postgres`: `unless-stopped` | compose.yml |
| Logs | Docker's `json-file`, 3 files of 10 MB per container | compose.yml |
| Proxy and TLS | router `ductila`: `Host(SITE_HOST)`, entrypoint `websecure`, certificate resolver `le`, middleware `ductila-headers` (`stsSeconds=63072000`); service port 3000 | labels in compose.yml; Traefik's own configuration is not in the repository |
| Plain HTTP | whether port 80 redirects to HTTPS is set in Traefik's entrypoints | not in the repository |

What the build does, from [apps/web/next.config.mjs](../apps/web/next.config.mjs):

- **Compiles the core packages from source.** `transpilePackages` lists the eight `@strukt/*`
  packages; webpack resolves their explicit `.ts` imports (`extensionAlias`).
- **Skips lint.** `eslint.ignoreDuringBuilds`: lint runs from the root with `pnpm lint`.
- **Sets headers.** `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: strict-origin-when-cross-origin` everywhere; `X-Frame-Options: DENY` and
  `frame-ancestors 'none'` on every page except `/embed/...`, which allows any frame
  ([ADR-017](adr/ADR-017-embed-licenciable.md)); `X-Robots-Tag: noindex, nofollow` on every page
  unless `ALLOW_INDEXING=1`, and on `/embed/...` always; one hour of cache for `/player.js`.
- **Hides the framework.** `poweredByHeader: false`: no `X-Powered-By: Next.js` on any response.
  Next computes these headers when it builds, so `ALLOW_INDEXING` is a build argument of the
  image: `deploy.sh` passes it from `deploy/.env` and tags the image `<commit>-indexed` when it is
  `1`, so changing it builds a new image (runbook 8.6).
- **Reads fonts from the repository.** The interface fonts are files in `apps/web/fonts` since
  `de42860`, after a failed download from Google Fonts broke two builds on 2026-12-03.

At run time the app is one long-running `next start` process in one container. It keeps one
Postgres pool of at most 5 connections ([apps/web/lib/server/db.ts](../apps/web/lib/server/db.ts)).
Nothing in the app runs on a schedule: expired analytics events are deleted by 2 % of the requests
that store an event ([apps/web/app/api/events/route.ts](../apps/web/app/api/events/route.ts), line
28; [ADR-016](adr/ADR-016-telemetria-y-privacidad.md)). The only scheduled job is the nightly
backup, from the server's crontab (section 4).

## 4. Database (Postgres on the server)

- **Service.** Postgres 17 (`postgres:17-alpine`, pinned by digest in
  [compose.yml](../deploy/compose.yml) and [backup.sh](../deploy/backup.sh)), the container
  `postgres` of the compose project. User and database are both `ductila`. The data is in the
  named volume `pgdata`.
- **Who reaches it.** Only containers on the network `internal`: `web`, `migrate`, and the
  throwaway containers of the copy from Neon. No port is published.
- **Password.** `POSTGRES_PASSWORD` in `deploy/.env`, generated by [deploy.sh](../deploy/deploy.sh)
  (`openssl rand -hex 32`) the first time it is empty. Compose builds `DATABASE_URL` from it:
  `postgres://ductila:…@postgres:5432/ductila`.
- **Connections.** One connection string, used by the app and the migration alike. There is no
  pooler: one process with a pool of at most 5 connections (section 3).
- **Schema.** Two sources, both applied by
  [apps/web/scripts/migrate.mjs](../apps/web/scripts/migrate.mjs): better-auth's tables, from the
  options in [auth.ts](../apps/web/lib/server/auth.ts) (`getMigrations`), then the application's
  tables `org`, `org_member`, `progress`, `replay` and `event`, from `APP_SCHEMA` in
  [db.ts](../apps/web/lib/server/db.ts). Every statement is `create … if not exists`: the script
  can run again, only adds, keeps no history table and has no way down. Columns and owners:
  [database.md](database.md).
- **Migrations run in every deploy,** after a backup and before the new app starts (runbook 8.2).
- **The copy from Neon, once.** With `deploy/neon.url` on the server (Neon's direct connection
  string, ignored by git), the first deploy copies the schema `public` of the Neon database into the
  new one with `pg_dump --schema=public | psql` in one transaction (Neon's own schema, which also has
  a table `user`, stays behind; see the #12 incident in [history.md](history.md)), using a Postgres client at least as new as Neon's server, then
  deletes the file. It refuses when the new database already has tables. What is written on Vercel
  after the copy and before DNS points at the server is not carried over
  ([deploy/README.md](../deploy/README.md#first-setup-and-the-move-from-vercel), step 3).
- **`rateLimit`.** Whether the Neon database got the `rateLimit` table before Vercel deployed pull
  request #41 is not recorded in the repository. The migration of the first deploy on the server
  creates it if the copy did not bring it.
- **Versions.** Local, test and production databases all run Postgres 17. The version Neon runs is
  not in the repository; the copy reads it at run time.
- **Backups.** [backup.sh](../deploy/backup.sh) writes a compressed `pg_dump` to
  `~/backups/ductila/ductila-<UTC time>.sql.gz` (folder mode 700, file mode 600) and deletes files
  older than 14 days (`BACKUP_DIR`, `BACKUP_KEEP_DAYS`). `deploy.sh` runs it before every
  migration; cron runs it every night at 03:25 UTC once step 8 of the move adds the line (the line
  is in [deploy/README.md](../deploy/README.md#backups); the crontab itself is not in the
  repository). `backup.sh --check FILE` restores a file into a throwaway Postgres and counts the
  rows of `user`, `progress` and `replay`. The restore into production is in the same README.
  **The backups stay on the server**: no copy leaves it yet (section 9).

## 5. Environment variables

Names and purpose only. Production's values live in `deploy/.env` on the server (mode 600, never
in git); each developer's live in `apps/web/.env.local`. The Vercel project still holds the
values of the old site until it is deleted. The app sees only the variables
[compose.yml](../deploy/compose.yml) passes to it: a new setting must be added there and to
[deploy/.env.example](../deploy/.env.example). "Production" says what production needs.

| Variable | Read by | Purpose | Production |
|---|---|---|---|
| `DATABASE_URL` | [env.ts](../apps/web/lib/server/env.ts) | Postgres connection. With `BETTER_AUTH_SECRET` it turns on accounts, saved progress and short links; alone it turns on stored analytics | **Required**: built by compose.yml from `POSTGRES_PASSWORD` |
| `BETTER_AUTH_SECRET` | env.ts, [auth.ts](../apps/web/lib/server/auth.ts) | Signs sessions | **Required**: generated on the server by deploy.sh; compose refuses to start without it |
| `BETTER_AUTH_URL` | env.ts | Public address of the app, used for sign-in redirects and page metadata | **Always set** by compose.yml: `https://${SITE_HOST}` |
| `SITE_HOST` | compose.yml, [ship.sh](../deploy/ship.sh) | The public host name: `BETTER_AUTH_URL` and the Traefik router rule come from it | **Required**: `ductila.deviego.xyz` |
| `POSTGRES_PASSWORD` | compose.yml | The database password, for the `postgres` container and `DATABASE_URL` | **Required**: generated on the server by deploy.sh |
| `DUCTILA_TAG` | compose.yml | Which image `web` and `migrate` run | Written by deploy.sh on every deploy |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | env.ts | "Continue with GitHub", when both are set | Optional; written into `deploy/.env` by hand (step 2 of the move) |
| `RESEND_API_KEY`, `EMAIL_FROM` | env.ts | An email provider. Nothing sends email yet; `/api/health` reports it as `email` | Not set |
| `PRIVACY_CONTACT` | env.ts | Address shown on the privacy page | Optional; copied from the Vercel project by hand |
| `ALLOW_INDEXING` | [next.config.mjs](../apps/web/next.config.mjs), [site.ts](../apps/web/lib/site.ts) | The launch switch: exactly `1` lets search engines in | **Must stay empty** until the owner decides (runbook 8.6) |
| `DUCTILA_EMBED_LICENCES` | [embed.ts](../apps/web/lib/server/embed.ts) | JSON list of embed licences, `[{"key","domains"}]`; malformed entries are dropped | Optional; copied from the Vercel project by hand |
| `DUCTILA_AUTH_RATE_LIMIT` | env.ts | `off` turns off the count of sign-in attempts | **Must not be set**: only the tests use it, and compose.yml does not pass it |
| `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL` | env.ts | The public address when `BETTER_AUTH_URL` is unset | Never used on the server; set by Vercel |
| `DUCTILA_BUILD_CPUS` | deploy.sh | Cores the image build may use (default 1). An environment variable of the `deploy.sh` process; `ship.sh` does not pass it | Default |
| `DUCTILA_SSH_HOST` | ship.sh | The SSH host to deploy to (default `aitera-vps`, from the owner's `~/.ssh/config`) | Default |
| `BACKUP_DIR`, `BACKUP_KEEP_DAYS` | backup.sh | Where backups go (default `~/backups/ductila`) and for how many days (default 14) | Defaults |
| `TEST_DATABASE_URL` | [test/setup.ts](../apps/web/test/setup.ts), [playwright.config.ts](../apps/web/playwright.config.ts) | Test database, name ending in `_test` | Not used |
| `CI` | playwright.config.ts | One retry and an HTML report when set; `pnpm ci:local` clears it for its checks. The Dockerfile's build stage sets `CI=1`; the running image does not | Not used |

The Dockerfile also sets `NODE_ENV`, `PORT`, `HOSTNAME` and `NEXT_TELEMETRY_DISABLED` (section 3).
`DATABASE_URL_UNPOOLED`, which the Neon integration added to the Vercel project for migrations, is
not used on the server. `DUCTILA_LOG_SIGN_IN_LINKS` is no longer read: `cb9853d` removed it with
the sign-in link.

## 6. Domains and sign-in

- **Public address.** `https://ductila.deviego.xyz`, the `SITE_HOST` of `deploy/.env`. Compose
  builds `BETTER_AUTH_URL` from it, so the Vercel fallbacks in
  [env.ts](../apps/web/lib/server/env.ts) (`VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`) are
  never used on the server.
- **DNS.** The zone `deviego.xyz` is at Hostinger. `ductila` is an A record → `2.25.188.131`,
  TTL 300, since 2026-12-05 (Hostinger's servers and the public resolvers 1.1.1.1, 8.8.8.8 and
  9.9.9.9 answered it that night). Before, it was a CNAME to Vercel. `*` and `@` were not touched ([deploy/README.md](../deploy/README.md#first-setup-and-the-move-from-vercel)).
  The rest of the zone is not in the repository.
- **Certificate.** Traefik asks Let's Encrypt (resolver `le`) for the certificate. It cannot get one
  until the name points at the server, which is why step 6 of the move recreates `web` after DNS
  answers `2.25.188.131`. Browsers are told to keep to HTTPS for two years by the middleware
  `ductila-headers` (`Strict-Transport-Security: max-age=63072000`).
- **Sign-in in production.** better-auth with an email and a password of 8 to 128 characters,
  signed in at once after registering, and GitHub when its keys are set. Sign-in and sign-up allow
  3 requests per 10 seconds per visitor address and path, the other auth routes 100 per 60 seconds,
  counted in the table `rateLimit`, so the count holds across restarts and deploys. The visitor
  address comes from the `X-Forwarded-For` header Traefik writes ([security.md](security.md)). An
  address is never checked by email, so a password account is never joined to a GitHub sign-in with
  the same address, and there is no password reset ([auth.ts](../apps/web/lib/server/auth.ts),
  [ADR-022](adr/ADR-022-accounts-with-a-password.md)). With accounts on, a level is played only by
  someone signed in.
- **Sessions across the move.** The server gets a new `BETTER_AUTH_SECRET`, and session cookies are
  signed with it, so sessions opened on Vercel are not expected to work on the server: people sign
  in again. Not observed.
- **GitHub OAuth App.** Callback `https://ductila.deviego.xyz/api/auth/callback/github`, the form
  `<BETTER_AUTH_URL>/api/auth/callback/github` from [.env.example](../apps/web/.env.example),
  unchanged by the move. The server gets a new client secret (step 2 of the move). Which account
  owns the app is not in the repository.
- **Email.** No provider. Resend needs a verified domain first (ADR-022, Context).
- **Organisations.** Each user gets a personal organisation on first use; progress and replays
  belong to it ([ADR-011](adr/ADR-011-multi-tenant.md)).

## 7. Checks

| Command | What it runs | Needs |
|---|---|---|
| `pnpm check` | `pnpm typecheck` (root [tsconfig.json](../tsconfig.json): `packages/*/src`), `pnpm lint` (ESLint over `packages` and `apps/web`, [eslint.config.js](../eslint.config.js)), `pnpm test` | Node, pnpm |
| `pnpm test` | Vitest over `packages/*/src/**/*.test.ts` ([vitest.config.ts](../vitest.config.ts)): engine, archive (every frozen version reruns its pinned cases), scenarios, Lab | Node |
| `pnpm test:api` | The route handlers called directly against Postgres ([apps/web/vitest.config.ts](../apps/web/vitest.config.ts)) | `TEST_DATABASE_URL` |
| `pnpm test:e2e` | `pnpm build:web`, then Playwright in Chromium, Firefox and WebKit, one worker; a test fails on any console error | `TEST_DATABASE_URL`, browsers |
| `pnpm golden:browsers` | The pinned cases in a Web Worker in the three browsers ([tools/golden/run.mjs](../tools/golden/run.mjs)) | browsers |
| `pnpm ci:local` | All of the above, plus a Linux arm64 leg in Docker ([tools/ci/local.mjs](../tools/ci/local.mjs)) | Docker, browsers, `gh` |

**What `pnpm ci:local` runs**, one check after another, because the browsers and the build already
use every core: `check`; the web app's typecheck, then its build; `api`; `e2e` in three browsers;
`golden` in three browsers; and the Linux leg, which copies the commit (`git archive HEAD`, not the
working tree) into the image `mcr.microsoft.com/playwright:v1.65.2-noble` and runs
`pnpm install --frozen-lockfile`, `pnpm check` and `pnpm golden:browsers` there. Logs go to
`.ci-local/`. Windows is not covered. The production image is not built: the first build of a
commit's image is the one `pnpm ship` runs on the server.

**When it publishes.** Only a full run on a clean working tree, of a commit already on GitHub,
writes the commit status `ci/local` (success or failure, with a one-line description).
`--no-linux` publishes as `ci/local (no Linux)`. `--only=…`, `--no-publish` or uncommitted changes
publish nothing. The first published status is on `c1f1f85`: success, "6 checks passed on macOS and
Linux, 5 min", 2026-12-04 02:12 UTC.

**Why GitHub Actions are off.** From 2026-12-04 01:05 UTC every job of the workflow was refused
with "The job was not started because recent account payments have failed or your spending limit
needs to be increased"; the last run that passed started at 23:49 UTC the day before. The owner
chose not to pay for minutes on a private repository, and `185f412` moved the checks to his Mac
([ADR-021](adr/ADR-021-checks-run-locally.md)). [.github/workflows/ci.yml](../.github/workflows/ci.yml)
now runs only by hand (`workflow_dispatch`) and is the only definition that covers Windows. Earlier,
`972ad14` had dropped the hosted macOS job: its runners were not assigned on three runs in a row and
bill at ten times the Linux rate. `main` has no branch protection: GitHub offers it to a private
repository only on a paid plan.

```mermaid
flowchart TB
  commit["Commit on a milestone branch<br/>hNN/topic"] --> push["git push"]
  push --> clean{"Working tree clean?"}
  clean -->|"yes"| ci
  clean -->|"no: commit first"| commit
  subgraph ci["pnpm ci:local on the owner's Mac, tools/ci/local.mjs"]
    check["check<br/>typecheck, lint, unit tests"] --> build["web<br/>typecheck, next build"]
    build --> api["api<br/>route tests, Postgres 17 in Docker"]
    api --> e2e["e2e<br/>Chromium, Firefox, WebKit"]
    e2e --> golden["golden<br/>pinned cases in a Web Worker"]
    golden --> linux["Linux arm64 container<br/>check and golden on the commit"]
  end
  linux --> status["Commit status ci/local<br/>success or failure"]
  status --> pr["Pull request shows ci/local"]
  pr --> merge{"Owner merges<br/>into main"}
  merge --> ship["pnpm ship on the owner's machine<br/>deploy/ship.sh"]
  ship --> deploy["deploy/deploy.sh on the server<br/>image, backup, migration, app"]
  deploy --> live["ductila.deviego.xyz<br/>/api/health"]
```

## 8. Runbooks

Before any of these:

- **Ask the owner** before any production change: a deploy or a rollback (`pnpm ship`), a
  migration, a change to `deploy/.env`, a restore, a DNS or OAuth App change. He merges pull
  requests himself.
- **Never print an env file** (`apps/web/.env.local`, `deploy/.env` or `deploy/neon.url` on the
  server) or a variable's value, and never paste one into a chat, an issue or a commit.
- SSH access to `aitera-vps` comes from the owner's `~/.ssh/config`, which is not in the
  repository.
- The commands for the server are in [deploy/README.md](../deploy/README.md); the runbooks below
  say when to use them and what to watch.
- Steps marked **Gap** have no script in the repository.

### 8.1 Deploy a new version

1. Check that the pull request's head commit has `ci/local` success (runbook 8.5):
   ```bash
   gh pr checks <number>
   ```
2. The owner merges the pull request, in GitHub or with `gh pr merge <number> --merge`. Merges are
   merge commits ("Merge pull request #N from …"). Nothing deploys yet.
3. Ship `main` ([deploy/README.md](../deploy/README.md#deploy-a-version)):
   ```bash
   git checkout main && git pull
   pnpm ship            # or: pnpm ship <commit>
   ```
   `ship.sh` refuses a commit that is not on GitHub. On the server, `deploy.sh` fills any empty
   secret, builds the image unless it is already there (a first build takes several minutes on one
   core), starts Postgres, backs it up, runs the migration, starts the app, waits for its health
   check, appends a line to `deploy/history.log` and keeps the images of the last three deploys.
   Any failing step stops the deploy; the app that was running keeps running until step 4 of
   `deploy.sh` replaces it. If the new app then fails its health check, the old container is
   already gone: ship the previous commit (runbook 8.3).
4. `ship.sh` ends by printing the public health check. It should read
   `{"ok":true,"accounts":true,"database":"ready",…}` (runbook 8.8).

A schema change needs nothing more: the migration runs inside the deploy, before the new app
starts.

### 8.2 Run a production migration

Every deploy runs one ([deploy.sh](../deploy/deploy.sh), step 3): `backup.sh`, then
`docker compose --profile ops run --rm migrate`, which runs
[migrate.mjs](../apps/web/scripts/migrate.mjs) in the image of the commit being deployed, on the
network `internal`. The app that is running keeps serving meanwhile, and migrations only add, so it
keeps working on the new schema.

To run it by hand, for example after a "not migrated" health check:

1. Get the owner's approval.
2. On the server, in `~/apps/ductila/deploy`: run `./backup.sh`, then
   `docker compose --profile ops run --rm migrate`. It uses the image of the running deploy
   (`DUCTILA_TAG`) and prints:
   ```
   auth: <n> table(s) to create, <m> to alter
   application tables ready
   ```
3. Run it again: it must print `auth: 0 table(s) to create, 0 to alter`.
4. Check `/api/health` (runbook 8.8). It answers `ready` only when `user`, `rateLimit`, `org`,
   `progress`, `replay` and `event` all exist.

**Gap:** no migration history and no way down. A backup is taken before every deploy's migration;
restoring one is the only undo ([deploy/README.md](../deploy/README.md#backups)).

### 8.3 Roll back

1. **The app.** Ship an earlier commit
   ([deploy/README.md](../deploy/README.md#roll-back)):
   ```bash
   pnpm ship <earlier commit>
   ```
   The images of the last three deploys stay on the server, so going back to one of them builds
   nothing. An older commit is built again, which takes minutes. The deploy also runs that commit's
   migration, which finds nothing to create.
2. **For good.** Revert the merge on a branch, check it (runbook 8.5), merge it and ship:
   ```bash
   git switch -c revert/<topic> origin/main
   git revert -m 1 <merge-sha>
   git push -u origin revert/<topic> && pnpm ci:local
   ```
3. **The database stays.** Migrations only add tables and columns, so an older app runs on a newer
   schema; rows written by the newer version stay. To undo data, restore a backup
   ([deploy/README.md](../deploy/README.md#backups)): it replaces everything written since.
4. **Engine versions.** A replay stored by a newer build names an engine version the older build's
   archive does not hold. The older build shows it as `engineChanged` (not guaranteed identical,
   [packages/replay/src/envelope.ts](../packages/replay/src/envelope.ts)) until the newer version
   is back.
5. **Back to Vercel**, during the week after the move only: point the CNAME `ductila` at Vercel
   again. Data written on the server meanwhile stays on the server (step 7 of the move).

### 8.4 Freeze a new engine version

A change to the engine's results needs a new version; a published version never changes
([ADR-008](adr/ADR-008-replay-y-versionado.md), [packages/README.md](../packages/README.md)).

1. Change the engine in `packages/engine/src`. Bump `ENGINE_VERSION` in
   [engine.ts](../packages/engine/src/engine.ts) (line 22, `MAJOR.MINOR.PATCH`).
2. Add a pinned case for the new behaviour to [golden.ts](../packages/engine/src/golden.ts). From
   0.4.0 to 0.8.0 each version kept the earlier fingerprints and added one case; 0.8.1 changed the
   zones case's fingerprint instead (`ad5c002`). A fingerprint that changes gets its new `expected`
   value in the same commit.
3. Freeze it:
   ```bash
   pnpm engine:freeze
   # froze engine <version>: <size> kB, <n> pinned cases
   # registry: 0.3.0, 0.3.1, …, <version>
   ```
   [tools/archive/freeze.mjs](../tools/archive/freeze.mjs) refuses a version already frozen and a
   pinned case whose fingerprint differs from `expected`. It writes `<version>.js`, `.d.ts` and
   `.golden.json` in `packages/engine-archive/versions` and regenerates
   `packages/engine-archive/src/registry.ts`. Until it runs, the archive test "holds the current
   version" fails.
4. Recompute the Strukt Lab summaries on the new version; the Lab test fails until then
   ([packages/lab/README.md](../packages/lab/README.md)):
   ```bash
   node packages/lab/src/analyze.ts
   ```
5. If level 1's figures moved, update [apps/web/test/landing.test.ts](../apps/web/test/landing.test.ts)
   and look at the landing page. Keep the scope page text in `apps/web/lib/pages.ts` true.
6. Run every check (runbook 8.5). Never edit or delete a file in `packages/engine-archive/versions`:
   saved replays run on it.

### 8.5 Run local CI before a merge

1. Start Docker. The script stops with "Docker is not running" otherwise. Install the browsers
   once (not in a script): `pnpm exec playwright install chromium firefox webkit`.
2. Commit and push; the tree must be clean and the commit on GitHub for the result to be published:
   ```bash
   git status --short                 # prints nothing
   git push
   pnpm ci:local
   # commit <sha>
   # pass  check                        <s> s
   # …
   # All passed in <n> min. Logs: <repo>/.ci-local
   # Published on <sha>: success.
   ```
3. Options: `--no-linux` (no Docker image needed for that leg; publishes `ci/local (no Linux)`),
   `--amd64` (also the Linux leg on x64, emulated and slow), `--only=e2e,api` (named checks only,
   never published), `--no-publish`.
4. A failed check names its log in `.ci-local/`. The run removes any container named
   `ductila-ci-pg` before it starts and uses port 54331.
5. Check the status: `gh api repos/{owner}/{repo}/commits/$(git rev-parse HEAD)/statuses --jq '.[0]'`.

### 8.6 Turn on indexing at launch

Only when the owner decides the public launch.

`robots.txt` and the page metadata read `ALLOW_INDEXING` at run time
([robots.ts](../apps/web/app/robots.ts) and the locale layout are `force-dynamic`). The
`X-Robots-Tag` header is fixed when Next builds (section 3), so `deploy.sh` passes the variable to
the build and gives that image its own tag (`<commit>-indexed`). Not tested with `1` yet.

1. Set `ALLOW_INDEXING=1` in `deploy/.env` on the server (any other value keeps search engines
   out), then deploy again (`pnpm ship`): the new tag makes `deploy.sh` build a new image.
2. Check:
   ```bash
   curl -sI https://ductila.deviego.xyz/es | grep -i x-robots-tag     # prints nothing
   curl -s https://ductila.deviego.xyz/robots.txt                     # Allow: /, Disallow: /api/, …
   ```
   `/embed/...`, sign-in pages and replays stay out ([apps/web/app/robots.ts](../apps/web/app/robots.ts)).
3. To undo: empty the variable and deploy again the same way.

### 8.7 Add GitHub sign-in

Production on Vercel has it ("github":true on 2026-12-04). These steps set it up on the server, as
step 2 of the move does, or for another address.

1. **Gap:** no script. In GitHub, Settings, Developer settings, OAuth Apps, use the app whose
   callback is `https://ductila.deviego.xyz/api/auth/callback/github` (homepage
   `https://ductila.deviego.xyz`), or create one, and generate a client secret.
2. Write `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` into `deploy/.env` on the server, by hand:
   the secret never goes through a chat or the repository. Check that `SITE_HOST` is the host of the
   callback.
3. Recreate `web` so it reads them: deploy again (`pnpm ship`), or on the server
   `docker compose up -d --force-recreate web` in `~/apps/ductila/deploy`. Check that
   `/api/health` reports `"github":true`.

An OAuth App has one callback, so GitHub sign-in works only on the address in `SITE_HOST`.

### 8.8 Check health

```bash
curl -s -w ' %{http_code}\n' https://ductila.deviego.xyz/api/health
```

The commands that look at the containers, their logs and `deploy/history.log` are in
[deploy/README.md](../deploy/README.md#check).

| Answer | Meaning | Next step |
|---|---|---|
| `{"ok":true,"accounts":false}` 200 | `DATABASE_URL` or `BETTER_AUTH_SECRET` is missing | Not expected on the server, where compose refuses to start without them: check which host answered (DNS, section 6) |
| `{"ok":true,"accounts":true,"database":"ready",…}` 200 | The six tables exist; `email` and `github` say which sign-in is configured | None |
| `{"ok":false,…,"database":"not migrated"}` 503 | A table is missing | Runbook 8.2 |
| `{"ok":false,…,"database":"unreachable"}` 503 | The database did not answer | The `postgres` container: `docker compose ps` and its logs |
| No answer, an error page from Traefik, or a certificate error | Traefik does not reach `web`, or the name does not point at the server | `docker compose ps` and the logs of `web`; DNS (section 6). Traefik's own logs belong to the AiteraLabs stack |

[apps/web/app/api/health/route.ts](../apps/web/app/api/health/route.ts) reveals no secret. The
image's health check calls it every 30 seconds and marks the container unhealthy after three
failures; Compose restarts `web` only when its process exits. **Gap:** nothing outside the server
calls it on a schedule; there is no uptime check or alert in the repository. Logs are only on the
server (`docker compose logs`, 3 × 10 MB per container).

## 9. Known gaps and risks

Each item is checked against the repository.

**Deployment**

- **No automatic deploy.** A merge to `main` changes nothing on the server until someone runs
  `pnpm ship`, so production can fall behind `main` and nothing says so. `deploy/history.log`, on
  the server, is the only record of what runs.
- **Nothing checks a commit before it deploys.** `main` has no branch protection, `pnpm ci:local`
  runs only when someone runs it ([ADR-021](adr/ADR-021-checks-run-locally.md)), and `pnpm ship`
  deploys any commit on GitHub, a branch's included, without looking at `ci/local`.
- **No staging and no previews** (section 2.4).
- **The build runs on the production server**, in a builder held to 1 core and 3 GB so the other
  apps keep a core; a first build takes several minutes. `pnpm ci:local` never builds the image, so
  a broken Dockerfile shows up only there.
- **The image is large**: about 1.2 GB (not recorded in the repository). Three are kept for
  rollbacks. `deploy.sh` removes older images but never prunes the builder's cache; its size is not
  recorded.
- **A deploy restarts the only `web` container.** There is one replica, so requests during the
  switch fail; how long that takes is not measured.
- **One server, shared.** Ductila shares 2 cores and 8 GB with the owner's other projects; its
  containers are held to 512 MB (`web`) and 256 MB (`postgres`). Every request goes through the
  AiteraLabs stack's Traefik: a change or an outage there is an outage of Ductila.
- **The Node base image is a tag**, `node:24-alpine`, so rebuilding an old commit can bring a newer
  Node 24. Postgres is pinned by digest.
- **The move itself.** What is written on Vercel between the copy from Neon and the DNS change is
  not carried over; during the week of fallback, what is written on the server stays there.

**Database**

- **Backups only on the same server.** A lost disk or a compromised server loses the database and
  its backups together. Copying them off the server, encrypted, is not set up; `deploy/offsite.sh`
  of another project on the same server does it and can be copied
  ([deploy/README.md](../deploy/README.md#backups)).
- **The nightly backup depends on a cron line** added by hand (step 8 of the move). Nothing alerts
  when a backup fails; its output goes to `~/backups/ductila/backup.log`. A restore is checked only
  when someone runs `backup.sh --check`.
- **Migrations** keep no history table and have no down migration (runbook 8.2).

**Checks**

- **x86-64 and Windows.** [ADR-010](adr/ADR-010-pruebas-doradas.md) asks for golden runs on x86-64
  and arm64. `pnpm ci:local` covers macOS arm64 and Linux arm64; x86-64 only with `--amd64`;
  Windows not at all.
- **A workflow still triggers on push.**
  [.github/workflows/e4-determinism.yml](../.github/workflows/e4-determinism.yml) runs when
  `experiments/e4-engine/**` changes; its jobs would be refused like the others.

**Sign-in and email**

- **No email provider.** No password reset and no address check (ADR-022).
- **Rate limits are per route.** Sign-in and sign-up allow 3 requests per 10 seconds per address and
  path (better-auth's own rule) and the other auth routes 100 per 60 seconds; stored replays are
  capped at 60 per user per hour and analytics events at 300 per browser id per hour
  ([replays/route.ts](../apps/web/app/api/replays/route.ts),
  [events/route.ts](../apps/web/app/api/events/route.ts)). Nothing limits requests in front of the
  app: the Traefik router in compose.yml has no rate-limit middleware.
- **The visitor address comes from Traefik.** What better-auth gets on the server is to be checked
  on the live site after the move ([security.md](security.md)).

**Documentation drift found while writing this**

- [apps/web/README.md](../apps/web/README.md) and [apps/web/.env.example](../apps/web/.env.example)
  described sign-in by email link and Actions jobs; both were rewritten in `h13/docs` (#42).
- Section 3 of [05-mvp.md](05-mvp.md) lists Drizzle ORM, Sentry, PostHog and object storage for
  replays as defaults, and Vercel with a managed Postgres for hosting. The code uses `pg` with
  better-auth's migrations, first-party analytics
  ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)), no error-reporting service, stores replays as
  `jsonb` in Postgres, and moves to the owner's server. That plan is not rewritten.
- Two comments in the code and one ADR still describe Vercel: `publicUrl` in
  [env.ts](../apps/web/lib/server/env.ts) ("On Vercel the public address comes from the platform")
  and the rate-limit comment in [auth.ts](../apps/web/lib/server/auth.ts) and
  [ADR-022](adr/ADR-022-accounts-with-a-password.md) ("the app runs as many short-lived
  processes"). On the server the app is one process; counting in the database still holds the
  count across restarts and deploys.
