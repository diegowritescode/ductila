# Database

This page describes Ductila's PostgreSQL database: every table, the code that writes and reads each
one, the rules the schema enforces, and how the schema is created and changed. It describes the
schema as [`apps/web/scripts/migrate.mjs`](../apps/web/scripts/migrate.mjs) leaves it at this
commit: **12 tables**. better-auth creates five from its configuration (`user`, `session`,
`account`, `verification`, `rateLimit`); the application creates seven from `APP_SCHEMA` in
[`lib/server/db.ts`](../apps/web/lib/server/db.ts) (`org`, `org_member`, `progress`, `replay`,
`event`, `study_session`, `study_admin`). The script runs no SQL files and keeps no migration history table.

> Checked against commit `793b72f` (2026-12-04); what this page says about production was checked
> again against commit `0245b0b` on branch `h16/self-host`. Written from the code: when this page
> and the code disagree, the code is right. Password sign-in and the board of levels (commit
> `cb9853d`, [ADR-022](adr/ADR-022-accounts-with-a-password.md)) were merged to `main` in pull
> request #41; the `rateLimit` table is new in that commit. Production moved from Neon to a Postgres
> container on the owner's server on 2026-12-05 ([infrastructure.md](infrastructure.md), section 4).

Column types, defaults and indexes below are as Postgres reports them for a database migrated by
this commit (the API test database, which [`test/setup.ts`](../apps/web/test/setup.ts) migrates
with the same two steps as the script). The routes that use the tables are in [api.md](api.md).

## Contents

