# Ductila infrastructure

This document describes where Ductila runs, how a change gets from a commit to production, which
settings it needs, and how to operate it. It is written for the engineer who keeps it running.

> Checked against commit `793b72f` (2026-12-04) and the decision records up to ADR-022. Production
> runs `main` at `ec7bca0` (pull request #40), which Vercel deployed on 2026-12-04 at 03:36 UTC.
> On 2026-12-04 `/api/health` answered
> `{"ok":true,"accounts":true,"database":"ready","email":false,"github":true}` and every page carried
> `X-Robots-Tag: noindex, nofollow`. The three commits after `ec7bca0` (`cb9853d`, `d809a8c`,
> `793b72f`, branch `h12/home-auth`) are not deployed. Every statement comes from a file in this
> repository, from GitHub's records of it (commit statuses, workflow runs) or from a response of the live site on
> that day. When something is not in the repository, this document says so. When this page and the
> code disagree, the code is right.

Running the code on a laptop: [repository.md](repository.md) and
[apps/web/README.md](../apps/web/README.md). How the project got here: [history.md](history.md).
The decisions behind this setup: [ADR-008](adr/ADR-008-replay-y-versionado.md) (engine versions and
replays), [ADR-010](adr/ADR-010-pruebas-doradas.md) (golden tests),
[ADR-016](adr/ADR-016-telemetria-y-privacidad.md) (telemetry),
[ADR-017](adr/ADR-017-embed-licenciable.md) (embeddable player),
[ADR-021](adr/ADR-021-checks-run-locally.md) (checks on the owner's machine) and
[ADR-022](adr/ADR-022-accounts-with-a-password.md) (accounts with a password). Hosting and the
database are reversible defaults, listed in section 3 of [05-mvp.md](05-mvp.md), not ADRs.

## Contents

1. [Terms](#1-terms)
2. [Environments](#2-environments)
3. [Vercel](#3-vercel)
4. [Database (Neon)](#4-database-neon)
5. [Environment variables](#5-environment-variables)
6. [Domains and sign-in](#6-domains-and-sign-in)
7. [Checks](#7-checks)
8. [Runbooks](#8-runbooks)
9. [Known gaps and risks](#9-known-gaps-and-risks)

## 1. Terms

| Term | Meaning in this document |
|---|---|
| Vercel | The hosting platform that builds and serves the web app. One Vercel project serves Ductila. |
| Hobby plan | Vercel's free plan. The project is on it (not in the repository). |
| Production deployment | The build Vercel serves on the public addresses. Vercel makes one for every commit on `main`. |
| Preview deployment | A build of a commit on another branch, on its own address. It is not public. |
| Root Directory | The Vercel project setting that names the folder to build: `apps/web`. |
| Instant Rollback | Vercel's way to serve an earlier production deployment again without building. |
| Neon | A hosted Postgres service. Production's database is a Neon database (section 4). |
| Vercel Marketplace | Vercel's catalogue of third-party services. The Neon database was added through it, which also writes its connection strings into the project's variables. |
| Pooled, direct connection | Neon offers two connection strings: one through its connection pooler (many short-lived clients), one straight to Postgres (`DATABASE_URL_UNPOOLED`). The app uses the first; migrations use the second. |
| better-auth | The sign-in library ([apps/web/lib/server/auth.ts](../apps/web/lib/server/auth.ts)). It owns the tables `user`, `session`, `account`, `verification` and, from `cb9853d`, `rateLimit`. |
| OAuth App | A GitHub application that lets a person sign in with GitHub. It has one callback address. |
| Commit status | A label GitHub shows on a commit and its pull request, with a state (pending, success, failure). Vercel writes the status `Vercel`; the local checks write `ci/local`. |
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
  with database `strukt_test`, and removes it after the run
  ([tools/ci/local.mjs](../tools/ci/local.mjs)).

### 2.3 Production

- **Host.** One Vercel project with Root Directory `apps/web`, on the Hobby plan (the plan is not in
  the repository; the root directory is step 2 of "Deploying (Vercel)" in
  [apps/web/README.md](../apps/web/README.md)).
- **Addresses.** `https://ductila.deviego.xyz` (public) and the project's `vercel.app` address. The
  DNS records for `deviego.xyz` are not in the repository.
- **Deploys.** The GitHub repository is connected to the project: every merge commit on `main`
  since `0b2f27c` (pull request #13, 2026-12-03 01:17 UTC) carries a `Vercel` status that goes from
  pending to success in about a minute. The first deploys, of pull requests #11 and #12, came from
  the owner's machine; the Vercel link folder `.vercel` was ignored in `3c59f84`.
- **Database.** Neon Postgres, free plan, region `iad1`, added through the Vercel Marketplace (the
  plan and region are not in the repository; the evidence for Neon is in section 4).
- **Region.** No `vercel.json` sets one. A response on 2026-12-04 carried `x-vercel-id: iad1::…`,
  so functions ran in Washington, D.C. (`iad1`), the database's region.
- **Version.** `main` at `ec7bca0`, engine 0.9.0, sign-in by GitHub (section 6). Search engines are
  kept out (`ALLOW_INDEXING` unset, section 8.6).
- **No staging environment** is in the repository.

### 2.4 Previews

Vercel also builds a preview deployment for each pushed commit on another branch: `c1f1f85`, a
commit on `h11/brand`, carries a `Vercel` status from 2026-12-04 02:07 UTC. Which variables and
which database the previews get is set in the Vercel project, not in the repository.

## 3. Vercel

| Setting | Value | Where it is recorded |
|---|---|---|
| Root Directory | `apps/web` | [apps/web/README.md](../apps/web/README.md), "Deploying (Vercel)", step 2 |
| Framework | Next.js 15 (App Router), detected | same; `next` in [apps/web/package.json](../apps/web/package.json) |
| Install | pnpm workspace, detected | `packageManager: pnpm@9.12.0` in [package.json](../package.json), [pnpm-workspace.yaml](../pnpm-workspace.yaml) |
| Build command | `next build` (the `build` script) | [apps/web/package.json](../apps/web/package.json) |
| Production branch | `main` | `Vercel` statuses on every merge commit since `0b2f27c` |
| Node.js version | not in the repository | `apps/web/package.json` has no `engines`; the root asks for `>=22`; the manual workflow uses 24 |
| Regions, functions, crons | none configured | there is no `vercel.json` |
| Plan | Hobby | not in the repository |

What the build does, from [apps/web/next.config.mjs](../apps/web/next.config.mjs):

- **Compiles the core packages from source.** `transpilePackages` lists the eight `@strukt/*`
  packages; webpack resolves their explicit `.ts` imports (`extensionAlias`).
- **Skips lint.** `eslint.ignoreDuringBuilds`: lint runs from the root with `pnpm lint`.
- **Sets headers.** `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: strict-origin-when-cross-origin` everywhere; `X-Frame-Options: DENY` and
  `frame-ancestors 'none'` on every page except `/embed/...`, which allows any frame
  ([ADR-017](adr/ADR-017-embed-licenciable.md)); `X-Robots-Tag: noindex, nofollow` on every page
  unless `ALLOW_INDEXING=1`, and on `/embed/...` always; one hour of cache for `/player.js`.
  Next computes these headers when it builds, so a change to `ALLOW_INDEXING` needs a new
  deployment.
- **Reads fonts from the repository.** The interface fonts are files in `apps/web/fonts` since
  `de42860`, after a failed download from Google Fonts broke two builds on 2026-12-03.

At run time, each server process keeps one Postgres pool of at most 5 connections
([apps/web/lib/server/db.ts](../apps/web/lib/server/db.ts)). Nothing runs on a schedule: expired
analytics events are deleted by 2 % of the requests that store an event
([apps/web/app/api/events/route.ts](../apps/web/app/api/events/route.ts), line 28;
[ADR-016](adr/ADR-016-telemetria-y-privacidad.md)).

## 4. Database (Neon)

- **Service.** Neon Postgres on the free plan, in `iad1`, added through the Vercel Marketplace. The
  plan, region and Marketplace are not in the repository. What is: the privacy page says "Vercel
  hosts the site and Neon hosts the database, both in the United States"
  ([apps/web/lib/pages.ts](../apps/web/lib/pages.ts), line 126), and pull request #12 (`7f53fa2`),
  "Fix the health check on Neon": Neon adds a schema of its own with a table called `user`, so the
  health check counted 5 tables and reported a migrated database as not migrated; it now counts the
  current schema only.
- **Connections.** The app reads only `DATABASE_URL`, the pooled string, because each serverless
  instance opens its own connections ([apps/web/README.md](../apps/web/README.md), "Deploying",
  step 1). Migrations use the direct string, `DATABASE_URL_UNPOOLED`, which the Neon integration
  adds to the project (runbook 8.2).
- **Schema.** Two sources, both applied by
  [apps/web/scripts/migrate.mjs](../apps/web/scripts/migrate.mjs): better-auth's tables, from the
  options in [auth.ts](../apps/web/lib/server/auth.ts) (`getMigrations`), then the application's
  tables `org`, `org_member`, `progress`, `replay` and `event`, from `APP_SCHEMA` in
  [db.ts](../apps/web/lib/server/db.ts). Every statement is `create … if not exists`: the script
  can run again, only adds, keeps no history table and has no way down. Columns and owners:
  [database.md](database.md).
- **Pending change.** `cb9853d` turns on better-auth's rate limit with database storage, which needs
  the table `rateLimit`. Production must be migrated before that commit is deployed
  ([ADR-022](adr/ADR-022-accounts-with-a-password.md), runbook 8.2).
- **Versions.** Local and test databases run `postgres:17-alpine`. The Postgres version Neon runs is
  not in the repository.
- **Backups.** No backup or restore procedure is in the repository.

## 5. Environment variables

Names and purpose only. Values live in the Vercel project and in each developer's
`apps/web/.env.local`, never in the repository. "Production" says what production needs.

| Variable | Read by | Purpose | Production |
|---|---|---|---|
| `DATABASE_URL` | [env.ts](../apps/web/lib/server/env.ts) | Postgres connection. With `BETTER_AUTH_SECRET` it turns on accounts, saved progress and short links; alone it turns on stored analytics | **Required**: the pooled Neon string |
| `BETTER_AUTH_SECRET` | env.ts, [auth.ts](../apps/web/lib/server/auth.ts) | Signs sessions | **Required** |
| `BETTER_AUTH_URL` | env.ts | Public address of the app, used for sign-in redirects and page metadata. Unset, the address comes from Vercel | **Required** with the custom domain: `https://ductila.deviego.xyz` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | env.ts | "Continue with GitHub", when both are set | Optional; set (health reports `"github":true`) |
| `RESEND_API_KEY`, `EMAIL_FROM` | env.ts | An email provider. At `d809a8c` nothing sends email; `/api/health` reports it as `email`. On `main` they enable the sign-in link by email | Not set |
| `PRIVACY_CONTACT` | env.ts | Address shown on the privacy page | Optional |
| `ALLOW_INDEXING` | [next.config.mjs](../apps/web/next.config.mjs), [site.ts](../apps/web/lib/site.ts) | The launch switch: exactly `1` lets search engines in | **Must stay unset** until the owner decides (runbook 8.6) |
| `DUCTILA_EMBED_LICENCES` | [embed.ts](../apps/web/lib/server/embed.ts) | JSON list of embed licences, `[{"key","domains"}]`; malformed entries are dropped | Optional |
| `DUCTILA_AUTH_RATE_LIMIT` | env.ts | `off` turns off the count of sign-in attempts (from `cb9853d`) | **Must not be set**: only the tests use it |
| `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL` | env.ts | The public address when `BETTER_AUTH_URL` is unset | Set by Vercel |
| `DATABASE_URL_UNPOOLED` | not read by the app | Direct connection for migrations | Set by the Neon integration |
| `TEST_DATABASE_URL` | [test/setup.ts](../apps/web/test/setup.ts), [playwright.config.ts](../apps/web/playwright.config.ts) | Test database, name ending in `_test` | Not used |
| `CI` | playwright.config.ts | One retry and an HTML report when set; `pnpm ci:local` clears it for its checks | Not used |

`DUCTILA_LOG_SIGN_IN_LINKS` is read only on `main`; `cb9853d` removed it with the sign-in link.

## 6. Domains and sign-in

- **Public address.** `https://ductila.deviego.xyz`. `BETTER_AUTH_URL` must hold it: without it,
  [env.ts](../apps/web/lib/server/env.ts) falls back to `VERCEL_PROJECT_PRODUCTION_URL`, then
  `VERCEL_URL`, which need not be the address registered in the GitHub OAuth App.
- **Sign-in in production (`main`).** better-auth with GitHub and a sign-in link by email
  (`magicLink` plugin). A production build offers the email link only when an email provider is
  configured; none is, so production offers GitHub only (`"email":false,"github":true`).
- **Sign-in from `cb9853d` (not deployed).** An email and a password of 8 to 128 characters, signed
  in at once after registering; GitHub stays when its keys are set; the email link is gone. Sign-in
  and sign-up allow 3 requests per 10 seconds per visitor address and path, the other auth routes
  100 per 60 seconds, counted in the table `rateLimit`
  because the app runs as many short-lived processes. An address is never checked by email, so a
  password account is never joined to a GitHub sign-in with the same address, and there is no
  password reset ([auth.ts](../apps/web/lib/server/auth.ts),
  [ADR-022](adr/ADR-022-accounts-with-a-password.md)). With accounts on, a level is played only by
  someone signed in.
- **GitHub OAuth App.** Callback `https://ductila.deviego.xyz/api/auth/callback/github`, the form
  `<BETTER_AUTH_URL>/api/auth/callback/github` from [.env.example](../apps/web/.env.example). Which
  account owns the app is not in the repository.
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
`.ci-local/`. Windows is not covered.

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
  push --> preview["Vercel builds a preview<br/>status Vercel"]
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
  pr --> schema{"Schema changed?"}
  schema -->|"yes"| migrate["Runbook 8.2:<br/>migrate production first"]
  migrate --> merge
  schema -->|"no"| merge{"Owner merges<br/>into main"}
  merge --> prod["Vercel production build<br/>root apps/web, next build"]
  prod --> live["ductila.deviego.xyz<br/>/api/health"]
```

## 8. Runbooks

Before any of these:

- **Ask the owner** before any production change: a merge to `main` (it deploys), a migration, a
  variable in the Vercel project, a rollback, a domain or an OAuth App change. He merges pull
  requests himself.
- **Never print an env file** (`apps/web/.env.local`, `apps/web/.env.neon.local`) or a variable's
  value, and never paste one into a chat, an issue or a commit.
- The Vercel CLI (`vercel`) is not a dependency of the repository. It is linked to the project from
  the repository root (`.vercel/`, ignored by git).
- Steps marked **Gap** have no script in the repository.

### 8.1 Deploy a new version

1. Check that the pull request's head commit has `ci/local` success (runbook 8.5):
   ```bash
   gh pr checks <number>              # lists ci/local and Vercel's preview status
   ```
2. If the branch changes the schema (`APP_SCHEMA` in `db.ts` or the better-auth options in
   `auth.ts`), run runbook 8.2 first. `h12/home-auth` needs it for `rateLimit`.
3. The owner merges the pull request, in GitHub or with `gh pr merge <number> --merge`. Merges are
   merge commits ("Merge pull request #N from …").
4. Vercel builds `main`. Watch its status on the merge commit:
   ```bash
   git fetch && gh api repos/{owner}/{repo}/commits/$(git rev-parse origin/main)/statuses \
     --jq '.[] | [.context, .state, .created_at] | @tsv'
   # Vercel  success  …     about a minute after "pending"
   ```
5. Check the site (runbook 8.8):
   ```bash
   curl -s https://ductila.deviego.xyz/api/health
   # {"ok":true,"accounts":true,"database":"ready","email":false,"github":true}
   ```

### 8.2 Run a production migration

1. Get the owner's approval. Say which commit's schema goes to production and why.
2. Check out the commit that will be deployed: its `auth.ts` and `db.ts` define the tables.
   Migrations only add, so the version running now keeps working on the new schema.
3. Pull production's variables into a file Next does not read, from the repository root:
   ```bash
   vercel env pull apps/web/.env.neon.local --environment=production
   ```
   Not `.env.production.local`: `next build` reads that name, so a later local build would talk to
   production.
4. Run [migrate.mjs](../apps/web/scripts/migrate.mjs) on the direct connection, without printing
   any value:
   ```bash
   cd apps/web
   node --env-file=.env.neon.local --input-type=module -e '
     process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
     process.env.BETTER_AUTH_SECRET ||= "placeholder";
     await import("./scripts/migrate.mjs");'
   # auth: <n> table(s) to create, <m> to alter      (for h12: the rateLimit table)
   # application tables ready
   ```
   Variables marked sensitive in Vercel come back as `[SENSITIVE]`. The migration only checks that
   `BETTER_AUTH_SECRET` is set and never signs anything, so a placeholder serves. If
   `DATABASE_URL_UNPOOLED` comes back that way, take the direct connection string from Neon's
   console instead. Node 24 runs the TypeScript files the script imports.
5. Run step 4 again: it must print `auth: 0 table(s) to create, 0 to alter`.
6. Delete `apps/web/.env.neon.local`: it holds production's credentials.
7. Check `/api/health` (runbook 8.8). From `793b72f` it answers `ready` only when `user`,
   `rateLimit`, `org`, `progress`, `replay` and `event` all exist.

**Gap:** no migration history, no way down, and no backup taken before migrating.

### 8.3 Roll back

1. **The app only.** In the Vercel dashboard, open the project's deployments, pick the previous
   production deployment and choose Instant Rollback. With the CLI:
   ```bash
   vercel ls                                  # recent deployments of the project
   vercel rollback <deployment-url>
   ```
   On the Hobby plan Vercel rolls back only to the previous production deployment, and after a
   rollback it stops moving the production domains to new deployments until the rollback is undone
   or a deployment is promoted (Vercel's documentation; not in the repository).
2. **Further back, or for good.** Revert the merge on a branch, check it (runbook 8.5) and merge it:
   ```bash
   git switch -c revert/<topic> origin/main
   git revert -m 1 <merge-sha>
   git push -u origin revert/<topic> && pnpm ci:local
   ```
3. **The database stays.** Migrations only add tables and columns, so an older build runs on a
   newer schema; rows written by the newer version stay. **Gap:** there is no down migration.
4. **Engine versions.** A replay stored by a newer build names an engine version the older build's
   archive does not hold. The older build shows it as `engineChanged` (not guaranteed identical,
   [packages/replay/src/envelope.ts](../packages/replay/src/envelope.ts)) until the newer version
   is back.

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

1. **Gap:** no script. Set the variable for Production only, with the value `1` (any other value
   keeps search engines out):
   ```bash
   vercel env add ALLOW_INDEXING production
   ```
2. Deploy again: the headers are fixed at build time (section 3). Use Redeploy on the current
   production deployment in the Vercel dashboard, or merge the next change.
3. Check:
   ```bash
   curl -sI https://ductila.deviego.xyz/es | grep -i x-robots-tag     # prints nothing
   curl -s https://ductila.deviego.xyz/robots.txt                     # Allow: /, Disallow: /api/, …
   ```
   `/embed/...`, sign-in pages and replays stay out ([apps/web/app/robots.ts](../apps/web/app/robots.ts)).
4. To undo: remove the variable (`vercel env rm ALLOW_INDEXING production`) and deploy again.

### 8.7 Add GitHub sign-in

Production has it ("github":true on 2026-12-04). These steps recreate it or add it to another
address.

1. **Gap:** no script. In GitHub, Settings, Developer settings, OAuth Apps, create an app with
   homepage `https://ductila.deviego.xyz` and callback
   `https://ductila.deviego.xyz/api/auth/callback/github`.
2. Add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` to Production, the secret marked sensitive,
   and check that `BETTER_AUTH_URL` is the same address:
   ```bash
   vercel env add GITHUB_CLIENT_ID production
   vercel env add GITHUB_CLIENT_SECRET production
   ```
3. Deploy again (runbook 8.6, step 2) and check that `/api/health` reports `"github":true`.

An OAuth App has one callback, so GitHub sign-in works only on the address in `BETTER_AUTH_URL`,
not on the `vercel.app` address or on previews.

### 8.8 Check health

```bash
curl -s -w ' %{http_code}\n' https://ductila.deviego.xyz/api/health
```

| Answer | Meaning | Next step |
|---|---|---|
| `{"ok":true,"accounts":false}` 200 | `DATABASE_URL` or `BETTER_AUTH_SECRET` is missing: the app runs, accounts are off | Check the Vercel variables |
| `{"ok":true,"accounts":true,"database":"ready",…}` 200 | The five tables exist; `email` and `github` say which sign-in is configured | None |
| `{"ok":false,…,"database":"not migrated"}` 503 | A table is missing | Runbook 8.2 |
| `{"ok":false,…,"database":"unreachable"}` 503 | The database did not answer | Neon's status and the connection string |

[apps/web/app/api/health/route.ts](../apps/web/app/api/health/route.ts) reveals no secret. **Gap:**
nothing calls it on a schedule; there is no uptime check or alert in the repository, and server
logs are only in the Vercel dashboard.

## 9. Known gaps and risks

Each item is checked against the repository.

**Deployment**

- **A merge deploys at once, and nothing checks it first.** `main` has no branch protection, and
  `pnpm ci:local` runs only when someone runs it ([ADR-021](adr/ADR-021-checks-run-locally.md)). A
  pull request without `ci/local` can be merged.
- **No staging.** Previews exist (section 2.4); which database they use is not in the repository.
- **The Hobby plan.** Vercel's Hobby plan is for non-commercial use (Vercel's terms, not the
  repository). Billing ([ADR-013](adr/ADR-013-cobro-merchant-of-record.md), proposed) needs a plan
  change first.
- **Rollback is limited** to the previous production deployment on Hobby (runbook 8.3).

**Database**

- **Migrations are manual** and run from the owner's machine, with no history table, no down
  migration and no backup first (runbook 8.2).
- **No backup or restore procedure** is in the repository; what Neon's free plan keeps is not
  recorded here.

**Checks**

- **x86-64 and Windows.** [ADR-010](adr/ADR-010-pruebas-doradas.md) asks for golden runs on x86-64
  and arm64. `pnpm ci:local` covers macOS arm64 and Linux arm64; x86-64 only with `--amd64`;
  Windows not at all.
- **A workflow still triggers on push.**
  [.github/workflows/e4-determinism.yml](../.github/workflows/e4-determinism.yml) runs when
  `experiments/e4-engine/**` changes; its jobs would be refused like the others.

**Sign-in and email**

- **No email provider.** No password reset and no address check (ADR-022). On `main`, sign-in by
  email link is off in production for the same reason.
- **Rate limits are per route.** From `cb9853d`, sign-in and sign-up allow 3 requests per 10
  seconds per address and path (better-auth's own rule) and the other auth routes 100 per 60
  seconds; stored replays are capped at 60 per user per hour and analytics events at 300 per
  browser id per hour ([replays/route.ts](../apps/web/app/api/replays/route.ts),
  [events/route.ts](../apps/web/app/api/events/route.ts)). Nothing limits requests in front of the
  app; Vercel's own protections are not configured in the repository.

**Documentation drift found while writing this**

- [apps/web/README.md](../apps/web/README.md) and [apps/web/.env.example](../apps/web/.env.example)
  described sign-in by email link and Actions jobs; both were rewritten in this branch.
- Section 3 of [05-mvp.md](05-mvp.md) lists Drizzle ORM, Sentry, PostHog and object storage for
  replays as defaults. The code uses `pg` with better-auth's migrations, first-party analytics
  ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)), no error-reporting service, and stores
  replays as `jsonb` in Postgres.
