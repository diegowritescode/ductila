# ADR-022 · Accounts with an email and a password, and an account to play

- **Status:** Accepted (2026-12-03), recorded 2026-12-04
- **Decided by:** Diego ("reestructura el login, agregale un login normal, login y register, y que
  no se pueda entrar sin logearse pues"). Claude designed it (commit `cb9853d`).
- **Related:** [ADR-011](ADR-011-multi-tenant.md), [ADR-016](ADR-016-telemetria-y-privacidad.md)

## Context
Sign-in was a link sent by email or GitHub. There is no email provider yet (Resend needs a verified
domain), so the link never reached anyone in production, and without GitHub keys nobody could sign
in. Anyone could play every level without an account.

## Decision
- Accounts are made with an email and a password (8 to 128 characters) through better-auth
  ([apps/web/lib/server/auth.ts](../../apps/web/lib/server/auth.ts)). GitHub stays available when
  its keys are set. The sign-in link by email is removed.
- Requests to the auth routes are rate limited per client address and path, counted in the
  database (table `rateLimit`), because the app runs as many short-lived processes: better-auth's
  own rule for sign-in and sign-up (3 requests per 10 seconds), and 100 per 60 seconds for the
  other auth routes.
- With accounts on, a level is played only by someone signed in. A visitor can read what a level is
  about and is asked to create an account; after it, the visitor returns to that level. A design
  opened from a shared link survives signing in. Shared replays stay public.
- Signed in, the home page is a board of levels; signed out, it is the landing page.

## Consequences
- An address is not verified, so an account made with a password is never joined to a GitHub sign-in
  with the same address.
- There is no password reset until there is an email provider.
- Production needs the migration for the `rateLimit` table before this version is deployed.
