# Ductila API

The reference for engineers who call the Ductila server or change it. It covers every route under
`/api` that the Next.js app in [`apps/web`](../apps/web/README.md) mounts, how callers sign in, the
error shapes, the limits, and the few pages that answer like endpoints.

> Checked against commit `793b72f` (2026-12-04); what this page says about hosting was checked again
> against commit `0245b0b` on branch `h16/self-host`. Written from the code: when this page and the
> code disagree, the code is right. Password sign-in and the board of levels (commit `cb9853d`,
> [ADR-022](adr/ADR-022-accounts-with-a-password.md)) were merged to `main` in pull request #41.
> Production moved from Vercel to the owner's server on 2026-12-05 ([infrastructure.md](infrastructure.md)).

This page was written from the route files
([`auth`](<../apps/web/app/api/auth/[...all]/route.ts>),
[`events`](../apps/web/app/api/events/route.ts),
[`health`](../apps/web/app/api/health/route.ts),
[`lab`](<../apps/web/app/api/lab/[id]/route.ts>),
[`progress`](../apps/web/app/api/progress/route.ts),
[`replays`](../apps/web/app/api/replays/route.ts)), the server code they call in
[`lib/server/`](../apps/web/lib/server/), and the tests in [`apps/web/test`](../apps/web/test) and
[`apps/web/e2e`](../apps/web/e2e). The database behind it is in [database.md](database.md); what it
protects is in [security.md](security.md).

Words used below:

| Word | Meaning |
|---|---|
| Scenario | A level, an incident, an interview challenge, an AI proposal or a sandbox template, by id (`saturation`). The server knows them from `LIBRARY` in `@strukt/scenarios` ([`lib/library.ts`](../apps/web/lib/library.ts), `findScenario`). |
| Design | A model document: the architecture a player submits. Untrusted JSON until the server loads it. |
| Envelope | A replay: format, engine version, scenario id and version, the design, the fingerprint and the verdict ([ADR-008](adr/ADR-008-replay-y-versionado.md)). |
| Fingerprint | 16 lowercase hex characters that identify one run of the deterministic engine. |
| Organization | The owner of every saved row. Each user has one personal organization ([ADR-011](adr/ADR-011-multi-tenant.md)). |
| Accounts on | `DATABASE_URL` and `BETTER_AUTH_SECRET` are both set (`backendEnabled` in [`env.ts`](../apps/web/lib/server/env.ts)). |

---

## 1. Overview

### Base URLs

| Environment | Base URL | Where it comes from |
|---|---|---|
| Production | `https://ductila.deviego.xyz` | `BETTER_AUTH_URL` (`publicUrl` in [`env.ts`](../apps/web/lib/server/env.ts)). On the owner's server it is always set: [`deploy/compose.yml`](../deploy/compose.yml) passes `https://${SITE_HOST}` |
| Local development | `http://localhost:3000` | the fallback in `publicUrl`; `pnpm dev` from the repo root |
| End-to-end tests | `http://localhost:4311` | `PORT` in [`playwright.config.ts`](../apps/web/playwright.config.ts) |

Routes under `/api` carry no locale: pages live under `/es/...` and `/en/...`, the API does not.
There is no version prefix and no version header. Every route runs in the Node.js runtime (none
exports `runtime`); `events`, `health`, `progress` and `replays` export
`dynamic = "force-dynamic"`, so Next never caches them.

Who calls the API:

