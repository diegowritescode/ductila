# Security

What Ductila protects, from whom, and how. The routes and their checks are in [api.md](api.md); the
tables are in [database.md](database.md); the decisions are
[ADR-008](adr/ADR-008-replay-y-versionado.md) (the server is the authority on results), [ADR-011](adr/ADR-011-multi-tenant.md) (organizations),
[ADR-016](adr/ADR-016-telemetria-y-privacidad.md) (telemetry and privacy),
[ADR-017](adr/ADR-017-embed-licenciable.md) (the licensable embed) and
[ADR-022](adr/ADR-022-accounts-with-a-password.md) (accounts with a password).

> Checked against commit `793b72f` (2026-12-04); what this page says about hosting was checked again
> against commit `0245b0b` on branch `h16/self-host`. Written from the code: when this page and the
> code disagree, the code is right. Password sign-in and the board of levels (commit `cb9853d`) were
> merged to `main` in pull request #41. Production moved from Vercel and Neon to the owner's server
> on 2026-12-05 ([infrastructure.md](infrastructure.md)).

## What matters most

| Asset | What an attacker gains | Main defences |
|---|---|---|
| Accounts and passwords | Signing in as someone: their progress, replays stored in their name | better-auth stores only a scrypt hash in `account.password` ("never stores the password itself", [`auth.test.ts`](../apps/web/test/auth.test.ts)); passwords of 8 to 128 characters; the same 401 for a wrong password and an unknown address; sign-in and sign-up limited to 3 requests per 10 seconds per IP and path, counted in the `rateLimit` table so the count holds across processes, restarts and deploys ([`auth.ts`](../apps/web/lib/server/auth.ts), ADR-022); the session cookie is `HttpOnly`, `SameSite=Lax`, `Secure` over HTTPS, signed with `BETTER_AUTH_SECRET`, and lasts 7 days; after sign-in only a path of this site is opened ([`next-path.ts`](../apps/web/lib/next-path.ts)) |
| Saved progress | Marking levels solved without solving them; reading or overwriting another user's designs | The server runs every saved design and stores its own verdict, whatever the browser claims (ADR-008; "records its own verdict, whatever the client claims", [`progress.test.ts`](../apps/web/test/progress.test.ts)); every query is filtered by `org_id` and `user_id` (ADR-011; "keeps each user's progress apart"); writes need a session and an `Origin` of this host (`sameOrigin` in [`session.ts`](../apps/web/lib/server/session.ts)); bodies over 256 KiB are refused |
| Replay links | Circulating a run that did not happen, or a failing design labelled as passed | Only envelopes the server reproduces are stored: same engine version (loaded from the engine archive), same scenario version, same fingerprint, same verdict (ADR-008; [`replays.test.ts`](../apps/web/test/replays.test.ts)); the envelope is untrusted JSON parsed by Zod on write and again on read ([`envelope.ts`](../packages/replay/src/envelope.ts), [`stored.ts`](../apps/web/lib/server/stored.ts)), and the design inside by the Zod schema of `@strukt/model` before it runs ([`validate.ts`](../packages/model/src/validate.ts)); short ids are 10 random characters from 56 (about 58 bits); 60 stored replays per user per hour; replay pages are never indexed |
| The embed's white label | Showing the player without the attribution on a site without a licence | A licence is a key and a list of domains in `DUCTILA_EMBED_LICENCES`, checked against the host of the `Referer` the browser sends for the frame (`isLicensed` in [`embed.ts`](../apps/web/lib/server/embed.ts)); a domain matches exactly or, with `*.`, as a subdomain; look-alikes such as `evilacme.example`, `acme.example.evil.test` and `acme.example@evil.test` stay public, and so do a malformed setting, a key under 8 characters and a missing `Referer` ([`embed.test.ts`](../apps/web/test/embed.test.ts), [`embed.spec.ts`](../apps/web/e2e/embed.spec.ts)); the run happens in a frame the host page cannot reach (ADR-017) |
| Usage events | Following a visitor across visits, or tying events to a person | Nothing is sent before a yes; Global Privacy Control is a no in the page and again on the server (`Sec-GPC`); an event carries a random id made in the browser and never an IP address, user agent, account or design ("stores the event and nothing about who sent it", [`events.test.ts`](../apps/web/test/events.test.ts)); events are deleted after 365 days, and one browser's events on request (ADR-016) |
| The study's answers | Reading every participant's answers before the study ends, or knowing the page exists | `/[locale]/study/e12/results` is served only to accounts in `study_admin`, bound to an account id by `pnpm study grant`, not to an address, because addresses are not checked by email; anyone else gets a 404 with no title, signed in or not ([`lib/server/study.ts`](../apps/web/lib/server/study.ts), [`study.spec.ts`](../apps/web/e2e/study.spec.ts), ADR-025) |
| Search visibility | Getting pre-launch pages, accounts or visitors' replays into search results | Until `ALLOW_INDEXING=1`, every page answers `X-Robots-Tag: noindex, nofollow` and `robots.txt` says `Disallow: /`; after it, `robots.txt` still keeps out `/api/`, `/embed/`, sign-in, register and replays, and those pages carry `noindex` ([`next.config.mjs`](../apps/web/next.config.mjs), [`robots.ts`](../apps/web/app/robots.ts), [`public.spec.ts`](../apps/web/e2e/public.spec.ts)) |
| Secrets | Forging session cookies (`BETTER_AUTH_SECRET`), reading or changing every table (`DATABASE_URL`), acting as the GitHub app (`GITHUB_CLIENT_SECRET`) | Held in `deploy/.env` on the server only, mode 600 and ignored by git: [`deploy.sh`](../deploy/deploy.sh) generates `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET` there and they never leave it, and the GitHub secret is written there by hand ([`deploy/README.md`](../deploy/README.md)). The old Vercel project, which held the values of the old site, was deleted on 2026-12-05. The database publishes no port: only the containers on its internal network reach it ([`compose.yml`](../deploy/compose.yml)). Secrets are read only in [`lib/server/env.ts`](../apps/web/lib/server/env.ts), and no variable uses the `NEXT_PUBLIC_` prefix that would send it to the browser; `/api/health` reports only on/off flags; `.env.*` files are ignored by git ([`.gitignore`](../.gitignore)) |
| Server capacity | Flooding sign-ins, stored replays or events | The auth limits above, 100 requests per 60 seconds on the other auth routes, 60 replays per user per hour, 300 events per browser id per hour, and body limits of 2,048 characters (events) and 256 KiB (progress, replays) |

