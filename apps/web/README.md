# apps/web

The web application (Next.js, App Router). First slice of H3.

- `/es` and `/en`: the level list.
- `/es/play/<id>`: a level. The starting design runs at once, so the first thing shown is the failure.
  - Canvas (React Flow): components coloured by utilization, queue bars and call rates at the time cursor.
  - Editing: change a component's or a connection's properties, add components the level allows, connect by dragging between handles, remove.
  - Run: the submission is checked in a Web Worker with `@strukt/scenarios`. The verdict shows the objective checks, robustness and any limit the design breaks.
  - Timeline and chart: requests arriving and served per second, with the measured window shaded.

Run it from the repo root:

```
pnpm dev          # http://localhost:3000
pnpm build:web    # production build
```

  - Isometric view (three.js, orthographic camera): the same run drawn as structures. Colour is utilization, tanks and troughs fill with the queue, cracks follow recent saturation and close when it eases, a structure tilts after several seconds of sustained overload. Everything is derived from the samples at the time cursor, with no physics engine. Read-only for now.

- `/es/replay#<data>`: a shared run. The link carries the design in its fragment; opening it runs the same simulation and shows whether the fingerprint matches the one recorded. "Open this design in the editor" loads it into the level.

## Accounts, saved progress and short links

These are optional. Without `DATABASE_URL` and `BETTER_AUTH_SECRET` the app runs with accounts turned off: progress stays in the browser (`localStorage`) and shared runs use the long link.

With them:

- `/es/login`: sign in with a link sent by email, or with GitHub if its keys are set. Without a Resend key, the sign-in link is printed to the server log.
- Progress (solved levels and the last design of each level) is saved to the account. The server runs the submission again before it stores a result, so a client cannot mark a level as solved.
- "Create link" stores the run and returns a short link, `/es/r/<id>`. The server verifies the fingerprint before it stores the run. Anyone can open the link; no account is needed.
- Each user gets a personal organization on first use (ADR-011). Progress and replays belong to the organization.

Local setup:

```
docker run -d --name strukt-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=strukt -p 54329:5432 postgres:17-alpine
cd apps/web
cp .env.example .env.local        # then fill BETTER_AUTH_SECRET: openssl rand -base64 32
node --env-file=.env.local scripts/migrate.mjs
```

`scripts/migrate.mjs` creates the Better Auth tables and the app tables (`org`, `org_member`, `progress`, `replay`). It is safe to run again.

Server code lives in `lib/server/` (`env.ts`, `db.ts`, `auth.ts`, `session.ts`) and `app/api/` (`auth`, `progress`, `replays`).

Not here yet: editing in the isometric view, payments, team organizations, and deleting an account from the interface.
