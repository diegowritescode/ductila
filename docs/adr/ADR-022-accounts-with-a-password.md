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

## Amendment, 2026-12-07: a level is played without an account

Diego chose option C of [09](../09-jugar-sin-cuenta.md) (Spanish) on 2026-12-07 ("si, opción C"), before the
clips of E-15 go out. With accounts on, a level is played signed out too, and the rule "a level is played only
by someone signed in" no longer holds:

- The level page opens the case, then the workspace, with or without a session. The gate (`LevelGate`) is gone.
- Signed out, progress, stars and attempts stay in the browser, as they do with accounts off. After a pass, a
  card under the verdict offers an account to keep them, and comes back to the same level.
- When the player creates an account or signs in, every level played signed out goes to it at once
  ([`lib/progress.ts`](../../apps/web/lib/progress.ts)). The server runs each design again and keeps its own
  verdict ([ADR-008](ADR-008-replay-y-versionado.md)). A level solved and then broken sends its passing design,
  from the attempts, before the last one, so the pass is not lost.
- Signing out clears the progress from the browser, so whoever uses it next starts from nothing.
- `/api/progress` still needs a session. The home page is still the landing page signed out and the path signed
  in.

## Amendment, 2026-12-10: a sample without an account, the rest with one

Diego asked on 2026-12-10 to lock what a visitor can reach from the menu, or to leave "the best level of each" open
to try Ductila and ask for an account for the rest ([09](../09-jugar-sin-cuenta.md), section 8, Spanish). With
accounts on:

- Without a session, only a sample opens, one of each kind ([`lib/open.ts`](../../apps/web/lib/open.ts)): lessons 1
  and 11 (Square's), level 1, the Square 2017 outage, challenge 1, AI proposal 1 (since H106) and the monolith
  template. Everything in the amendment above still holds for them.
- Any other lesson or exercise shows the way in (`components/Locked.tsx`): what it is, a drawn maquette of a fenced
  block behind a closed gate, what an account opens, and links to create one or sign in that come back to the same
  address, with a shared design (`#d=`) and the place (`?ref=`). The page decides this on the server
  ([`lib/server/locked.ts`](../../apps/web/lib/server/locked.ts)), so a closed exercise sends no workspace.
- The lists mark each item for a visitor (open, or with an account) and say how many open without one.
- With accounts off, everything is open, as before.

The door decides what a page shows; it is not a secret. The scenario files are public in the repository, and the
engine runs in the browser.