## Headers and browser protections

Set in [`next.config.mjs`](../apps/web/next.config.mjs). There is no `middleware.ts`.

| Header | Value | Where |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | every path |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | every path |
| `X-Frame-Options` | `DENY` | every path except `/embed/...` |
| `Content-Security-Policy` | `frame-ancestors 'none'` | every path except `/embed/...` |
| `Content-Security-Policy` | `frame-ancestors *` | `/embed/...`, the only pages made to be framed |
| `X-Robots-Tag` | `noindex, nofollow` | every path until `ALLOW_INDEXING=1`; `/embed/...` always |
| `Cache-Control` | `public, max-age=3600` | `/player.js` |
| `Cache-Control` | `no-store` | JSON answers built with `json()` ([`session.ts`](../apps/web/lib/server/session.ts)) |
| `X-Powered-By` | not sent (`poweredByHeader: false`), since 2026-12-05 | nowhere; [`public.spec.ts`](../apps/web/e2e/public.spec.ts) checks a page, an API route, `robots.txt` and the player |
| `Strict-Transport-Security` | `max-age=63072000` | added by Traefik's middleware `ductila-headers` (`stsSeconds=63072000`, labels in [`deploy/compose.yml`](../deploy/compose.yml)), not by the app. Vercel added the same value before the move (seen on the live site on 2026-12-04) |

The framing rules are tested in "only the player can be framed: the app itself refuses"
([`embed.spec.ts`](../apps/web/e2e/embed.spec.ts)). The player script gives its frame
`sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"` and
`referrerPolicy="strict-origin-when-cross-origin"`, so the licence check gets the embedding origin
([`player.js`](../apps/web/public/player.js)). The embed layout has no navigation and no account
([`app/embed/layout.tsx`](../apps/web/app/embed/layout.tsx)), and the `SameSite=Lax` session cookie
is not sent on a framed request from another site. No route sends CORS headers. The one
`dangerouslySetInnerHTML` writes server-built JSON-LD with `<` escaped
([`[locale]/page.tsx`](<../apps/web/app/[locale]/page.tsx>)).