1. [Overview](#1-overview)
2. [Entity-relationship diagram](#2-entity-relationship-diagram)
3. [Tables](#3-tables)
4. [Data that must never be stored](#4-data-that-must-never-be-stored)
5. [How to run migrations](#5-how-to-run-migrations)
6. [Differences and open questions found while writing this](#6-differences-and-open-questions-found-while-writing-this)

## 1. Overview

### Engine and access

- PostgreSQL 17. Production runs `postgres:17-alpine`, pinned by digest, in a container next to
  the app on the owner's server ([`deploy/compose.yml`](../deploy/compose.yml)); the privacy page
  says the site and its database run on a server Ductila rents from Hostinger, in the United States
  ([`lib/pages.ts`](../apps/web/lib/pages.ts)). Until 2026-12-05 production used Neon, which ran
  Postgres 18 (the copy reported it). Development and tests use a local
  `postgres:17-alpine` container ([`apps/web/README.md`](../apps/web/README.md); `pnpm ci:local`
  starts its own, [`tools/ci/local.mjs`](../tools/ci/local.mjs)).
- The server talks to it with node-postgres (`pg` 8.23.1): one `Pool` per server process, at most
  5 connections, kept on `globalThis` across hot reloads (`pool()` in
  [`db.ts`](../apps/web/lib/server/db.ts)). better-auth uses the same pool
  ([`auth.ts`](../apps/web/lib/server/auth.ts)). There is no ORM: routes send parameterized SQL
  (`$1`, `$2`).
- `DATABASE_URL` is one connection string, used by the app and the migration alike. On the server
  Compose builds it from `POSTGRES_PASSWORD` (`postgres://ductila:…@postgres:5432/ductila`), and
  the database answers only on the compose project's internal network. There is no connection
  pooler in front of it: the app is one long-running process.
- Only one write uses an explicit transaction: creating a user's personal organization in `whoAmI`
  ([`session.ts`](../apps/web/lib/server/session.ts)), under
  `pg_advisory_xact_lock(hashtext('personal-org:' || userId))`. Every other write is one statement;
  `progress` uses `insert ... on conflict do update`.
- There is no row-level security. Each route filters by `org_id` and `user_id` itself
  ([ADR-011](adr/ADR-011-multi-tenant.md)).

### How the schema is created

[`scripts/migrate.mjs`](../apps/web/scripts/migrate.mjs) does two things, in this order:

1. **better-auth's tables.** `getMigrations(auth.options)` compares the tables better-auth needs
   for this configuration with the database, then `runMigrations()` creates the missing tables and
   adds missing columns. The script prints `auth: N table(s) to create, M to alter`.
2. **The application's tables.** It runs `APP_SCHEMA`: `create table if not exists` and
   `create index if not exists` for each table. It prints `application tables ready`.

Running it again is safe. Nothing in it drops a table or a column.

Two consequences:

- **better-auth's tables follow the configuration.** `rateLimit` exists because `rateLimit.storage`
  is `"database"` in [`auth.ts`](../apps/web/lib/server/auth.ts); better-auth adds it whenever that
  is the storage, even when the limit itself is off (`DUCTILA_AUTH_RATE_LIMIT=off`). Adding a
  better-auth plugin can add tables or columns, and the next run creates them.
- **`APP_SCHEMA` cannot change a table that exists.** A new table or index appears on the next run.
  A new column, a type change or a new constraint on an existing table does not, because
  `create table if not exists` skips the whole statement. Such a change needs its own
  `alter table ... add column if not exists ...` line in `APP_SCHEMA`.

The script refuses to run unless both `DATABASE_URL` and `BETTER_AUTH_SECRET` are set
(`backendEnabled`). It is run by hand locally and in production
([section 5](#5-how-to-run-migrations)), by [`test/setup.ts`](../apps/web/test/setup.ts) before the API tests, and by the end-to-end web
server before `next start` ([`playwright.config.ts`](../apps/web/playwright.config.ts)).

### Naming conventions

- **Application tables** are singular and snake_case (`org_member`), with snake_case columns and
  `created_at` / `updated_at`.
- **better-auth's tables** use camelCase columns (`userId`, `expiresAt`). In SQL they need double
  quotes, and so do the table names `"user"` (a reserved word) and `"rateLimit"` (a capital letter):
  `truncate ... "rateLimit", "user"` in [`test/setup.ts`](../apps/web/test/setup.ts).
- **Primary keys** are `text`, except `event.id` (`bigserial`). better-auth generates its own ids.
  The application makes `org.id` as `org_` plus 16 characters, and `replay.id` as 10 characters,
  both from `shortId` ([`session.ts`](../apps/web/lib/server/session.ts)): a 56-character alphabet
  without `0`, `1`, `I`, `O`, `l` and `o`.
- **`user_id` columns** in application tables hold a `"user".id` but have no foreign key
  (`org_member`, `progress`, `replay`). `org_id` columns do: they reference `org(id)` with
  `on delete cascade`.
- There are no enum types and no CHECK constraints. Allowed values are enforced in code.

### Time

- Every timestamp is `timestamptz`. Application defaults are `now()`; better-auth's `createdAt`
  defaults to `CURRENT_TIMESTAMP` and better-auth writes its own values otherwise.
- `rateLimit.lastRequest` is a `bigint`: Unix time in milliseconds.
- Windows are relative to the database clock: `now() - interval '1 hour'` for the hourly limits of
  `/api/replays` and `/api/events`, and `now() - make_interval(days => 365)` for event retention.

### Retention

| Table | What deletes rows |
|---|---|
| `event` | `purgeOldEvents` ([`lib/server/events.ts`](../apps/web/lib/server/events.ts)) deletes events older than 365 days (`RETENTION_DAYS` in [`lib/telemetry.ts`](../apps/web/lib/telemetry.ts)). It runs after about 2 in 100 stored events, not on a schedule. `DELETE /api/events` deletes one browser's events |
| `study_admin` | `revoke` deletes one; deleting the account deletes its row |
| `study_session` | `POST /api/study` deletes sessions older than 12 months (`STUDY_RETENTION_MONTHS` in [`lib/study.ts`](../apps/web/lib/study.ts)) on about 1 in 20 new sessions. `node scripts/study.mjs delete <CODE>` deletes one person's session on request ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)) |
| `rateLimit` | better-auth deletes rows older than its longest window (60 s here) when a key's window restarts |
| `session` | Sign-out deletes the row. An expired session is deleted when it is presented again |
| `verification` | better-auth; the application runs no cleanup |
| `user`, `account`, `org`, `org_member`, `progress`, `replay` | `DELETE /api/account` ([api.md](api.md), section 3.7), from the account's page: in one transaction, the personal organization (its progress and replays by cascade), the account's rows in any other organization, its memberships and the `user` row (its sessions, sign-in methods and study permission by cascade). There is no route to delete one replay, and better-auth's own `deleteUser` stays off |

Backups: [`deploy/backup.sh`](../deploy/backup.sh) writes a compressed `pg_dump` before every
deploy's migration and, once its cron line is added, every night. Files are kept 14 days in
`~/backups/ductila`, on the same server, with no copy elsewhere yet
([infrastructure.md](infrastructure.md), section 4; [deploy/README.md](../deploy/README.md#backups)).
Restoring one replaces the whole database; it is the only way back to earlier data.

## 2. Entity-relationship diagram

Key columns only. A solid line is a foreign key; a dashed line is a link that code follows without
one.

```mermaid
erDiagram
    user ||--o{ session : "signs in with"
    user ||--o{ account : "credential or github"
    org ||--o{ org_member : has
    org ||--o{ progress : owns
    org ||--o{ replay : owns
    user ||..o{ org_member : "user_id, no FK"
    user ||..o{ progress : "user_id, no FK"
    user ||..o{ replay : "user_id, no FK"
    user ||--o| study_admin : "may read the study"

    user {
        text id PK
        text email UK
        boolean emailVerified
    }
    session {
        text id PK
        text token UK
        text userId FK
        timestamptz expiresAt
    }
    account {
        text id PK
        text userId FK
        text providerId
        text password
    }
    verification {
        text id PK
        text identifier
        timestamptz expiresAt
    }
    rateLimit {
        text id PK
        text key UK
        integer count
        bigint lastRequest
    }
    org {
        text id PK
        boolean personal
    }
    org_member {
        text org_id PK, FK
        text user_id PK
        text role
    }
    progress {
        text org_id PK, FK
        text user_id PK
        text scenario_id PK
        boolean ever_passed
        jsonb design
        smallint stars
    }
    replay {
        text id PK
        text org_id FK
        text user_id
        jsonb envelope
    }
    event {
        bigint id PK
        text name
        text anon_id
        jsonb props
    }
    study_admin {
        text user_id PK
    }
    study_session {
        text token PK
        text code UK
        text version
        text experience
        jsonb lesson
        jsonb quiz
        jsonb transfer
    }
```

`verification`, `rateLimit`, `event` and `study_session` stand alone: no foreign key points to or from them.

## 3. Tables

### 3.1 Accounts (better-auth)

better-auth 1.7.29 owns these tables: it creates them, writes them and reads them. Application code
never writes them and reads them only through `auth.api.getSession` (and the tests query them
directly). Configuration: [`lib/server/auth.ts`](../apps/web/lib/server/auth.ts),
[ADR-022](adr/ADR-022-accounts-with-a-password.md).

#### `user`

One row per person with an account, made by signing up with a password or by a first GitHub
sign-in.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key, generated by better-auth. Application tables store it as `user_id`. |
| `name` | text | no | The name typed at sign-up, or the part of the address before `@` ([`AuthForm.tsx`](../apps/web/components/AuthForm.tsx)); the GitHub name for a GitHub account. |
| `email` | text | no | Unique. Not verified for password accounts: nothing sends email at this commit. |
| `emailVerified` | boolean | no | No default; better-auth writes it. False for every password account. |
| `image` | text | yes | Avatar address, from GitHub. |
| `createdAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |
| `updatedAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |

- `user_pkey`, `user_email_key` (unique `email`).

**Written by:** better-auth on `POST /api/auth/sign-up/email` and on the GitHub callback.
**Read by:** better-auth on sign-in and on every session read; `whoAmI` and `sessionEmail` in
[`session.ts`](../apps/web/lib/server/session.ts) use `session.user.id` and `session.user.email`.

#### `session`

One row per signed-in browser. The session cookie carries `token` with a signature
([api.md, section 2](api.md#the-session-cookie)).

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key. |
| `expiresAt` | timestamptz | no | 7 days after sign-in; moved 7 days ahead when the session is read more than a day after its last move (better-auth defaults). |
| `token` | text | no | Unique. The value the cookie carries. |
| `createdAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |
| `updatedAt` | timestamptz | no | No default; better-auth writes it. |
| `ipAddress` | text | yes | The client address from `x-forwarded-for`, written by better-auth at sign-in. |
| `userAgent` | text | yes | The browser's `User-Agent`, written by better-auth at sign-in. |
| `userId` | text | no | FK → `user.id`, `on delete cascade`. |

- `session_pkey`, `session_token_key` (unique), `session_userId_idx`.

**Written by:** better-auth on sign-up (`autoSignIn: true`), sign-in and the GitHub callback
(insert); on `GET /api/auth/get-session` (moving `expiresAt`); on sign-out and when an expired
session is presented (delete).
**Read by:** `auth.api.getSession` in `whoAmI` and `sessionEmail`
([`session.ts`](../apps/web/lib/server/session.ts)), and `GET /api/auth/get-session`.

#### `account`

How a user signs in: one row per way in. A password account has `providerId = 'credential'`; a
GitHub account has `providerId = 'github'`.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key. |
| `accountId` | text | no | The user's own id for `credential`; GitHub's user id for `github`. |
| `providerId` | text | no | `credential` or `github`. |
| `userId` | text | no | FK → `user.id`, `on delete cascade`. |
| `accessToken` | text | yes | GitHub's OAuth access token, stored as received (better-auth's `encryptOAuthTokens` is not set). Null for `credential`. |
| `refreshToken` | text | yes | Same, when GitHub gives one. |
| `idToken` | text | yes | Not used by GitHub. |
| `accessTokenExpiresAt` | timestamptz | yes | From GitHub. |
| `refreshTokenExpiresAt` | timestamptz | yes | From GitHub. |
| `scope` | text | yes | The scopes granted: `read:user`, `user:email`. |
| `password` | text | yes | The scrypt hash of the password, for `credential`. Never the password: "never stores the password itself" in [`auth.test.ts`](../apps/web/test/auth.test.ts). |
| `createdAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |
| `updatedAt` | timestamptz | no | No default; better-auth writes it. |

- `account_pkey`, `account_userId_idx`.
- A password account and a GitHub sign-in with the same address are never joined, because the
  address is unverified (comment in [`auth.ts`](../apps/web/lib/server/auth.ts)).

**Written by:** better-auth on sign-up (with the hash) and on the GitHub callback (with the tokens).
**Read by:** better-auth on `POST /api/auth/sign-in/email` (the hash) and on GitHub sign-in.

#### `verification`

Short-lived values that better-auth checks once. With a database configured, better-auth keeps the
OAuth `state` of a GitHub sign-in in progress here. Until commit `cb9853d` the magic-link plugin
also kept sign-in tokens here; that plugin is gone.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key. |
| `identifier` | text | no | What the value is for. Indexed. |
| `value` | text | no | The value to check. |
| `expiresAt` | timestamptz | no | After this the value is refused. |
| `createdAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |
| `updatedAt` | timestamptz | no | Default `CURRENT_TIMESTAMP`. |

- `verification_pkey`, `verification_identifier_idx`.

**Written by** and **read by:** better-auth during `POST /api/auth/sign-in/social` and
`GET /api/auth/callback/github`.

#### `rateLimit`

Counts requests to `/api/auth/*` per client address and path. The count is kept in the database,
not in memory, so it is shared by every process and survives a restart or a deploy (the comment in
[`auth.ts`](../apps/web/lib/server/auth.ts) speaks of many short-lived processes, as on Vercel; on
the server the app is one process). New in commit `cb9853d`. The limits are in
[api.md](api.md#rate-limits).

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key. |
| `key` | text | no | Unique. `<client IP>\|<path>`, for example `203.0.113.9\|/sign-in/email`. |
| `count` | integer | no | Requests in the current window. |
| `lastRequest` | bigint | no | Unix milliseconds of the last counted request. better-auth sets it; no database default. |

- `rateLimit_pkey`, `rateLimit_key_key` (unique `key`).

**Written by** and **read by:** better-auth's rate limiter on every `/api/auth/*` request while
the limit is on (`authRateLimit` in [`env.ts`](../apps/web/lib/server/env.ts)). It increments with a
conditional update, so parallel requests cannot all pass on one stale read.

### 3.2 Organizations

Every saved row belongs to an organization, so that team and school plans can be added without
moving data ([ADR-011](adr/ADR-011-multi-tenant.md)). At this commit each user has exactly one
organization, personal, and no screen shows organizations.

#### `org`

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key: `org_` plus 16 characters from `shortId`. |
| `name` | text | no | The user's email address when the organization was created. It does not follow a later change. |
| `personal` | boolean | no | Default false. `whoAmI` creates every organization with true. |
| `created_at` | timestamptz | no | Default `now()`. |

- `org_pkey`.

**Written by:** `whoAmI` in [`session.ts`](../apps/web/lib/server/session.ts), on a user's first
signed-in API call, inside the advisory-lock transaction.
**Read by:** `whoAmI` (`join org ... where o.personal`).

#### `org_member`

| Column | Type | Null | Meaning |
|---|---|---|---|
| `org_id` | text | no | FK → `org.id`, `on delete cascade`. |
| `user_id` | text | no | A `"user".id`. No foreign key. |
| `role` | text | no | Default `'owner'`. Only `owner` is written. |

- `org_member_pkey` on `(org_id, user_id)`; `org_member_user` on `user_id`, for the lookup by user.

**Written by:** `whoAmI`, in the same transaction as `org`. "creates exactly one personal
organization per user, even when the first requests arrive together" checks there is one row per
user ([`progress.test.ts`](../apps/web/test/progress.test.ts)).
**Read by:** `whoAmI`.

### 3.3 Saved work

#### `progress`

A signed-in user's result and last design for each scenario. The verdict is the server's: the
route runs the design again before it writes ([ADR-008](adr/ADR-008-replay-y-versionado.md),
[api.md, section 3.4](api.md#34-progress)).

| Column | Type | Null | Meaning |
|---|---|---|---|
| `org_id` | text | no | FK → `org.id`, `on delete cascade`. |
| `user_id` | text | no | A `"user".id`. No foreign key. |
| `scenario_id` | text | no | A scenario id from the library (`saturation`). |
| `scenario_version` | integer | no | The scenario's version when the design was judged. |
| `engine_version` | text | no | `ENGINE_VERSION` of the server that judged it (`0.10.0` at this commit). |
| `passed` | boolean | no | Whether the last saved design met the objective. |
| `ever_passed` | boolean | no | True once any saved design passed; never goes back to false (`progress.ever_passed or excluded.passed`). |
| `fingerprint` | text | yes | 16 hex characters of the last run; null when nothing was simulated (a design that is not a valid model). |
| `design` | jsonb | no | The last design, exactly as the browser sent it (up to 256 KiB of request text). |
| `updated_at` | timestamptz | no | Default `now()`; set to `now()` on every save. |
| `stars` | smallint | yes | The best stars a solved level got, 1 to 3 (`check (stars between 1 and 3)`), by the hints the player saw ([ADR-024](adr/ADR-024-level-flow-and-stars.md)). Kept with `greatest(progress.stars, excluded.stars)`; set only from a save whose design the server found passes. Null until then, and in rows saved before the column existed. Added by an `alter table ... add column if not exists` line in `APP_SCHEMA`. |

- `progress_pkey` on `(org_id, user_id, scenario_id)`: one row per user and scenario.

**Written by:** `PUT /api/progress` ([`progress/route.ts`](../apps/web/app/api/progress/route.ts)),
`insert ... on conflict (org_id, user_id, scenario_id) do update`.
**Read by:** `GET /api/progress`, which returns every column except `engine_version` and
`fingerprint`. No code reads those two at this commit.

#### `replay`

A run stored for a short link, `/{locale}/r/{id}`. Only envelopes the server could verify are
stored ([ADR-008](adr/ADR-008-replay-y-versionado.md), [api.md, section 3.5](api.md#35-replays)).
Anyone with the id can open it.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | text | no | Primary key: 10 characters from `shortId`. |
| `org_id` | text | no | FK → `org.id`, `on delete cascade`. The organization of the user who stored it. |
| `user_id` | text | no | A `"user".id`. No foreign key. |
| `scenario_id` | text | no | Copied from the envelope, for queries. |
| `envelope` | jsonb | no | The envelope as parsed by the Zod schema in [`packages/replay/src/envelope.ts`](../packages/replay/src/envelope.ts): `format`, `engineVersion`, `scenarioId`, `scenarioVersion`, `model`, `fingerprint`, `pass`, and `faults` for a sandbox. |
| `created_at` | timestamptz | no | Default `now()`. |

- `replay_pkey`. No other index: the hourly count in `POST /api/replays`
  (`where user_id = $1 and created_at > now() - interval '1 hour'`) reads the whole table.

**Written by:** `POST /api/replays` ([`replays/route.ts`](../apps/web/app/api/replays/route.ts)).
**Read by:** `storedReplay` ([`lib/server/stored.ts`](../apps/web/lib/server/stored.ts)), which parses
`envelope` again with the Zod schema, for `/{locale}/r/{id}`, its preview image and
`/embed/{locale}/r/{id}`.

### 3.4 Usage measurement

#### `event`

Analytics events, stored only for visitors who said yes, and anonymous on purpose: no
organization, no user, no address ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md), comment in
[`db.ts`](../apps/web/lib/server/db.ts)). The schema of what may be stored is
[`lib/telemetry.ts`](../apps/web/lib/telemetry.ts). The table exists whenever `DATABASE_URL` is set,
even with accounts off.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | bigint | no | Primary key, `bigserial`. |
| `name` | text | no | `comparisonRun`, `scenarioCompleted` or `replayShared`. |
| `version` | integer | no | `TELEMETRY_VERSION`, 1. |
| `anon_id` | text | no | A random UUID created in the browser at consent ([`lib/consent.ts`](../apps/web/lib/consent.ts)); removed from the browser when consent is withdrawn. |
| `locale` | text | no | `es` or `en`. |
| `props` | jsonb | no | Only the fields the event's schema keeps: `scenarioId`, plus `verdict` or `stored`. |
| `created_at` | timestamptz | no | Default `now()`. |

- `event_pkey`; `event_name_time` on `(name, created_at)`, for the weekly count of the north metric;
  `event_anon` on `(anon_id, created_at)`, for the hourly limit per browser and for deleting one
  browser's events.

**Written by:** `POST /api/events` ([`events/route.ts`](../apps/web/app/api/events/route.ts)).
Deleted by `DELETE /api/events` and `purgeOldEvents`.
**Read by:** no application code. The north metric, comparisons run per week, is a query run by
hand ([`apps/web/README.md`](../apps/web/README.md), "Usage measurement").

### 3.5 Studies

#### `study_session`

One person's session of the E-12 study ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)):
stored only after they say they are 18 or older and agree to take part, and anonymous on purpose. No
organization, user, address or browser. Like `event`, it exists whenever `DATABASE_URL` is set.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `token` | text | no | Primary key. 18 random bytes in base64url, kept in the person's browser; authorizes the session's updates. |
| `code` | text | no | Unique. Six characters without 0, 1, I or O, shown at the end; how the person asks for deletion. |
| `study` | text | no | `e12`. |
| `version` | text | no | `2d` or `city` (`check`), assigned by the server. |
| `experience` | text | no | `none`, `learning`, `junior` or `senior`, as the person answered. |
| `used_before` | boolean | yes | Whether the person had used Ductila before, as they answered ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md) amendment, 2026-12-07). `true` leaves the session out of the criteria and of the balance. Null only in a row older than the question; added by `alter table ... add column if not exists`. |
| `locale` | text | no | `es` or `en`. |
| `lesson` | jsonb | yes | `{rendered, answers: [{step, choice, correct, ms}], correct, total, seconds}`; `correct` worked out by the server. |
| `quiz` | jsonb | yes | `{answers, score, seconds}`; `score` (0 to 3) counted by the server. |
| `transfer` | jsonb | yes | `{solved, runs, hints, seconds, stars}`; `solved` is the server's run of `design`. |
| `design` | jsonb | yes | The last design run in the level, as sent. |
| `preference` | text | yes | `2d`, `city` or `same`. Set last. |
| `created_at`, `updated_at` | timestamptz | no | Default `now()`; `updated_at` on every part. |
| `finished_at` | timestamptz | yes | Set with the preference; after it, the row does not change. |

- `study_session_pkey`; `study_session_code_key` (unique); `study_session_balance` on
  `(study, experience, version)`, for the count that balances the versions.

**Written by:** `POST` and `PATCH /api/study` ([`study/route.ts`](../apps/web/app/api/study/route.ts)).
**Read by:** [`scripts/study.mjs`](../apps/web/scripts/study.mjs) (`report`, `csv`), run by hand, and
the private page `/[locale]/study/e12/results` (`studyRows` in [`lib/server/study.ts`](../apps/web/lib/server/study.ts)).

#### `study_admin`

The accounts that may read the study's answers on its private page (ADR-025, amendment of
2026-12-05). Addresses are not checked by email, so the permission is bound to an account id when the
owner grants it, not to an address.

| Column | Type | Null | Meaning |
|---|---|---|---|
| `user_id` | text | no | Primary key. References `user(id)` `on delete cascade`: deleting the account deletes the permission. |
| `granted_at` | timestamptz | no | Default `now()`. |

**Written by:** [`scripts/study.mjs`](../apps/web/scripts/study.mjs) `grant <email>` and `revoke <email>`, run by hand (`pnpm study grant` from the owner's machine).
**Read by:** `canReadStudy` in [`lib/server/study.ts`](../apps/web/lib/server/study.ts), for the private page.

## 4. Data that must never be stored

- **In `event`: an IP address, a user agent, a design, an email or an account.** "stores the event
  and nothing about who sent it" sends an `x-forwarded-for` and a `User-Agent`, then checks the row
  and that the table's columns are exactly `anon_id`, `created_at`, `id`, `locale`, `name`, `props`,
  `version` ([`events.test.ts`](../apps/web/test/events.test.ts)). A new column there needs a change
  to ADR-016's promise and to the privacy page first.
- **In `study_session`: a name, an email, an account, an IP address, a user agent or free text.**
  "stores nothing else about the person" checks that the table's columns are exactly the ones above
  ([`study.test.ts`](../apps/web/test/study.test.ts)). The study asks no free-text question, so
  nobody can type their name into it.
- **A password.** Only better-auth's scrypt hash, in `account.password`.
- **A verdict the browser computed.** `progress.passed`, `progress.fingerprint` and every stored
  replay come from the server's own run ([ADR-008](adr/ADR-008-replay-y-versionado.md)).
  `progress.stars` is the one value the browser decides (it counts the hints it showed), and it is
  stored only next to a verdict of the server's that passes ([ADR-024](adr/ADR-024-level-flow-and-stars.md)).

## 5. How to run migrations

### Local

From [`apps/web/README.md`](../apps/web/README.md), "Accounts, saved progress and short links":

1. Start the local Postgres with the README's `docker run` line (container `strukt-pg`, image
   `postgres:17-alpine`, host port 54329).
2. In `apps/web`, copy `.env.example` to `.env.local` and fill `DATABASE_URL` and
   `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
3. Run `pnpm migrate` in `apps/web`. It is `node --env-file-if-exists=.env.local scripts/migrate.mjs`
   ([`package.json`](../apps/web/package.json)).

The API tests and the end-to-end tests migrate their own database; nothing to run by hand.

### Production

Every deploy migrates; nothing has to be run by hand. On the owner's server,
[`deploy/deploy.sh`](../deploy/deploy.sh) starts Postgres, backs it up with
[`deploy/backup.sh`](../deploy/backup.sh), then runs `docker compose --profile ops run --rm migrate`:
`node scripts/migrate.mjs` in the image of the commit being deployed. The app that is running keeps
serving until the new one replaces it, and the change is additive, so it keeps working on the new
schema meanwhile.

1. **Read the output** in the deploy's log, which `pnpm ship` prints:
   `auth: <n> table(s) to create, <m> to alter`, then `application tables ready`.
2. **Check `/api/health`.** It answers `ready` only if `rateLimit` and the other tables it checks
   exist ([api.md, section 3.2](api.md#32-health)).

To run the migration without a deploy, follow runbook 8.2 in [infrastructure.md](infrastructure.md).
The first deploy on the server copied the Neon database's schema `public` into the new one, once,
before the migration (the procedure is `deploy/README.md` at `b0ee3b5`; `deploy.sh` no longer has
the copy). On 2026-12-05 it used `pg_dump` 18, because Neon ran Postgres 18, and the restore into
Postgres 17 passed: 1 user, 1 account and 2 sessions, no progress, replays or events. The migration
after it had nothing to create. The procedure for Neon (the Vercel CLI and Neon's unpooled
connection string) is this page at commit `c5df53d`.

## 6. Differences and open questions found while writing this

Found on 2026-12-04 by comparing `migrate.mjs`, `APP_SCHEMA`, the routes and a migrated database
with the README, the privacy page and the ADRs.

| # | Finding | Status |
|---|---|---|
| 1 | [`apps/web/README.md`](../apps/web/README.md) says `migrate.mjs` creates `org`, `org_member`, `progress` and `replay`; it also creates `event`, and better-auth's set now includes `rateLimit` | Fixed in this branch |
| 2 | The README's deploy steps name Supabase or Neon with a pooled string and do not mention the unpooled string for migrations or `vercel env pull` | Fixed: the README points to [deploy/README.md](../deploy/README.md), and production migrates in every deploy |
| 3 | `/api/health` counted 5 of the 10 tables and not `rateLimit` | Fixed in `793b72f` (also api.md, finding 4) |
| 4 | `APP_SCHEMA` can only add tables and indexes; changing an existing application table needs a hand-written `alter ... if not exists` | Documented in section 1 |
| 5 | `user_id` in `org_member`, `progress` and `replay` has no foreign key. If a user row were deleted, better-auth's cascade would remove `session` and `account`, and the organization, its membership, progress and replays would stay, with the email in `org.name` | Open; no code deletes users today |
| 6 | `session.ipAddress`, `session.userAgent` and `rateLimit.key` store client addresses for anyone who signs in. The privacy page's "With an account" list ([`lib/pages.ts`](../apps/web/lib/pages.ts)) names the email, progress, replays and a session cookie, not these. ADR-016's "no IP" covers analytics events only | Open: decide whether the privacy page must say it |
| 7 | GitHub OAuth tokens are stored unencrypted in `account` | Open (see [security.md](security.md#known-weaknesses)) |
| 8 | No index serves the hourly count of `POST /api/replays` | Open, harmless at current volume |
| 9 | Event retention runs only while events arrive (2 in 100 inserts); with no traffic, old events stay past 365 days | Open |
| 10 | [ADR-008](adr/ADR-008-replay-y-versionado.md) lists a seed in the replay envelope; the envelope has no seed field: the seeds belong to the scenario, identified by `scenarioId` and `scenarioVersion` | Open: amend the ADR or note it |
| 11 | [ADR-011](adr/ADR-011-multi-tenant.md) says the personal organization is created at sign-up; `whoAmI` creates it on first use | Documented |