| Caller | Code | Calls |
|---|---|---|
| Sign-in and register pages | [`AuthForm.tsx`](../apps/web/components/AuthForm.tsx) through the better-auth client ([`auth-client.ts`](../apps/web/lib/auth-client.ts)) | `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `POST /api/auth/sign-in/social` |
| Every page under `/[locale]`, with accounts on | `authClient.useSession()` in [`lib/session.tsx`](../apps/web/lib/session.tsx) | `GET /api/auth/get-session` |
| The account menu | [`SiteNav.tsx`](../apps/web/components/SiteNav.tsx) | `POST /api/auth/sign-out` |
| A level, signed in | [`lib/progress.ts`](../apps/web/lib/progress.ts), [`Play.tsx`](../apps/web/components/Play.tsx) ("Create link") | `GET` and `PUT /api/progress`, `POST /api/replays` |
| Consent banner and privacy page | [`lib/consent.ts`](../apps/web/lib/consent.ts) (`track`, `forgetMe`) | `POST` and `DELETE /api/events` |
| The Lab page | links in [`lab/page.tsx`](<../apps/web/app/[locale]/lab/page.tsx>) | `GET /api/lab/{id}` |
| Deploy checks and the e2e web server | `webServer.url` in [`playwright.config.ts`](../apps/web/playwright.config.ts) | `GET /api/health` |

### JSON conventions

- Request bodies are JSON. Each route reads its body with `readJson(req, maxBytes)`
  ([`session.ts`](../apps/web/lib/server/session.ts)), which returns `null` for a body that is not
  JSON or is longer than the limit. The limit counts characters of the body text, not bytes.
- Successful JSON answers come from the `json()` helper in the same file:
  `content-type: application/json` and `cache-control: no-store`.
- Field names are camelCase in JSON (`scenarioId`, `everPassed`) and snake_case in the database.
- Timestamps are ISO-8601 strings in UTC, as `JSON.stringify` writes a Postgres `timestamptz`
  (`updatedAt` in `GET /api/progress`).
- A replay id is 10 characters from a 56-character alphabet without `0`, `1`, `I`, `O`, `l` and `o`
  (`shortId` in [`session.ts`](../apps/web/lib/server/session.ts)). Pages accept ids that match
  `^[A-Za-z0-9]{6,20}$` ([`stored.ts`](../apps/web/lib/server/stored.ts)).

### Errors

There are three error shapes. Branch on the code, never on a message.

1. **The app's own routes** answer `{"error": "<code>"}`, plus `status` on `notVerified`:

   ```json
   {"error": "notVerified", "status": "mismatch"}
   ```

2. **better-auth** (`/api/auth/*`) answers `{"code": "<CODE>", "message": "<English sentence>"}`.
   Its rate limit answers `429` with only `{"message": "Too many requests. Please try again later."}`
   and the header `X-Retry-After` in seconds.
3. **`/api/events`** answers with an empty body: the status is the whole answer.

Error codes of the app's own routes:

| `error` | HTTP | Routes | When |
|---|---|---|---|
| `backendDisabled` | 503 | `/api/auth/*`, `/api/progress`, `/api/replays` | Accounts are off ([section 1, accounts off](#accounts-off)) |
| `forbidden` | 403 | `PUT /api/progress`, `POST /api/replays` | No `Origin` header, or its host is not the request's host (`sameOrigin`) |
| `signedOut` | 401 | `/api/progress`, `POST /api/replays` | No valid session cookie |
| `badRequest` | 400 | `PUT /api/progress`, `POST /api/replays` | The body is not JSON, is over the limit, or has the wrong shape |
| `unknownScenario` | 404 | `PUT /api/progress`, `POST /api/replays` | The scenario id is not in the library |
| `notVerified` | 422 | `POST /api/replays` | The server's run does not confirm the envelope; `status` is `mismatch`, `engineChanged`, `scenarioChanged` or `invalid` |
| `tooMany` | 429 | `POST /api/replays` | 60 stored replays by this user in the last hour |
| `emailMismatch` | 400 | `DELETE /api/account` | The body does not repeat the signed-in account's email |
| `unknownExperiment` | 404 | `GET /api/lab/{id}` | The id is not a published Lab result |

better-auth codes the app handles (Spanish and English messages in
[`AuthForm.tsx`](../apps/web/components/AuthForm.tsx), `explain`):

| `code` | HTTP | When | Test |
|---|---|---|---|
| `INVALID_EMAIL_OR_PASSWORD` | 401 | Wrong password, and also an address with no account, so the answer does not say which addresses exist | [`auth.test.ts`](../apps/web/test/auth.test.ts) |
| `PASSWORD_TOO_SHORT` | 400 | Fewer than 8 characters (`MIN_PASSWORD` in [`auth.ts`](../apps/web/lib/server/auth.ts)) | [`auth.test.ts`](../apps/web/test/auth.test.ts) |
| `PASSWORD_TOO_LONG` | 400 | More than 128 characters | none |
| `USER_ALREADY_EXISTS`, `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` | 422 | Sign-up with an address that has an account | [`auth.test.ts`](../apps/web/test/auth.test.ts) |
| `INVALID_EMAIL` | 400 | Not an email address | none |

Status codes the app's routes return: 200, 204, 400, 401, 403, 404, 422, 429 and 503. A database
error inside `progress` or `replays` is not caught and becomes Next's 500.

### Rate limits

| Where | Limit | Counted per | Code |
|---|---|---|---|
| `/api/auth/sign-in/*`, `/api/auth/sign-up/*` (and the library's change-password and change-email routes) | 3 requests per 10 seconds | client IP and path | better-auth's default rule for these paths, which the app does not override |
| Every other `/api/auth/*` route | 100 requests per 60 seconds | client IP and path | `rateLimit` in [`auth.ts`](../apps/web/lib/server/auth.ts) |
| `POST /api/replays` | 60 stored replays per hour | user | [`replays/route.ts`](../apps/web/app/api/replays/route.ts) |
| `POST /api/events` | 300 events per hour | the browser's random id (`anonId`) | `MAX_PER_HOUR` in [`events/route.ts`](../apps/web/app/api/events/route.ts) |
| `POST /api/study` | 100 new sessions per hour | everyone together | `MAX_PER_HOUR` in [`study/route.ts`](../apps/web/app/api/study/route.ts) |
| `PUT /api/progress`, `GET` routes | none | | |

The auth counts live in the `rateLimit` table, not in memory, so every process shares them and
they survive a restart or a deploy ([database.md](database.md#ratelimit)). better-auth takes the
client IP from `x-forwarded-for`, which on the server Traefik writes (finding 11). `DUCTILA_AUTH_RATE_LIMIT=off` turns the auth limit off; only the API tests
([`test/setup.ts`](../apps/web/test/setup.ts)) and the end-to-end server
([`playwright.config.ts`](../apps/web/playwright.config.ts)) set it, because they create many
accounts from one address.

### Origins and CORS

No route sets CORS headers or answers `OPTIONS`, so a page on another origin cannot read any answer.
The routes that change data (`PUT /api/progress`, `POST /api/replays`, `POST` and
`DELETE /api/events`) also require an `Origin` header whose host equals the request's host: the
`Host` header, because behind the server's Traefik the request URL carries the app's own address
(`next start` on port 3000). From the move to the server until pull request #46, the check compared
with that URL and refused every write with `403` (`sameOrigin` in
[`session.ts`](../apps/web/lib/server/session.ts), tested in
[`session.test.ts`](../apps/web/test/session.test.ts)). better-auth applies its own origin check to
`/api/auth/*`; the end-to-end helper sends `origin` when it signs up for that reason
([`e2e/helpers.ts`](../apps/web/e2e/helpers.ts)).

The embeddable player ([ADR-017](adr/ADR-017-embed-licenciable.md)) does not call the API. Its
frame is a page, `/embed/...`, that reads a stored replay on the server and runs it in a worker in
the browser ([section 4](#4-pages-that-act-like-endpoints)).

### Accounts off

Accounts, saved progress and short links are optional ([`env.ts`](../apps/web/lib/server/env.ts)).
Each route checks its flag before it imports anything that opens a database pool.

| Environment | Accounts | Events | What the routes answer |
|---|---|---|---|
| `DATABASE_URL` and `BETTER_AUTH_SECRET` | on | on | as described below |
| `DATABASE_URL` only | off | on | `/api/auth/*`, `/api/progress`, `/api/replays`: 503 `backendDisabled`. `/api/health`: 200 `{"ok":true,"accounts":false}` without querying the database |
| neither | off | off | the same, and `/api/events`: 503 with an empty body |

`GET /api/lab/{id}` does not use the database and answers in every case. With accounts off, levels
are played without signing in, progress stays in `localStorage` and a shared run uses the long link
(`/replay#<data>`). Covered by [`backend-off.test.ts`](../apps/web/test/backend-off.test.ts).

---

## 2. Authentication

Authentication is [better-auth](https://www.better-auth.com) 1.7.29, configured in
[`lib/server/auth.ts`](../apps/web/lib/server/auth.ts) and mounted by
[`app/api/auth/[...all]/route.ts`](<../apps/web/app/api/auth/[...all]/route.ts>) with
`toNextJsHandler`. The route loads the auth module only when accounts are on.

Two ways in ([ADR-022](adr/ADR-022-accounts-with-a-password.md)):

- **Email and password.** 8 to 128 characters. `autoSignIn: true`: creating an account also signs
  in. better-auth hashes the password with scrypt and stores the hash in `account.password`; the
  test "never stores the password itself" checks that the stored value does not contain it
  ([`auth.test.ts`](../apps/web/test/auth.test.ts)).
- **GitHub**, only when both `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set
  (`githubEnabled`). The OAuth callback is `<base URL>/api/auth/callback/github`
  ([`.env.example`](../apps/web/.env.example)). better-auth asks GitHub for the scopes `read:user`
  and `user:email`.

Nothing sends email at this commit (`emailEnabled` only reports whether `RESEND_API_KEY` and
`EMAIL_FROM` are set). So addresses are never verified and there is no password reset. Because the
address of a password account is unverified, better-auth refuses to join it to a GitHub sign-in
with the same address (comment in [`auth.ts`](../apps/web/lib/server/auth.ts)).

### The session cookie

| Property | Value | Source |
|---|---|---|
| Name | `better-auth.session_token`, with the `__Secure-` prefix when the base URL is `https` | better-auth defaults |
| Flags | `HttpOnly`, `SameSite=Lax`, `Secure` over `https` | better-auth defaults |
| Lifetime | 7 days; extended by another 7 when the session is read more than a day after its last extension | better-auth defaults (`expiresIn` 604800 s, `updateAge` 86400 s), not overridden |
| Content | The session token and a signature made with `BETTER_AUTH_SECRET`. A forged value is ignored | "ignores a cookie that is not a session" in [`progress.test.ts`](../apps/web/test/progress.test.ts) |

The `nextCookies()` plugin lets better-auth set cookies from server code. There is no bearer token
and no API key: every signed-in call is a browser call that carries the cookie.

### Signing in with a password

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant A as /api/auth/[...all]
    participant DB as Postgres
    participant P as /api/progress
    B->>A: POST /api/auth/sign-in/email {email, password}
    A->>DB: rateLimit: count this IP and path (3 per 10 s)
    A->>DB: find the user by email and its credential account
    A->>A: verify the scrypt hash
    A->>DB: insert session (token, expiresAt in 7 days, ipAddress, userAgent)
    A-->>B: 200, Set-Cookie better-auth.session_token (HttpOnly, SameSite=Lax)
    B->>B: full page load of the "next" path (safeNext)
    B->>P: PUT /api/progress with the cookie and Origin
    P->>P: sameOrigin(req), else 403
    P->>A: auth.api.getSession(headers)
    A->>DB: find the session by token, check expiresAt
    P->>DB: find the personal organization, or create it under an advisory lock
    P->>P: checkSubmission: run the design
    P->>DB: upsert progress
    P-->>B: 200 {passed, fingerprint}
```

Creating an account is the same exchange with `POST /api/auth/sign-up/email {name, email, password}`:
better-auth inserts a `user` row and an `account` row with `providerId = 'credential'`, then the
session. The form sends `name` as typed, or the part of the address before `@` when it is empty
([`AuthForm.tsx`](../apps/web/components/AuthForm.tsx)). After either, the page goes to `next`,
which [`safeNext`](../apps/web/lib/next-path.ts) accepts only as a path of this site (tested in
[`auth.test.ts`](../apps/web/test/auth.test.ts) and "after signing in, only a page of this site is
opened" in [`account.spec.ts`](../apps/web/e2e/account.spec.ts)).

### Signing in with GitHub

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant A as /api/auth/[...all]
    participant G as GitHub
    participant DB as Postgres
    B->>A: POST /api/auth/sign-in/social {provider: "github", callbackURL}
    A->>DB: store the OAuth state (verification)
    A-->>B: the GitHub authorization URL
    B->>G: authorize the app
    G-->>B: redirect to /api/auth/callback/github?code&state
    B->>A: GET /api/auth/callback/github
    A->>DB: check the state; find or create user and account (providerId github)
    A->>DB: insert session
    A-->>B: Set-Cookie, redirect to callbackURL
```

If a password account already holds the same address, step 8 stops with better-auth's "account not
linked" error instead of creating a session.

### Routes the app calls

| Method and path | Called by | Body | Success |
|---|---|---|---|
| `POST /api/auth/sign-up/email` | [`AuthForm.tsx`](../apps/web/components/AuthForm.tsx) | `{name, email, password}` | 200 with the user and `Set-Cookie` |
| `POST /api/auth/sign-in/email` | [`AuthForm.tsx`](../apps/web/components/AuthForm.tsx) | `{email, password}` | 200 with the user and `Set-Cookie` |
| `POST /api/auth/sign-out` | [`SiteNav.tsx`](../apps/web/components/SiteNav.tsx) | none | 200; the session row is deleted and the cookie cleared |
| `GET /api/auth/get-session` | [`lib/session.tsx`](../apps/web/lib/session.tsx) | none | 200 with `{session, user}`, or `null` when signed out |
| `POST /api/auth/sign-in/social` | [`AuthForm.tsx`](../apps/web/components/AuthForm.tsx), only when GitHub is configured | `{provider: "github", callbackURL}` | 200 with the URL to send the browser to |
| `GET /api/auth/callback/github` | GitHub's redirect | query `code`, `state` | redirect to `callbackURL` with `Set-Cookie` |

better-auth mounts more routes under the same catch-all that no page calls: changing the password,
updating the user's name and image, listing and revoking sessions. `request-password-reset` answers
`RESET_PASSWORD_DISABLED` because no `sendResetPassword` is configured, and deleting a user is
refused because `user.deleteUser` is not enabled.

### How the server reads the session

Route handlers never read the cookie themselves. They call
[`lib/server/session.ts`](../apps/web/lib/server/session.ts):

- **`whoAmI()`** returns `{userId, orgId, email}` or `null`. It returns `null` at once when
  accounts are off; otherwise it calls `auth.api.getSession({ headers: await headers() })`. Then it
  looks up the user's personal organization. If there is none, it opens a transaction, takes
  `pg_advisory_xact_lock(hashtext('personal-org:' || userId))`, looks again, and creates the `org`
  and `org_member` rows. The lock makes a user's first parallel requests take turns: "creates exactly
  one personal organization per user, even when the first requests arrive together" sends eight at
  once ([`progress.test.ts`](../apps/web/test/progress.test.ts)).
- **`sessionEmail()`** returns the signed-in address or `null`, without touching organizations.
  Pages use it: the layout ([`[locale]/layout.tsx`](<../apps/web/app/[locale]/layout.tsx>)), the
  level gate ([`play/[id]/page.tsx`](<../apps/web/app/[locale]/play/[id]/page.tsx>)) and the
  sign-in pages ([`AuthPage.tsx`](../apps/web/components/AuthPage.tsx)).

The organization is created on first use of `whoAmI`, not at sign-up.

### Who may call what

| Route | Who | Also required |
|---|---|---|
| `GET /api/health` | anyone | |
| `GET /api/lab/{id}` | anyone | |
| `POST /api/events`, `DELETE /api/events` | anyone; the browser sends events only after consent ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)) | same origin |
| `GET /api/progress` | signed in; sees only its own organization and user | |
| `PUT /api/progress` | signed in | same origin |
| `POST /api/replays` | signed in | same origin |
| `POST /api/study` | anyone who says yes twice (adult, taking part) | same origin |
| `PATCH /api/study` | whoever holds the session's token | same origin |
| `/api/auth/*` | as better-auth decides per route | better-auth's origin check |

---

## 3. Endpoint reference

Seven route files export eleven handlers: nine of the app's own, and `GET` and `POST` of the
better-auth catch-all ([section 2](#2-authentication)). Success is 200 unless a table says otherwise.

### 3.1 Events

Usage measurement, first-party and off until the visitor says yes
([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)). The schema is
[`lib/telemetry.ts`](../apps/web/lib/telemetry.ts): an event that is not described there is never
stored.

| Method and path | Who | Body | Answers |
|---|---|---|---|
| `POST /api/events` | same origin | one event, at most 2,048 characters | 204, 400, 403, 429, 503 |
| `DELETE /api/events` | same origin | `{"anonId": "<uuid>"}`, at most 2,048 characters | 204, 400, 403, 503 |

**`POST /api/events`** takes:

```json
{"version": 1, "name": "comparisonRun", "anonId": "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b",
 "locale": "es", "props": {"scenarioId": "saturation", "verdict": "bBetter"}}
```

| Field | Rule (`parseEvent`) |
|---|---|
| `version` | exactly `1` (`TELEMETRY_VERSION`) |
| `name` | `comparisonRun`, `scenarioCompleted` or `replayShared` |
| `anonId` | a version-4 UUID, created in the browser at consent ([`consent.ts`](../apps/web/lib/consent.ts)) |
| `locale` | `es` or `en` |
| `props` | `comparisonRun`: `scenarioId` and `verdict` (`aBetter`, `bBetter`, `noClearDifference`). `scenarioCompleted`: `scenarioId`. `replayShared`: `scenarioId` and `stored` (boolean). `scenarioId` matches `^[A-Za-z0-9_-]{1,64}$` and must exist in the library |

Unknown fields are dropped, inside `props` too. In order, the route answers:

1. 503 when `DATABASE_URL` is not set;
2. 403 when the origin is missing or foreign;
3. 204 and stores nothing when the request carries `Sec-GPC: 1`;
4. 400 when the event does not parse or its scenario does not exist;
5. 429 when 300 events with this `anonId` arrived in the last hour;
6. 204 after it stores the event.

The route never reads the IP address or the user agent: "stores the event and nothing about who
sent it" sends both and checks the stored row and the table's columns
([`events.test.ts`](../apps/web/test/events.test.ts)). After about 2 in 100 stored events
(`Math.random() < 0.02`) the route also deletes events older than 365 days (`purgeOldEvents` in
[`lib/server/events.ts`](../apps/web/lib/server/events.ts)).

**`DELETE /api/events`** deletes every event stored under one `anonId`: the "say no and delete my
events" button on `/privacy` (`forgetMe` in [`consent.ts`](../apps/web/lib/consent.ts)). It answers
204 whether or not there was anything to delete.

Tests: [`events.test.ts`](../apps/web/test/events.test.ts) (10),
[`telemetry.spec.ts`](../apps/web/e2e/telemetry.spec.ts) (5).

### 3.2 Health

| Method and path | Who | Answers |
|---|---|---|
| `GET /api/health` | anyone | 200 or 503 |

| Situation | Status | Body |
|---|---|---|
| Accounts off | 200 | `{"ok": true, "accounts": false}` |
| Migrated | 200 | `{"ok": true, "accounts": true, "database": "ready", "email": false, "github": true}` |
| Not migrated | 503 | `{"ok": false, "accounts": true, "database": "not migrated", "email": ..., "github": ...}` |
| Database unreachable | 503 | `{"ok": false, "accounts": true, "database": "unreachable"}` |

"Migrated" means that the six tables `user`, `rateLimit`, `org`, `progress`, `replay` and `event`
exist in the current schema: one per migration step that matters, `rateLimit` being the last table
better-auth added (commit `793b72f`). The check does not look for `session`, `account`,
`verification` or `org_member`. `email` says whether an email provider is configured; nothing sends email at this
commit. `github` says whether GitHub sign-in is offered. The answer names no secret.

Tests: "health" in [`replays.test.ts`](../apps/web/test/replays.test.ts) (including a database
without `rateLimit`, which answers 503) and
[`backend-off.test.ts`](../apps/web/test/backend-off.test.ts). The end-to-end web server waits for
this route before the tests start.

### 3.3 Lab

| Method and path | Who | Answers |
|---|---|---|
| `GET /api/lab/{id}` | anyone | 200, 404 |

The published summary of one Lab experiment (the engine against a real system, or against queueing
theory), as JSON indented with one space. `id` is a key of `PUBLISHED` in
[`packages/lab/src/index.ts`](../packages/lab/src/index.ts): `saturation`, `retry-storm`, `usl` or
`theory`.
The answer has `cache-control: public, max-age=3600`. Any other id, including inherited names such
as `constructor` (the route uses `Object.hasOwn`), gives 404 `unknownExperiment`. No database.

Tests: "the Lab page shows the engine against a real system" in
[`public.spec.ts`](../apps/web/e2e/public.spec.ts) fetches `/api/lab/retry-storm`, `/api/lab/theory`
and `/api/lab/nothing`. There is no API test.

### 3.4 Progress

Solved levels and the last design of each level, for the signed-in user. The server is the
authority on the verdict ([ADR-008](adr/ADR-008-replay-y-versionado.md)).

| Method and path | Who | Body | Answers |
|---|---|---|---|
| `GET /api/progress` | signed in | none | 200, 401, 503 |
| `PUT /api/progress` | signed in, same origin | `{scenarioId, design, stars?}`, at most 256 KiB of text | 200, 400, 401, 403, 404, 503 |

**`GET /api/progress`** returns one entry per scenario the user saved, from the user's own
organization (`where org_id = $1 and user_id = $2`):

```json
{"progress": [{"scenarioId": "saturation", "scenarioVersion": 1, "passed": true,
  "everPassed": true, "design": {"...": "the design as last saved"}, "stars": 2,
  "updatedAt": "2026-12-04T15:02:11.000Z"}]}
```

The browser merges it with its `localStorage` copy; the server's entry wins for the levels it knows
([`lib/progress.ts`](../apps/web/lib/progress.ts)).

**`PUT /api/progress`** takes `{"scenarioId": "<id>", "design": {...}, "stars": 3}`. `scenarioId`
must be a string and `design` an object; `stars`, if present, an integer from 1 to 3 (400
otherwise). Any other field (a claimed `passed`, `everPassed` or `fingerprint`) is ignored. The route checks the origin (403) before the session (401). Then it runs
`checkSubmission(scenario, startModel, design)` from `@strukt/scenarios` on the current engine:
the design is loaded and validated by the Zod schema of `@strukt/model`
([`validate.ts`](../packages/model/src/validate.ts)), the scenario's limits are applied, and the
scenario is simulated. It stores its own result and answers:

```json
{"passed": false, "fingerprint": "0123456789abcdef", "stars": null}
```

- `passed` is the server's verdict. `ever_passed` becomes true the first time a design passes and
  stays true after a later failure.
- `fingerprint` is `null` when nothing was simulated, for example a design that is not a valid
  model. Such a design is still stored, with `passed: false`, and the answer is 200.
- The design is stored exactly as sent, with the engine version and scenario version it was judged
  on ([database.md](database.md#progress)).
- `stars` is the player's own count (3 without hints, 2 with one, 1 with more), so the server takes
  it as sent, but stores it only when its own run passes, and keeps the best one. The answer gives
  the stars stored after this save, `null` if there are none
  ([ADR-024](adr/ADR-024-level-flow-and-stars.md)).

Tests: [`progress.test.ts`](../apps/web/test/progress.test.ts) (12), including "records its own
verdict, whatever the client claims" and "keeps each user's progress apart";
[`account.spec.ts`](../apps/web/e2e/account.spec.ts) (progress follows the account to another
browser; a signed-out `PUT` gets 401).

### 3.5 Replays

A stored replay gets a short link, `/{locale}/r/{id}`, that anyone can open
([ADR-008](adr/ADR-008-replay-y-versionado.md)).

| Method and path | Who | Body | Answers |
|---|---|---|---|
| `POST /api/replays` | signed in, same origin | an envelope, at most 256 KiB of text | 200, 400, 401, 403, 404, 422, 429, 503 |

The envelope is validated by the Zod schema `envelope` in
[`packages/replay/src/envelope.ts`](../packages/replay/src/envelope.ts):

| Field | Type |
|---|---|
| `format` | the literal `1` |
| `engineVersion` | string, 1 to 32 characters (`0.10.0` at this commit) |
| `scenarioId` | string, 1 to 64 characters |
| `scenarioVersion` | positive integer |
| `model` | any JSON; validated again when the replay runs |
| `fingerprint` | 16 lowercase hex characters |
| `pass` | boolean |
| `faults` | optional, sandbox only: at most 4 faults, each `{node or group, kind: down, slow or partition, atUs, untilUs, factor?}` ([`schema.ts`](../packages/scenarios/src/schema.ts)) |

Zod drops unknown top-level fields; what is stored is the parsed envelope. The route then:

1. finds the scenario (404 `unknownScenario`);
2. runs the replay again with `reproduceReplay`, on the engine version the envelope names, loaded
   from `@strukt/engine-archive` when it is not the current one;
3. answers 422 `notVerified` unless the status is `verified`: same scenario version, same engine
   version, same fingerprint and same verdict. A failing design that claims `pass: true` is
   `mismatch`; an engine version that was never published is `engineChanged`;
4. answers 429 `tooMany` when the user stored 60 replays in the last hour;
5. stores the envelope under a new 10-character id and answers `{"id": "AbC123xyz0"}`.

Stored replays are read by pages, not by a JSON route: `/{locale}/r/{id}`, its preview image and
`/embed/{locale}/r/{id}` call `storedReplay` ([`stored.ts`](../apps/web/lib/server/stored.ts)),
which checks the id's shape, parses the stored envelope with the same Zod schema, and gives 404
when either fails. No account is needed to open one.

Tests: [`replays.test.ts`](../apps/web/test/replays.test.ts) (9 on this route), including an
envelope recorded with engine 0.3.0 that is still verified, a sandbox run whose faults were changed,
and the hourly limit; [`account.spec.ts`](../apps/web/e2e/account.spec.ts) and
[`sandbox.spec.ts`](../apps/web/e2e/sandbox.spec.ts) open a short link as someone else.

---

### 3.6 Study

The E-12 study ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)): people without an account,
reached by a link, nobody identified. The questions, the parsers and the criteria are in
[`lib/study.ts`](../apps/web/lib/study.ts).

| Method and path | Who | Body | Answers |
|---|---|---|---|
| `POST /api/study` | same origin | `{study, consent, adult, experience, locale}`, at most 2,048 characters | 201, 400, 403, 429, 500, 503 |
| `PATCH /api/study` | same origin, the session's token | `{token, part, data}`, at most 256 KiB of text | 200, 400, 403, 404, 409, 503 |

**`POST /api/study`** takes `{"study": "e12", "consent": true, "adult": true, "experience":
"learning", "locale": "es"}`. Both yeses must be the literal `true`; `experience` is `none`,
`learning`, `junior` or `senior`. It gives the version with fewer sessions among people of the same
stratum (`junior` and below are "starting", `senior` is "experienced"), a tie at random, and answers
201:

```json
{"token": "<24 characters, base64url>", "code": "K7P2QX", "version": "city"}
```

The token authorizes the session's updates and is never shown to the person; the code is shown at
the end and is how they ask for their answers to be deleted. 429 after 100 new sessions in the last
hour. On about 1 in 20 calls it also deletes sessions older than 12 months.

**`PATCH /api/study`** saves one part. `part` and `data`:

| `part` | `data` | What the server does |
|---|---|---|
| `lesson` | `{rendered: "2d" \| "city", seconds, answers: [{step, choice, ms}]}` | Checks each step is one of the lesson's predictions, once, and each choice one of its choices; works out `correct` itself and stores `{rendered, answers, correct, total, seconds}` |
| `quiz` | `{answers: {capacity, queue, fix}, seconds}` | All three, each a choice of its question; stores the answers and the `score` it counts |
| `transfer` | `{design, runs, hints, seconds, stars}` | Runs `checkSubmission` on level `saturation` with `design`: `solved` is its verdict; `stars` (1 to 3) kept only when solved. Stores the counts and the design |
| `preference` | `"2d"`, `"city"` or `"same"` | Stores it and finishes the session |

404 for a token that does not exist (deleted, or past its retention), 409 once the session is
finished. Any other field, such as a claimed `correct` or `solved`, is ignored.

Tests: [`study.test.ts`](../apps/web/test/study.test.ts) (9),
[`study.spec.ts`](../apps/web/e2e/study.spec.ts) (2).

### 3.7 Account

Deleting the signed-in account ([`account/route.ts`](../apps/web/app/api/account/route.ts), idea 24 of
[10](10-que-mas-construir.md)). The page that calls it is `/[locale]/account`, linked from the account menu.

| Method and path | Who | Body | Answers |
|---|---|---|---|
| `DELETE /api/account` | same origin, signed in | `{"email": "<the account's email>"}`, at most 1,024 characters | 200, 400, 401, 403, 503 |

The email must be the account's own, compared without case and without spaces around it: a click by
mistake deletes nothing, and neither does a request another site makes the browser send (it has no
`Origin` of ours, 403). 400 `emailMismatch` otherwise. The server signs the session out first, then,
in one transaction, deletes the account's personal organization (its progress and replays go with it,
`on delete cascade`), any of its rows left in another organization, its memberships, and the `user`
row, which takes its sessions, its sign-in methods and any study permission with it. 200 is
`{"deleted": true}`, with the `Set-Cookie` headers that clear the session cookie.

Tests: [`account.test.ts`](../apps/web/test/account.test.ts) (3),
[`account.spec.ts`](../apps/web/e2e/account.spec.ts) (2 of its tests).

## 4. Pages that act like endpoints

| Path | What it returns | Code | Notes |
|---|---|---|---|
| `/` | a redirect to `/es` or `/en` | [`app/page.tsx`](../apps/web/app/page.tsx) | the first language in `Accept-Language` that the site has; Spanish otherwise |
| `/opengraph-image` | PNG, 1200 × 630 | [`app/opengraph-image.tsx`](../apps/web/app/opengraph-image.tsx) | the site's link preview |
| `/{locale}/play/{id}/opengraph-image` | PNG | [`play/[id]/opengraph-image.tsx`](<../apps/web/app/[locale]/play/[id]/opengraph-image.tsx>) | 404 for an unknown locale or scenario |
| `/{locale}/r/{id}/opengraph-image` | PNG | [`r/[id]/opengraph-image.tsx`](<../apps/web/app/[locale]/r/[id]/opengraph-image.tsx>) | reads the database; names the level and whether the run held; 404 for an unknown id |
| `/embed/{locale}` | HTML for the player frame; the replay travels in the fragment | [`embed/[locale]/page.tsx`](<../apps/web/app/embed/[locale]/page.tsx>) | `?k=` is a licence key, checked with the `Referer` ([security.md](security.md)) |
| `/embed/{locale}/r/{id}` | HTML for the player frame, for a stored replay | [`embed/[locale]/r/[id]/page.tsx`](<../apps/web/app/embed/[locale]/r/[id]/page.tsx>) | 404 for an unknown locale or id |
| `/player.js` | the `<ductila-player>` element | [`public/player.js`](../apps/web/public/player.js) | `Cache-Control: public, max-age=3600` ([`next.config.mjs`](../apps/web/next.config.mjs)) |
| `/robots.txt` | robots rules | [`app/robots.ts`](../apps/web/app/robots.ts) | `Disallow: /` until `ALLOW_INDEXING=1`; then everything is allowed except `/api/`, `/embed/`, sign-in, register and replays, with a `Sitemap:` line |
| `/sitemap.xml` | the content pages | [`app/sitemap.ts`](../apps/web/app/sitemap.ts) | home, `/model`, `/lab`, `/privacy` and one `/play/{id}` per scenario, in both languages, each with its translations |

Every page except `/embed/...` answers `X-Frame-Options: DENY`; the headers are listed in
[security.md](security.md#headers-and-browser-protections). Covered by
[`embed.spec.ts`](../apps/web/e2e/embed.spec.ts) and
[`public.spec.ts`](../apps/web/e2e/public.spec.ts).

---

## 5. Working on the API

### Adding a route

1. **Put it in `apps/web/app/api/<name>/route.ts`** and export one function per method. Export
   `dynamic = "force-dynamic"` when it reads the database, headers or cookies.
2. **Check the flag first.** Answer 503 when `backendEnabled` (accounts) or `telemetryEnabled`
   (database only) is false, before anything opens the pool. Import `lib/server/db` and
   `lib/server/session` with `await import(...)` inside the handler, as the existing routes do:
   [`backend-off.test.ts`](../apps/web/test/backend-off.test.ts) calls every route without a
   database.
3. **Writes check, in this order:** `sameOrigin(req)` (403), `whoAmI()` (401), then
   `readJson(req, limit)` with a limit (400), then the body's shape, preferably with a Zod schema.
4. **Filter every query by `org_id`, and by `user_id` where the row has one**
   ([ADR-011](adr/ADR-011-multi-tenant.md)). There is no row-level security in the database to catch
   a missing filter.
5. **Never store a verdict the browser sends.** Run the design or the replay on the server
   ([ADR-008](adr/ADR-008-replay-y-versionado.md)).
6. **Answer with `json(body, status)`** and an `{"error": "<camelCaseCode>"}` body for errors.
7. **Test it** in [`apps/web/test`](../apps/web/test) with the helpers in
   [`test/helpers.ts`](../apps/web/test/helpers.ts): `request(path, method, body, origin)` builds a
   request from this site (pass `null` to drop `Origin`), `signIn(email)` creates an account and
   returns its cookie, `state.cookie` sets who is signed in for the mocked `next/headers`, and
   `body(res)` reads the JSON.
8. **Document it in the same change**: this page, [database.md](database.md) for a schema change,
   and [`apps/web/README.md`](../apps/web/README.md) when it changes how to run or deploy.

### Running the tests

The API tests call the route handlers directly against a real Postgres database. From the repo
root:

```bash
TEST_DATABASE_URL=<url of a local database whose name ends in _test> pnpm test:api
```

- `pnpm test:api` runs Vitest with [`apps/web/vitest.config.ts`](../apps/web/vitest.config.ts):
  8 files, 50 tests, one file at a time (`fileParallelism: false`).
- [`test/setup.ts`](../apps/web/test/setup.ts) refuses a URL whose database name does not end in
  `_test`, because it empties every table. It runs better-auth's migrations and `APP_SCHEMA`,
  truncates the ten tables, mocks `next/headers`, and turns the auth rate limit off.
- [`apps/web/README.md`](../apps/web/README.md) has the one-time command that creates the test
  database in the local Docker container.

The end-to-end tests run the production build on port 4311 in Chromium, Firefox and WebKit:
`TEST_DATABASE_URL=... pnpm test:e2e` (7 files, 61 tests per browser). There is no CI service:
`pnpm ci:local` runs both suites, each against a database started for the run
([`tools/ci/local.mjs`](../tools/ci/local.mjs), [ADR-021](adr/ADR-021-checks-run-locally.md)).

---

## Differences and open questions found while writing this

Found on 2026-12-04 by reading the routes against [`apps/web/README.md`](../apps/web/README.md),
[`.env.example`](../apps/web/.env.example), the ADRs and the tests.

| # | Finding | Status |
|---|---|---|
| 1 | `apps/web/README.md` still says sign-in is "a link sent by email", that tests "sign in through the real sign-in link flow", that e2e reads links from the server log, and lists `RESEND_API_KEY` and `DUCTILA_LOG_SIGN_IN_LINKS` as ways to sign in. `.env.example` says the same. Commit `cb9853d` replaced the link with a password | Fixed in this branch (README and `.env.example` rewritten) |
| 2 | The README says CI runs the API tests in the `api` job. Since `185f412` that workflow runs only by hand; `pnpm ci:local` runs them | Fixed in this branch |
| 3 | The README lists the routes as `auth`, `progress`, `replays` and the server files as four; there are six route groups and seven files in `lib/server/` | Fixed in this branch |
| 4 | `/api/health` reports `ready` without the `rateLimit` table. A deploy of this branch to a database that lacks it would look healthy while better-auth's limiter queries a missing table on every `/api/auth/*` request | Fixed in `793b72f`: the check counts `rateLimit`, with a test |
| 5 | Three error shapes (app `error`, better-auth `code`, empty bodies on `/api/events`) | Documented |
| 6 | The 503 `backendDisabled` answers of `progress` and `replays` are built without `json()`, so they carry no `content-type: application/json` and no `cache-control: no-store` | Open, minor |
| 7 | `readJson` compares the body's length in characters with a limit named `maxBytes` | Documented |
| 8 | `PUT /api/progress` has no rate limit and simulates every design it receives. `POST /api/replays` runs its verification before it counts the hourly limit, so a caller over the limit still costs a simulation per request | Open |
| 9 | The events limit is per `anonId`, which the browser chooses; a client that changes the id each time is not limited. This follows from storing no IP ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)) | Documented |
| 10 | [ADR-022](adr/ADR-022-accounts-with-a-password.md) says the sign-in routes are limited with a 60-second window. The 60-second rule (100 requests) covers the other auth routes; sign-in and sign-up get better-auth's 3 per 10 seconds | Fixed: ADR-022 now states both rules |
| 11 | better-auth reads the client IP from `x-forwarded-for`. When that header holds more than one address and no trusted proxies are configured, it falls back to one shared bucket per path. What Vercel sends was not checked. On the server, Traefik has no trusted forwarded-headers configuration, so it replaces any `X-Forwarded-For` the client sends with the client's own address: one address, which should give one bucket per visitor. Traefik's configuration is not in the repository | Open: check on the live site after the move; not observed yet |
| 12 | No automated test exercises the auth rate limit (both suites turn it off), and `GET /api/lab/{id}` has only an end-to-end test | Open |
| 13 | [ADR-011](adr/ADR-011-multi-tenant.md) says the personal organization is created at sign-up; the code creates it on first use of `whoAmI` | Recorded as an amendment to ADR-011 |
