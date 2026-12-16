# apps/web

The web application (Next.js 15, App Router). How it fits with the rest: [docs/architecture.md](../../docs/architecture.md).

- `/es` and `/en`: signed out, the landing page (`components/landing/`): level 1 told as you scroll, in a 3D maquette, then the waiting-time curve, what there is to play and the Lab. Its figures are computed in `lib/landing-figures.ts` (level 1 run in the engine, the Lab's published results) and pinned by `test/landing.test.ts`. Signed in, the path (`components/LearningPath.tsx`, `lib/learning-path.ts`; 08, ADR-028): fourteen units, each its lesson, its level and the real outage that uses it, with the outage's own lesson first, then the three challenges and the AI proposals. The last four units, losing a zone, too many at once, messages that always fail and copies that only read, have no outage yet. The next step not done comes first; a lesson is done once seen to the end in this browser (`lib/lessons-seen.ts`), an exercise once solved. A link with the old filters goes to `/es/exercises`, and so does the old board's `#incident`.
- `/es/exercises`: the library of exercises (`components/Library.tsx`; 06, section 6): what to play next, progress, then every scenario in one table: the levels, then the real incidents (simplified models of failures that companies described in public, each with a link to its source), then the interview challenges (classic system design questions as designs that can be run), then the AI proposals (a design an AI assistant drew and explained, with a flaw to find by running it), and last the sandbox, five working designs with nothing to solve. Each row has its kind and number, its topics, its difficulty (none for a sandbox template), whether it is solved or started, its stars and how many attempts it had in this browser (`attemptCounts` in `lib/attempts.ts`). Four filters (kind, topic, difficulty, progress) live in the query of the address (`lib/library-filters.ts`), so a link opens the same list; the old board's `#incident` opens that kind. The topics and difficulty come from each scenario (ADR-007 amendment). No lesson is linked from it while the E-12 study runs. In a sandbox the player also edits the traffic and injects up to four faults; the faults travel in the replay. In every other scenario the traffic is fixed: a design that changes it is refused (`trafficChanged`). In a level whose zones go dark (`inZones`, level 11), the design card picks a component's zone among the level's own, with no "no zone", and a component outside them is refused with its name (`outsideZones`); while a zone is dark, its boxes say "Down".
- `/es/play/<id>`: a level. The starting design runs at once, so the first thing shown is the failure.
  - The case (`components/CaseView.tsx`, 07 section 3): an exercise whose scenario has a `case` opens with it the first time in this browser, in place of the workspace: the story in parts, what happened in order (with its time zone), the player's part, what the model simplifies and the source. "Start the exercise" opens the workspace and plays the run from its start; "Read the case" in the brief opens it again. Which cases were read is kept in localStorage (`lib/cases.ts`). The three incidents have one, told only from their public postmortems. The eleven levels and the three challenges have one each, about an invented local company (a set-lunch app on a promotion, a pharmacy in flu season, a shop on VAT-free day, a ticket seller on presale day, a money-transfer app running a zone drill), which says it is invented, names no real company and does not give away the fix; its timeline is in seconds of the run, and its figures are checked against the starting design's run. The E-12 study's level never shows one. An AI proposal (10, idea 13) tells an invented company's case too, and quotes what the assistant answered: a paragraph that is all a quotation is drawn as one. It says the answer was written for the exercise and quotes no product. The story itself is `components/CaseStory.tsx`. It opens the same way with or without an account.
  - On a phone (ADR-024 amendment, docs/10): one column with the canvas first, the design card under it when a box is picked, then the guide and the verdict; a wide design is drawn as a column (`toColumn` in `components/Play.tsx`, `lib/useNarrow.ts` shared with the lessons); undo, reset and Run fixed at the bottom.
  - Guide (`components/LevelGuide.tsx`, ADR-024): the first card beside the canvas. Four steps (see it fail, change the design, run it, result), what to do now and one button for it. Hints are in it, one at a time. Before the first run the player asks for in a visit, the guide asks where the design will break (docs/10, idea 7): the design's components, without the traffic's source, and "It passes", or "Run without predicting"; after the run it says what became of the prediction. Running from the header or the keyboard skips it. Solving gives stars by quality (ADR-024 amendment): one for passing, one for a cost close to the reference's, one for holding as much extra traffic as the reference, each with its reason, and "Without hints" or "With N hints" apart. The worker grades the design right after the verdict (`useSim` with `grade`); the server grades it again into `progress.grade`, and the best is kept. The E-12 study's level keeps its stars by hints. Then what to take away, and "Next", the next scenario in the library's order. The library shows the stars of solved levels. A sandbox has no guide.
  - Canvas (React Flow): components coloured by utilization, queue bars and call rates at the time cursor.
  - Editing: change a component's or a connection's properties, add components the level allows, connect by dragging between handles, remove.
  - Run: the submission is checked in a Web Worker with `@strukt/scenarios`. The verdict shows the objective checks, robustness and any limit the design breaks.
  - More tools: a folded section with the comparison, the share card, the design review, and the design file (export, import, keyboard shortcuts).
  - Our solution (`components/OurSolution.tsx`, 10 idea 4, ADR-007 amendment): once the exercise is solved, in this visit or before at its current version (progress `everPassed`), a "How we solved it" card under what the run said. Opened on request, it says what the reference changes in the starting design, one line per component or connection, with the settings of what it adds (`diffModels` in `@strukt/model`, `localizedSolution` in `@strukt/scenarios`), what both cost and hold when the run was graded, and "Compare it with yours", which opens More tools and compares the two. Not in a sandbox or the E-12 study.
  - How far it holds (`components/HowFar.tsx`, `lib/useStress.ts`, 10 idea 5): once a run passes, "Raise the traffic" climbs every traffic phase step by step up to five times (`stressTraffic` in `@strukt/report`, in its own worker), on the level's seed and faults, until the goal is missed, and tells where the design gave way at that step and why (`BreakLines`, the break card without its card); or that it held every step. Shown only while the design on screen is the one that passed, so a change starts it over. Not in the E-12 study.
  - Compare: the design on the canvas ("Yours") against the starting design ("Starting"), one the player pinned ("Reference") or, once solved, our solution ("Our solution"), on the same five variations of random arrivals (seeds). It shows which is better and what decided it, a table, the served requests of both over time, and the difference per variation. It runs in its own worker.
  - Design review: warnings found by reading the design, without running it (`findings` in `@strukt/report`). The player asks for them, because in a level they can give away part of the answer. Each one names the component or connection, gives its numbers, and selects it when clicked. After a run that broke, up to four findings about the component that gave way and its connections (for a worker, also the queue that feeds it) are shown in the break card, not folded away (`findingsAt`, `useBreakReview`); the load figures the diagnosis already measured and the shape of the design (`structure`) are left out there. Rules: load at the peak, headroom, retries that can exceed capacity, retries without backoff, without a budget or without jitter, timeouts shorter than the work, callers that give up first, queues and pauses that outlast a timeout, connections past a database's best point, a synchronous call to a worker, a growing backlog, a surge before scale-up, an empty cache, random routing to small servers, an outside service with neither a call limit nor a breaker, a database in one zone of a design spread over zones (said only when every database lives in that zone), a queue that delivers once to a consumer that depends on a failing service; and the shape: a single point of failure and a long synchronous chain.
  - Timeline and chart: requests arriving and served per second, with the measured window shaded.
  - Where it broke: after a run that fails (any run in a sandbox), a card names the first component that filled up (every slot busy for 3 s with its queue growing; a queue that comes and goes is not a break) or turned calls away, when, the fault that touched it, the connected ones that gave way after it (a caller whose calls started timing out "waited too long and retried", from the timeouts and retries engine 0.9.1 counts in every sample), and when requests started failing; then why, in figures from the same run: what reached the first component each second and what it served, its instances, the calls each serves at once and how long each call held a slot, its own work when the calls took clearly longer and what it waited on, the retries among its calls, the messages its queue handed out again after they failed (engine 0.9.2), a database's reads that went to its read replicas, and a gateway's rate limit (`diagnose`, `useDiagnosis`; not when a fault took it down); when nothing filled up, the first component whose calls timed out is where it broke; the 2D canvas draws the break up to the time on screen (the origin shakes once and pulses red, the components the cascade reached crack, a red wave runs once along each connection between two broken ones; with reduced motion only the colours stay); in the maquette the origin shakes, comes down and sheds seeded debris, the reached pieces crack on a red plate and a red pulse crosses each bridge between broken ones; after a run that fails the timeline plays the break again at 2x with both views centred on the origin ("Skip the replay of the break"; none with reduced motion); the chart marks the moment and a button moves the timeline there (`breakPoint` in `@strukt/report`, `lib/useBreakPoint.ts`). A shared replay shows it too. The E-12 study's level does not, so it stays as it was when the study began.
  - Attempts (`components/Attempts.tsx`, `lib/attempts.ts`, 06 section 3): every run the player asks for is a numbered attempt, with its design, what happened in one phrase (from the break point when there is one), whether the player predicted it when they did, and, once measured, its stars. The card lists them newest first and marks the one on screen; "Back to this one" puts that design on the canvas and runs it again without counting a new attempt. Kept in localStorage (`ductila.attempts.v1`), the latest 20 per level, only for the level's current version. Not in the E-12 study.
  - What is spare (`SpareNote` in `components/Results.tsx`, `surplus` in `@strukt/report`, 06 section 3): after a run that passes, the components no request reached and the ones whose busiest 100 ms sample used less than 10 % of their slots, each name selecting its component. Measured on the run on screen; the level's locked components are left out. Not in the E-12 study.
- `/es/learn`: every lesson in order, with the level or incident it ends in; linked from the footer and the path (ADR-023 amendment, 2026-12-07).
- `/es/learn/<id>`: a lesson (E-12, ADR-023); lessons 1 and 11 open without an account, the others with one (docs/09, section 8); a step of the path, and the landing page's main button opens lesson 1. Seen to the end, it is marked in this browser, and its end leads back to the path: lesson 1 is `/es/learn/why-apis-fall`, then `what-a-cache-does`, `why-outages-stay`, `what-a-queue-is-for`, `why-saying-no-helps`, `why-slow-hurts`, `why-scaling-lags`, `what-a-balancer-decides`, `why-a-queue-fills`, `why-incidents-compound`, lesson 15, `what-two-zones-are-for`, lesson 16, `why-more-connections-serve-less`, lesson 17, `a-message-that-always-fails`, and lesson 18, `what-a-replica-is-for`: one per level, each ending in it; then `what-happened-at-square`, `what-happened-at-heroku`, `what-happened-at-slack` and `what-happened-at-github`, one per incident, each ending in it. One step at a time beside a read-only canvas; the engine runs the scenes in a worker, and every number in the text comes from those runs (`lib/lessons/`, one file per lesson, pinned by `test/lessons.test.ts`). Each prediction waits for an answer before the scene shows what happens. `?v=city` opens the city version of lesson 1: the same script over a maquette (`components/lesson-city/`) that flattens into the diagram before the last question. Lessons 2 to 15 are in 2D only until the E-12 test decides. While a zone of the scene is dark, its boxes say "Down" (`downAt` in `lib/doc.ts`), as on a level's canvas.
- `/es/study/e12`: the E-12 study (ADR-025), reachable only by the link sent to participants, no account. Consent, experience and whether the person had used Ductila before (a yes leaves the session out of the criteria, ADR-025 amendment), then lesson 1 in the version the server assigns (balanced within each stratum), three comprehension questions, level 1 in the editor (saved nowhere as progress, can be left unsolved) and a preference between the two styles. Each part is saved by `/api/study`, which works out right and wrong and runs the level's design itself; the end gives a code to have the answers deleted. `node scripts/study.mjs report|csv|delete <CODE>` reads them (`deploy/README.md`, "The E-12 study").
- `/es/study/e12/results`: the study's answers on a page, read-only, only for accounts granted with `pnpm study grant <email>`; a 404 for anyone else (ADR-025).
- `/es/waitlist` (and `/en/waitlist`): the waitlist experiment (ADR-026, E-13), linked from nowhere and `noindex`. The server draws one of four messages per visit (`lib/waitlist.ts`, words in `lib/waitlist-text.ts`); `?m=` previews one without counting it, `?ref=` names where the link was shared. A visit is counted with no identifier; an email is kept only with the authorization ticked. `pnpm waitlist` reads the numbers on the server.
- `/es/play/<id>?ref=<place>`: an exercise link that says where it was shared (ADR-027). The visit, an account made with the form on the way in, the first run and the first pass are counted in `ref_step` with no identifier (`lib/refs.ts`, `POST /api/refs`); `pnpm refs` reads them on the server.

Run it from the repo root:

```
pnpm dev          # http://localhost:3000
pnpm build:web    # production build
```

  - Isometric view (three.js, orthographic camera): the same run drawn as a maquette, one piece per kind of component (`components/iso-pieces.ts`, built from the lesson city's kit). Floors are instances, lit windows are requests in progress, parcels on a queue's racks are messages waiting, figures on the bridges are calls, cracks follow recent saturation and close when it eases, a structure tilts after several seconds of sustained overload. While a run plays, each label is one line: the name, a use meter and the use, with the queue only when there is one; the whole card appears on hover, on the selected structure, with keyboard focus, and on any structure that is hot or down. The "Figures" button leaves only the names (a screen reader always gets the figures). No label covers another: one behind that would cover a label in front moves up until it is clear (`lib/declutter.ts`). Everything is derived from the samples at the time cursor, with no physics engine. It is also an editor: click a structure or a bridge to select it, drag a structure to move it, add components from the toolbar, and use "Connect" to join two structures. Dragging the ground turns the board (so does a sideways two-finger swipe on a touchpad); pinch or Ctrl + wheel zooms towards the pointer; the corner buttons turn, zoom and reset the view from the keyboard. Each structure's label is a button, so everything except dragging works from the keyboard.

- `/es/replay#<data>`: a shared run. The link carries the design in its fragment; opening it runs the same simulation and shows whether the fingerprint matches the one recorded. "Open this design in the editor" loads it into the level.

## Public pages and search engines

- Every content page (home, each level and incident, `/model`) has its own title and description in both languages, a canonical address, links to its translation (`hreflang`) and link-preview data. `lib/site.ts` builds them.
- `/es/model`: the public statement of scope. What the simulation represents well, what it simplifies and what it leaves out. Its text is in `lib/pages.ts`; keep it true when the engine changes.
- `/sitemap.xml` lists the content pages. `/robots.txt` closes everything until `ALLOW_INDEXING=1`; after that it opens the content and keeps accounts, the API, players and replays out.
- `ALLOW_INDEXING=1` is the launch switch. Without it every page answers `X-Robots-Tag: noindex` and carries a `noindex` tag.
- Sign-in and replay pages are never indexed: a replay is a visitor's own run. A stored replay still gets a link preview that names its level and says whether it held.
- `/` goes to the language the browser asks for, Spanish by default.

## Embeddable player (ADR-017)

A shared run can be shown inside any page:

```html
<script src="https://HOST/player.js" async></script>
<ductila-player replay="AbC123xyz0" lang="es"></ductila-player>
```

- `public/player.js` defines the `<ductila-player>` element. Attributes: `replay` (short id of a stored run) or `data` (the text after `#` in a replay link), `lang` (`es` or `en`), `height` in pixels, `licence`.
- The element opens a frame on `/embed/<lang>` or `/embed/<lang>/r/<id>`. The run happens there, in its own worker, on the engine version that made it. The host page shares nothing with the frame and cannot change what it shows.
- "Share this run" in a level gives the code to paste, under "Embed in a page".
- **Public mode**: a line names Ductila and opens the full replay page. This is the default.
- **Licensed mode**: with a licence key, on a domain listed for that key, the line is not shown (white label). Licences are set in `DUCTILA_EMBED_LICENCES`, a JSON list of `{ "key", "domains" }`; see `.env.example`. The domain is taken from the address of the embedding page, as the browser reports it for the frame's request. An unknown key, a domain that is not listed, or no reported address all give the public mode.
- Only `/embed/...` may be framed. Every other page answers `X-Frame-Options: DENY`.

Not built yet: private scenarios and the licensed library for licence holders, usage measurement, and an admin screen for licences.

## Accounts, saved progress and short links

These are optional. Without `DATABASE_URL` and `BETTER_AUTH_SECRET` the app runs with accounts turned off: progress stays in the browser (`localStorage`) and shared runs use the long link.

With them:

- `/es/register` and `/es/login`: an email and a password ([ADR-022](../../docs/adr/ADR-022-accounts-with-a-password.md)), or GitHub if its keys are set. There is no email provider yet, so no address check and no password reset. Sign-in attempts are rate limited, counted in the database.
- With accounts on, a level is played only by someone signed in. A visitor reads what the level is about and is asked to create an account; `?next=` brings them back to the level.
- Progress (solved levels and the last design of each level) is saved to the account. The server runs the submission again before it stores a result, so a client cannot mark a level as solved.
- A sample is played without an account (docs/09, option C and its section 8): lessons 1 and 11, level 1, Square 2017, challenge 1 and the monolith template (`lib/open.ts`). Signed out, any other lesson or exercise shows `components/Locked.tsx`, the way in, beside a drawn gate (`components/art/LockedArt.tsx`); the lists set the open items apart with a green edge and "Sin cuenta · Pruébalo", dim the locked ones behind a padlock (H104), and say how many open (`VisitorCard`). A level's next step and the lessons before it carry a padlock when they open with an account. Signed out, neither the top bar nor the footer has a "Ruta" link. Signed out, progress stays in the browser and each level is marked `local`; after a pass, `components/SaveCard.tsx` offers an account. Creating it, or signing in, sends every level marked `local` at once (`lib/progress.ts`); a level solved and then broken sends its passing design, from the attempts (`passingDesign` in `lib/attempts.ts`), before the last one. Signing out clears the browser's progress.
- "Create link" stores the run and returns a short link, `/es/r/<id>`. The server verifies the fingerprint before it stores the run. Anyone can open the link; no account is needed.
- Each user gets a personal organization on first use (ADR-011). Progress and replays belong to the organization.

Local setup:

```
docker run -d --name strukt-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=strukt -p 54329:5432 postgres:17-alpine
cd apps/web
cp .env.example .env.local        # then fill BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm migrate
```

`scripts/migrate.mjs` creates the Better Auth tables (including `rateLimit`) and the app tables (`org`, `org_member`, `progress`, `replay`, `event`). It is safe to run again. Every table is described in [docs/database.md](../../docs/database.md).

Server code lives in `lib/server/` (`env.ts`, `db.ts`, `auth.ts`, `session.ts`, `embed.ts`, `events.ts`, `stored.ts`) and `app/api/` (`auth`, `events`, `health`, `lab`, `progress`, `replays`); every route is described in [docs/api.md](../../docs/api.md).

## Tests of the API routes

The tests in `test/` call the route handlers directly against a real Postgres database, and create accounts through the real sign-up route. They need a database whose name ends in `_test`; the tests empty its tables.

```
docker exec strukt-pg psql -U postgres -c "create database strukt_test"     # once
TEST_DATABASE_URL=postgres://postgres:dev@localhost:54329/strukt_test pnpm test:api   # from the repo root
```

`pnpm ci:local` runs them with a database of its own ([ADR-021](../../docs/adr/ADR-021-checks-run-locally.md)).

## End-to-end tests

The tests in `e2e/` drive the production build in Chromium, Firefox and WebKit, with accounts on: the landing page, registering and signing in, solving a level, a refused design, comparing two designs, sharing a link and opening it as someone else, an incident, the isometric view, and signing in on two browsers to see progress follow the account. Each test fails on any console error.

```
TEST_DATABASE_URL=postgres://postgres:dev@localhost:54329/strukt_test pnpm test:e2e   # from the repo root
```

The command builds the app, creates the tables and starts the server on port 4311 (its log is `e2e/.server.log`). `pnpm ci:local` runs them in the three browsers.

## Deploying

Production runs this app as one Docker image, built from the repository's [`Dockerfile`](../../Dockerfile), with its own Postgres, on the owner's server behind the server's Traefik. A merge to `main` deploys nothing: `pnpm ship [commit]`, from the repository root, builds the image on the server, backs up the database, runs `scripts/migrate.mjs` and starts the app. The commands are in [deploy/README.md](../../deploy/README.md); the settings, runbooks and risks are in [docs/infrastructure.md](../../docs/infrastructure.md). Until 2026-12-05 production ran on Vercel with a Neon database.

On the server, accounts are always on: `deploy/deploy.sh` generates `BETTER_AUTH_SECRET` and Compose builds `DATABASE_URL`. After a deploy, open `/api/health`. It says whether accounts are on, whether the database answers and is migrated, and which ways to sign in are configured.

Search engines are kept out with an `X-Robots-Tag: noindex` header until `ALLOW_INDEXING=1` is set at the public launch. On the server the header is fixed when the image is built, so `deploy/deploy.sh` passes the variable to the build (runbook 8.6 in [docs/infrastructure.md](../../docs/infrastructure.md)).

Not here yet: payments and team organizations. An account deletes itself from its page (`/[locale]/account`, `DELETE /api/account`).

## Usage measurement (ADR-016)

Analytics is first-party and off until the visitor says yes. There is no third-party script and no analytics cookie.

- The schema is `lib/telemetry.ts`: three events (`comparisonRun`, `scenarioCompleted`, `replayShared`), each with a declared purpose. An event carries its name, the scenario id and a random id created in the browser at consent. Nothing else is stored: no design, email, account, IP address or user agent.
- Consent lives in the browser (`lib/consent.ts`). The banner asks once, with both answers equally visible. A browser that sends Global Privacy Control is not asked and is treated as a no, in the page and again on the server (`Sec-GPC`).
- `POST /api/events` stores one event; `DELETE /api/events` deletes everything stored under one random id (the "say no and delete my events" button on `/privacy`).
- Events are deleted after 365 days (`RETENTION_DAYS`).
- The privacy page (`/es/privacy`, `/en/privacy`) lists the events from the schema itself. Set `PRIVACY_CONTACT` to show a contact address there, and `PRIVACY_OWNER`, `PRIVACY_CITY`, `PRIVACY_ADDRESS` and `PRIVACY_PHONE` to name who is responsible for the data (Ley 1581). They live on the server, not in the repository. The page also says how a query and a claim are answered.

The north metric, comparisons run per week:

```sql
select date_trunc('week', created_at) as week, count(*) as comparisons, count(distinct anon_id) as browsers
from event where name = 'comparisonRun' group by 1 order by 1 desc;
```

## Editor: keyboard and files

- Undo and redo for every edit of the design (buttons, Ctrl/⌘ + Z, Ctrl/⌘ + Shift + Z). Quick edits of the same component are one step. Loading a saved design or a link starts a new history.
- Ctrl/⌘ + Enter runs from anywhere. Delete removes the selection (never the client or a locked component), Space plays or pauses the timeline, Esc clears the selection. Keys typed in a field stay in the field.
- "Export JSON" downloads the design in the model format, with the canvas positions. "Import JSON" loads such a file after validating it; a level's limits still apply when it runs.