## Known weaknesses

- **No email verification and no password reset** (ADR-022; `emailEnabled` in
  [`env.ts`](../apps/web/lib/server/env.ts)). A forgotten password loses the account. Anyone can
  register an address they do not own, and because a password account is never joined to GitHub,
  the real owner then cannot sign in with GitHub under that address (better-auth answers "account
  not linked").
- **Sign-up says whether an address has an account** (422 `USER_ALREADY_EXISTS`), although sign-in
  does not.
- **The auth limit is per IP and path, not per account**, and the IP comes from `x-forwarded-for`.
  No automated test runs with the limit on: both suites set `DUCTILA_AUTH_RATE_LIMIT=off`. On the
  server the header comes from Traefik, which has no trusted forwarded-headers configuration: it
  replaces any `X-Forwarded-For` a client sends with the client's own address, one address. So
  better-auth should count per visitor, and a client should not be able to pick its own bucket.
  Traefik's configuration is not in this repository, and this has not been checked on the live
  site yet.
- **Signed-in accounts can spend server time.** `PUT /api/progress` has no rate limit and simulates
  every design; `POST /api/replays` verifies before it counts the hourly limit.
- **The study can be filled by a script, and spends server time without an account.** `POST
  /api/study` needs only the same origin and two `true` values; its limit (100 new sessions an hour)
  is shared by everyone, so a script can use it up and block real participants for an hour, or add
  invented sessions to the results. `PATCH` with part `transfer` simulates the design it gets, with no
  limit per session. Acceptable while the link is private and the study is small: Diego can delete
  sessions by code and see their times in the `csv` ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)).
- **The reference solution reaches the browser.** The play page passes the whole scenario to the
  client component `Play` ([`page.tsx`](../apps/web/app/[locale]/play/[id]/page.tsx)), including its
  `solution`, which the schema said was "never shown to the player"
  ([`schema.ts`](../packages/scenarios/src/schema.ts)). Since 2026-12-07 the page shows it once the
  exercise is solved ([ADR-007](adr/ADR-007-formato-escenarios.md) amendment); before that, a player who
  reads the page's data can still see the answer. Progress is verified on the server, so this spoils the
  game but forges nothing.
- **`sameOrigin` stops other sites' pages, not scripts.** A client that sets its own `Origin` header
  and a new random id per request can fill `event` with invented events and skew the north metric;
  the limit is per id because no IP is kept (ADR-016).
- **Replay links are bearer links.** Whoever has the id sees the run, with no expiry and no way to
  delete it. There is no account deletion from the interface
  ([`apps/web/README.md`](../apps/web/README.md)).
- **The white label rests on the `Referer`.** A non-browser client can send any `Referer`; what it
  gets is a page without the attribution line, and no data. The licence key is public by design.
- **No script policy.** The only CSP directive is `frame-ancestors`; there is no `script-src` or
  `default-src`, so React's escaping is the only defence against injected script.
- **Data the privacy page does not list.** better-auth stores each session's IP address and user
  agent, `rateLimit.key` holds client IPs, and GitHub OAuth tokens sit unencrypted in `account`
  ([database.md](database.md#6-differences-and-open-questions-found-while-writing-this)).
- **One server.** The app and its database run on one VPS in the United States
  ([`lib/pages.ts`](../apps/web/lib/pages.ts)), shared with the owner's other projects, behind a
  Traefik that belongs to another of the owner's stacks ([infrastructure.md](infrastructure.md)). The
  backups ([`deploy/backup.sh`](../deploy/backup.sh)) stay on the same server: no copy leaves it
  yet, so losing the server loses the data and its backups together.
- **Hosting plan.** No longer a constraint: the site left Vercel, whose Hobby plan is limited to
  non-commercial use, on 2026-12-05. The server's own plan is not recorded in the repository.
- **Checks run on one machine** ([ADR-021](adr/ADR-021-checks-run-locally.md)). `pnpm ci:local`
  runs no dependency audit and no secret scan.
