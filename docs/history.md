# History

How Ductila got from an idea to what is in this repository, with the decisions taken at each step.
The planning was written down as it happened, in Spanish ([planning.md](planning.md), documents
`00` to `05`, [ADR-001 to ADR-018](adr/README.md)); the build is in the commits and pull requests.
This page also serves as the changelog: incidents and their fixes are listed where they happened.

> Checked against commit `793b72f` (2026-12-04), pull requests #1 to #40 and the GitHub records of
> the workflow runs and commit statuses. Times are Colombia time (UTC−5), as in the commits, unless
> marked UTC. GitHub shows merge times in UTC, so pull requests merged after 19:00 here (#11 to
> #22, #39, #40) appear there a day later. The H16 entry was written from commit `0245b0b` on branch
> `h16/self-host`, before its pull request. When this page and the code disagree, the code is right.

```mermaid
timeline
    title Ductila, codename Strukt
    Before 2026-12 : A whitepaper and four strategy proposals, outside the repository
    2026-12-01 : Founder context : Phases A, B and C approved : Naming session and interview scripts
    2026-12-02 : Phases D and E approved with 18 ADRs : First commit, H0 experiments E-4, E-9, E-3 : Ductila chosen as the public name : H1 to H5 - engine, report, scenarios, web app, replays, accounts : H6 - first deploy on Vercel and Neon : H7 and H8 - compare, incidents, end-to-end tests, engine archive, embeddable player, public pages
    2026-12-03 : H9 - challenges, sandbox, telemetry, Strukt Lab v1, editor : H10 - engine 0.4.0 to 0.8.0 : H11 - engine 0.9.0, three browsers, link previews, the logo : GitHub Actions refused, checks moved to the owner's Mac : H12 starts - password sign-in and a board of levels
    2026-12-04 : H12 - the landing page : H13 - documentation and ADR-019 to ADR-022 : H16 - production moves to the owner's server (live 2026-12-05)
```

## Before the repository: the idea

The product started as two Word documents kept outside the repository: a whitepaper, "Análisis de
STRUKT", and four strategy proposals written with Gemini, ChatGPT, Grok and Claude. The idea: design
a software architecture, see it as a physical structure and load it until it bends or breaks. Phase
A turned both into a map of 29 modules, nine of them product lines (a sandbox, an academy, hiring
assessments, teams, institutions, live monitoring, an API and embed among them), and tags each with
the document it came from ([01-producto-completo.md](01-producto-completo.md), "Cómo leer este
documento").
Materials mapped to languages ("Python = madera") were part of the first idea
([00-contexto-fundador.md](00-contexto-fundador.md)).

## 2026-12-01: the founder's context and phases A to C

- **Context** ([00-contexto-fundador.md](00-contexto-fundador.md)). One senior full-stack developer
  working with Claude Code, eight hours a day or more, based in Medellín, self-funded, for a global
  English market and Latin America in Spanish. Development time is not a constraint: doing it right
  weighs more than doing it fast. Bilingual from day one is a founding decision.
- **The process.** Five phases, each approved before the next, and no code before phase D ended
  ([planning.md](planning.md), "Decisiones del fundador"). Decision DF-3 allowed throwaway
  prototypes in `experiments/` before that.
- **Phase A** ([01-producto-completo.md](01-producto-completo.md), approved 2026-12-01). The whole
  product described as if built: 29 modules.
- **Phase B** ([02-analisis-pros-contras.md](02-analisis-pros-contras.md), approved 2026-12-01).
  44 weaknesses in 12 dimensions (1 critical, 18 high, 21 medium, 4 low), each tied to one of five
  research reports in [research/](research/).
- **Phase C** ([03-soluciones.md](03-soluciones.md), approved 2026-12-01). A planned answer to each
  weakness: critical ones went from 1 to 0 and high ones from 18 to 1, which the founder accepted.
  The owner chose option (a) in the seven founder decisions DF-1 to DF-7, among them renaming before any
  public presence (DF-1) and Ductila's own engine after auditing Breakscale (DF-4).
- **Also that day.** Interview and survey scripts for the first wave
  ([guiones-entrevistas.md](experiments/guiones-entrevistas.md)) and a naming session that reviewed
  87 names ([naming.md](experiments/naming.md)).

## 2026-12-02, after midnight: phases D and E, and the first commit

- **Phase D** ([04-modelo-negocio.md](04-modelo-negocio.md), approved 2026-12-02). Six revenue lines
  on one engine and one scenario library. The first buyer is the mid-level or senior engineer who
  learns and practises (Academy); rules RD-1 to RD-6 say when that changes.
- **Phase E** ([05-mvp.md](05-mvp.md), approved 2026-12-02). The MVP for that buyer, derived
  backwards from the full product so nothing has to be rebuilt later. Its decisions that cannot be
  undone became ADR-001 to ADR-018; its build plan named milestones H0 (experiments) to H7 (launch).
- **The first commit**, `3d4e68d` at 00:29, holds all of the planning, the research and the ADRs.

## 2026-12-02, 00:40 to 07:05: the experiments (H0)

Pull request #1, merged at 07:05.

- **E-4, engine prototypes** ([E-4-resultados.md](experiments/E-4-resultados.md), `a7cc80e`). The
  same TypeScript gave the same fingerprint on 12 combinations of Node, Chromium, Firefox and WebKit
  on macOS arm64, Linux x86-64 and Linux arm64. Native `Math.exp` differed from the ported one on up
  to about 27,700 of 300,000 inputs, depending on the browser. Discrete events stayed within 1 to 4 %
  of Erlang C and ran at 2.3 to 4.6 million events per second in the browsers. ADR-002 was
  confirmed; ADR-005 was corrected: simulating one request in k raised the p99 by 16 % at k = 2, so
  that idea was dropped.
- **E-9, calibration against a real system** ([E-9-resultados.md](experiments/E-9-resultados.md),
  `dcdf3bc`). The prototype ranked four retry policies as three real Node processes did. The first
  round looked like a recovery that was the machine running out of TCP ports; the counters showed
  it, and the corrected round agreed with the engine.
- **E-3, isometric against 2D** ([E-3-protocolo.md](experiments/E-3-protocolo.md)). The prototype is
  in `experiments/e3-views`; the user test has not been run, so
  [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) is still proposed.
- **E-11, an audit of Breakscale** ([E-11-auditoria-breakscale.md](experiments/E-11-auditoria-breakscale.md)).
  Reading its code kept DF-4: an engine of our own.
- **The monorepo** (`4b32963`): `@strukt/detmath`, the model draft, an ESLint rule against
  implementation-defined math, and CI on Linux x64 and arm64, macOS and Windows.

## 2026-12-02, morning: a public name

The naming session had recommended Riostra, Tensegra or Stresia. Two more brand directions, Ductila
and Zarandea, were added to the brand personality proposals (`5fceeb1`, `aef2def`,
[artifacts/marca-personalidad.html](../artifacts/marca-personalidad.html)), and at 07:24 Ductila was
recorded as the provisional public name (`a4a07b9`). The app's tagline carries the idea: "Design
systems that bend without breaking" ([apps/web/lib/i18n.ts](../apps/web/lib/i18n.ts)). The record
keeps it provisional until a trademark search and the purchase of the domains
([planning.md](planning.md)); neither is in the repository. Strukt stays the codename, in the
repository name and the `@strukt/*` packages.

## 2026-12-02: the engine, the report and the scenarios (H1, H2)

- **H1, engine core** (#2, 09:50, `b049dbd`). Engine 0.1.0: nodes and edges sorted by id so key
  order never changes a run, an integer-microsecond clock, counter-based draws, bounded queues,
  timeouts with orphaned work, retries with backoff, jitter and budget. Tests against Erlang C and
  the four E-9 verdicts; `tools/golden` runs the pinned cases in three browsers.
- **H2** (#3 to #5, 10:14 to 10:39). Engine 0.2.0 with all ten component kinds, circuit breakers,
  autoscaling and injected faults (`ffdc4cb`); `@strukt/report` with objectives, A/B comparison on
  common random numbers and sensitivity (`f3b1369`); the open scenario format and five bilingual
  levels, each with a fairness test (`73cf24d`). The hosted macOS job was dropped: its runners were
  not assigned on three runs in a row and bill at ten times the Linux rate (`972ad14`).

## 2026-12-02: a playable app, replays and accounts (H3 to H5)

- **H3** (#6 to #8, 10:51 to 11:16). The Next.js app with `/en` and `/es`, the React Flow editor and
  the simulation in a Web Worker (`0e29328`); the isometric view drawn from the same samples, with no
  physics engine (`fe0223d`); levels 6 to 10 and engine 0.3.0 with calls made by a share of requests
  (`ab24ab5`).
- **H4** (#9, 11:26, `a17c09d`). Replays: an envelope with the design, the engine version and the
  fingerprint, carried in a link and verified by running it again.
- **H5** (#10, 18:30, `c39bb54`). Optional accounts with better-auth on Postgres, sign-in by email
  link or GitHub, progress saved per personal organisation, short replay links. The server runs a
  submission again before it stores a result.

## 2026-12-02, evening: the first deploy (H6)

- **Ready to deploy** (#11, 19:23, `f84b175`). The public address comes from Vercel, a production
  build no longer prints sign-in links to the log, `/api/health`, security headers, `noindex` until
  launch and `scripts/migrate.mjs`. The app went to one Vercel project with root `apps/web` and a
  Neon database; the Vercel link folder was ignored (`3c59f84`).
- **Incident: the health check on Neon** (#12, 19:34, `7f53fa2`). Neon adds a schema of its own with
  a table called `user`, so the check counted 5 tables and reported a migrated database as not
  migrated. It now counts the current schema only.
- **API tests and two bugs** (#13, 20:16, `bc7a6e4`). Tests that call the routes against a real
  database found that a user's first requests, arriving together, each created a personal
  organisation (now behind an advisory lock), and that a replay of a failing run could be stored as a
  pass because only the fingerprint was compared (now the verdict too). From this merge on, every
  merge to `main` carries a `Vercel` status: the GitHub connection deploys it.
- **Polish** (#14, 20:23). Component names in the player's language, and level 10 (version 2) with
  two windows: 30 % during the sale and 97 % after it.

## 2026-12-02, night: compare, incidents, the archive and the player (H7, H8)

- **H7** (#15 to #17, 20:28 to 20:53). Compare: design B against A on the same five seeds
  (`1507a94`). Three real incidents with their public sources: Square 2017, Heroku 2013, Slack 2021
  (`888b45d`). Twelve Playwright tests of the production build with accounts on (`f07e88c`).
- **H8** (#18 to #22, 21:17 to 23:42). Editing in the isometric view (`6a817f6`); the design review,
  13 rules that read a design without running it (`243b68a`); the engine archive, so a replay runs on
  the engine version that made it (`4563927`, [ADR-008](adr/ADR-008-replay-y-versionado.md)); the
  embeddable player, public with attribution or licensed by domain (`508064a`,
  [ADR-017](adr/ADR-017-embed-licenciable.md)); public pages, the scope page `/model`, a sitemap
  and the `ALLOW_INDEXING` launch switch (`db7f85d`).
- **Fix: engine 0.3.1** (`d677de2`). An autoscaled service started outside its minimum and maximum;
  its starting capacity is now clamped. It was the first engine update with the archive in place:
  replays recorded with 0.3.0 still verify.

## 2026-12-03, morning: the first release's content (H9)

- **Challenges and engine 0.3.2** (#23, 07:18, `e4697f2`). A URL shortener, a news feed whose cache
  restarts and a ticket sale complete the sixteen scenarios of the first release. Engine 0.3.2 draws
  a cache hit once per request: before, a retry turned a miss into a hit and hid what a cold cache
  does to the database behind it.
- **Sandbox** (#24, 09:43, `8c347c9`). Four working templates with editable traffic and up to four
  injected faults. Levels now refuse a design whose traffic differs from the starting one
  (`trafficChanged`): the interface never offered that edit, but a hand-made link could lower the
  traffic and pass.
- **Telemetry** (#25, 09:53, `5341f00`). Three first-party events stored only after a yes; Global
  Privacy Control is a no, in the page and on the server; deleted after 365 days
  ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)).
- **Strukt Lab v1** (#26, 10:36, `100b0bc`). Two experiments run on real Node processes in
  containers and on the engine: the saturation curve bends at 380 requests per second and failures
  start at 440 on both sides, and both agree on which retry policies recover.
- **Editor** (#27, 11:21, `e3bf2fb`). Undo and redo, keyboard shortcuts, designs as JSON files.

## 2026-12-03, midday: engine 0.4.0 to 0.8.0 (H10)

The design review gained structural notes: single points of failure and long synchronous chains
(#28, `51c16a5`). Then five engine versions in three hours, each frozen in the archive with its Lab
summaries recomputed: bulkheads and database contention, 0.4.0 (#29, `7c17417`); read replicas and a
connection limit, 0.5.0 (#30, `ac35b7b`), fields the format already had and the engine ignored;
message redelivery and poison messages, 0.6.0 (#31, `2128a6f`); instances that pause, 0.7.0 (#32,
`676effe`); zones, zone loss and partitions, 0.8.0 (#33, 15:18, `a159894`), which also fixed the
sandbox refusing a fault aimed at a component the player had added.

## 2026-12-03, afternoon: what the engine shows, and where it disagrees (H11)

- **Faults on the chart and run totals per component** (#34, `40639bc`).
- **Fix: engine 0.8.1** (#35, `ad5c002`). With least-connections balancing during a partition, an
  unreachable target always looked idle and got nearly all the traffic. Calls still waiting now
  count as load. A two-zone sandbox template came with it.
- **Engine 0.9.0 and a published disagreement** (#36, 16:04, `25c32be`). Databases follow the
  Universal Scalability Law (`coherency` next to `contention`). Strukt Lab's third experiment fitted
  the law to PostgreSQL 16 under pgbench with 1 to 64 clients: the engine follows the law within 1 %,
  but the law misses the database's bend by about 20 %, over the 15 % set beforehand. The result was
  published as it came out.
- **Three browsers for the end-to-end tests** (#37, 17:34). The 53 tests had run in Chromium only
  (`0483dbf`). On Linux CI machines without a graphics card, headless Firefox gave no WebGL, so the
  nine tests that open the isometric view failed; the Firefox job failed in the runs of 21:20 and
  21:34 UTC. Forcing WebGL on was not enough (`68e8675`), so Firefox runs with a window on Linux
  (`59eff54`).
- **Link preview pictures** for each level and stored run (#38, `c908aca`).
- **Fix: lost clicks in the isometric view** (#39, 19:08, `b52a55b`). Labels were rebuilt on every
  change, so a click between press and release could be lost. Seen as an intermittent WebKit failure:
  3 in 200 runs before, none after.
- **The logo** (#40, `c058c5e`). "The d that gives", chosen by the owner among three proposals
  ([brand/README.md](../brand/README.md)). The Outfit font downloaded at every build broke two CI
  builds that day, so its files moved into the repository (`de42860`).

## 2026-12-03, evening: the checks move to the owner's Mac

From 01:05 UTC on 2026-12-04 (20:05 here) every GitHub Actions job was refused before it started:
"recent account payments have failed or your spending limit needs to be increased". The last run
that passed had started at 23:49 UTC; the two after it failed in the web build. The owner decided
not to pay for minutes on a private repository. `185f412` (20:36) added `pnpm ci:local`, which
runs every check on the owner's Mac and in a Linux arm64 container and writes the commit status
`ci/local`; the workflow now runs only by hand. `xvfb-run` hung in the container before starting
the command, and the golden run needs no screen, so `c1f1f85` (21:06) dropped it. The first
`ci/local` status, on `c1f1f85`, reads "6 checks passed on macOS and Linux, 5 min". Pull request
#40 merged at 22:35 and Vercel deployed it at 22:36. The decision was recorded afterwards as
[ADR-021](adr/ADR-021-checks-run-locally.md).

## 2026-12-03 and 04: password sign-in, the board and the landing (H12)

- **Password sign-in and a board** (`cb9853d`, 23:00). The sign-in link by email never reached anyone
  in production, because there is no email provider. Accounts are now made with an email and a
  password, GitHub stays, sign-in attempts are rate limited in a new table `rateLimit`, and a level is
  played only by someone signed in. Signed in, the home page is a board of levels, with a new
  navigation bar and footer ([ADR-022](adr/ADR-022-accounts-with-a-password.md), recorded
  2026-12-04).
- **The landing page** (`d809a8c`, 00:12). Signed out, the home page tells level 1 as the page
  scrolls, in a 3D model, then the waiting-time curve, what there is to play and the Lab, including
  the experiment where the engine does not agree. Every figure is computed from the engine and the
  published Lab results and pinned by `apps/web/test/landing.test.ts`. The choice was added to the
  reversible defaults in [05-mvp.md](05-mvp.md), section 3.
- **State.** Branch `h12/home-auth`, not on GitHub when this page was checked. Production needs the
  `rateLimit` migration before it is deployed ([infrastructure.md](infrastructure.md), runbook 8.2).

## 2026-12-04: the documentation (H13)

The owner asked for the repository to follow the documentation standard of the owner's other repositories.
ADR-018 (open formats, proprietary engine) was never accepted and is superseded by
[ADR-019](adr/ADR-019-proprietary-license.md): a proprietary license for the whole repository.
[ADR-020](adr/ADR-020-documentation-in-the-repository.md) makes documentation part of the code; the
old planning index moved to [planning.md](planning.md). Branch `h13/docs`, not merged.

## 2026-12-04: production moves to the owner's server (H16)

Production leaves Vercel and Neon for the owner's server: a Hostinger VPS in the United States that
already runs the owner's other projects behind one Traefik. The web app becomes one Docker image that runs
`next start` ([Dockerfile](../Dockerfile)), next to its own Postgres 17 in a compose project
([deploy/compose.yml](../deploy/compose.yml)). Deploys stop being automatic: `pnpm ship` deploys a
commit from the owner's machine, and every deploy backs up the database before it migrates it. A
rollback ships an earlier commit; the images of the last three deploys stay on the server. The first
deploy copies the Neon database once ([deploy/README.md](../deploy/README.md)). The privacy page now
says the site and its database run on a server rented from Hostinger. The move ran on 2026-12-05,
pull request #45 ([infrastructure.md](infrastructure.md)): the first deploy (`3fbf542`, 00:12 UTC)
copied the Neon database (1 user, 1 account), the DNS record became an A record to the server, and
Traefik got a Let's Encrypt certificate. Vercel and Neon stay a week as a way back.

## Milestones at a glance

Branch numbers began with the plan in section 6 of [05-mvp.md](05-mvp.md) (H0 experiments, H1
foundations) and then became a running count: branches `h5` and `h6` hold accounts and the first
deploy, while the plan's H5 (billing) and H6 (closed beta) are not built. Dates are Colombia time.

| Milestone | Scope | State |
|---|---|---|
| H0 | Experiments E-4, E-9 and the E-3 prototype; monorepo, `detmath`, the model draft | merged, #1, 2026-12-02 |
| H1 | Engine core 0.1.0: integer clock, counter-based draws, timeouts, retries; golden runs in three browsers | merged, #2, 2026-12-02 |
| H2 | Engine 0.2.0 with ten component kinds; objectives, A/B comparison, sensitivity; scenario format and five levels | merged, #3 to #5, 2026-12-02 |
| H3 | Web app with the 2D editor and the engine in a worker; isometric view; levels 6 to 10 (engine 0.3.0) | merged, #6 to #8, 2026-12-02 |
| H4 | Replays in a link, verified by fingerprint | merged, #9, 2026-12-02 |
| H5 | Accounts, saved progress, short replay links | merged, #10, 2026-12-02 |
| H6 | First deploy on Vercel and Neon, health check fix, API tests, polish | merged, #11 to #14, 2026-12-02 |
| H7 | Compare, three real incidents, end-to-end tests | merged, #15 to #17, 2026-12-02 |
| H8 | Isometric editing, design review, engine archive (0.3.1), embeddable player, public pages | merged, #18 to #22, 2026-12-02 |
| H9 | Three challenges (engine 0.3.2), sandbox, telemetry, Strukt Lab v1, editor | merged, #23 to #27, 2026-12-03 |
| H10 | Structural design review; engine 0.4.0 to 0.8.0: bulkheads, contention, replicas, redelivery, pauses, zones | merged, #28 to #33, 2026-12-03 |
| H11 | Faults on the chart, engine 0.8.1 and 0.9.0 (USL), three browsers, link previews, the logo, local checks | merged, #34 to #40, 2026-12-03 |
| H12 | Password sign-in, an account to play, the board of levels, the landing page | on branch `h12/home-auth`, not merged |
| H13 | Documentation, ADR-019 to ADR-022, license | on branch `h13/docs`, not merged |
| H16 | Production on the owner's server: one Docker image behind Traefik, Postgres in a container, `pnpm ship`, backups | pull request #45; live on the server since 2026-12-05 |
| H21 | Lesson player and lesson 1 in 2D (E-12, ADR-023), reachable only by its link | merged, #50, 2026-12-05 |
| H22 | Lesson 1 in the city: the maquette, flattening into the diagram | merged, #51, 2026-12-05 |
| H23 | The level page as one thread: a guide with four steps, stars by hints, "Next", the comparison renamed (Starting and Yours) and folded with the other tools (ADR-024) | merged, #52, 2026-12-05 |
| H24 | The E-12 study in the product: consent, lesson 1 in a balanced version, three questions, level 1, a preference; anonymous; criteria as numbers and a report script (ADR-025). Fixes the city reading one tenth ahead | merged, #53, 2026-12-05 |
| H25 | Lesson 2, "What does a cache do?", in 2D only (ADR-023 amendment): a database that falls short, a cache that takes its load, the cold start; figures per lesson | merged, #54, 2026-12-05 |
| H26 | Lessons 3 and 4 in 2D (ADR-023 amendment): the outage that outlives a spike, and what a message queue is for | merged, #55, 2026-12-05 |
| H27 | No `X-Powered-By` header; the e2e allowance for WebKit's cut-short RSC prefetches accepts ids with a hyphen; the hydration error #418 seen once at H12 not reproduced in 30 stress runs and 39 eight-reload sweeps | merged, #56, 2026-12-05 |
| H28 | Local CI removes its throwaway Postgres with its data volume, which had been left behind on every run and filled the disk | merged, #57, 2026-12-05 |
| H29 | Lessons 5 and 6 in 2D (ADR-023 amendment): turning the excess away at the gateway, and a slow outside service with a timeout and a circuit breaker; lessons can carry engine faults | merged, #58, 2026-12-05 |
| H30 | Lessons 7 and 8 in 2D (ADR-023 amendment): the window before autoscaled instances arrive, and a load balancer that takes turns with a slow server; an autoscaled box shows its live instance count | merged, #59, 2026-12-05 |
| H31 | `lib/lessons.ts` split into one file per lesson, no change in behavior (ADR-023 amendment) | merged, #60, 2026-12-05 |
| H32 | Lessons 9 and 10 in 2D (ADR-023 amendment): a queue that fills while nothing fails on screen, and an incident with two causes; every level has its lesson | merged, #61, 2026-12-05 |
| H33 | Vercel and Neon deleted by the owner: the Vercel address fallbacks in `env.ts` and the one-time copy from Neon in `deploy.sh` removed, the first-setup runbook and the docs rewritten for one server | merged, #62, 2026-12-05 |
| H34 | Three lessons for the incidents in 2D (ADR-023 amendment): Square 2017, Heroku 2013 and Slack 2021, each told in a simplified model with the change that ended it, and ending in its incident | merged, #63, 2026-12-05 |
| H35 | E-12 ready to recruit: rehearsed in production with two sessions, then deleted; `pnpm study` reads the study from the owner's machine and its report says how many finished sessions are missing; [E-12-reclutamiento.md](experiments/E-12-reclutamiento.md) with the count (at least 10 people starting who finish), messages and the plan for each result | merged, #64, 2026-12-05 |
| H36 | A private page with the E-12 answers (ADR-025 amendment): `/es/study/e12/results`, for accounts in the new table `study_admin`, granted with `pnpm study grant <email>`; a 404 for anyone else | merged, #65, 2026-12-05 |
| H37 | An index of the lessons at `/es/learn` (ADR-023 amendment), not linked while E-12 runs: the lessons teach what the study measures, so the owner decided to link them when it ends | merged, #66, 2026-12-05 |
| H38 | The E-12 study's level offers only the 2D view, as the protocol says, before the isometric view takes the maquette style (ADR-025 amendment) | merged, #67, 2026-12-05 |
| H39 | The isometric view as the maquette chosen in E-12 (ADR-014 amendment): one piece per kind of component from the lesson city's kit, floors for instances, lit windows for requests in progress, parcels for messages waiting, bridges and walking figures for calls; a light board in both themes | merged, #68, 2026-12-05 |
| H40 | The maquette turns and zooms (ADR-014 amendments): drag the ground, a sideways two-finger swipe, pinch or Ctrl + wheel, and corner buttons for the keyboard; windows and cracks on both sides of each piece; labels back to one line with a use meter while a run plays, and a "Figures" button for names only | merged, #69, 2026-12-05 |
| H41 | Proposal [06-correr-como-intento.md](06-correr-como-intento.md) (Spanish): every "Run" as an attempt, a verdict with cost and margin against the reference, the break point, break animations in 2D and 3D, an exercise library; a fresh competitor check (Breakscale and others now grade by running the design); the owner's first decisions | merged, #70, 2026-12-05 |
| H42 | Market and differentiation research [research/F-mercado-y-diferenciacion.md](research/F-mercado-y-diferenciacion.md) (Spanish): direct simulators, interview prep, team and incident training, learner pain points, the Spanish-speaking market, comparable products; positioning options for the owner to decide | merged, #71, 2026-12-05 |
| H43 | Direction [07-rumbo.md](07-rumbo.md) (Spanish), decided by the owner: a Spanish-first architecture judge with English from the start, real incidents as star content, "the simplest design that holds"; what to stop claiming; "the case", a detailed story before each exercise (the owner's idea); a new build order; demand experiments in parallel | merged, #72, 2026-12-05 |
| H44 | Where a run broke (07, step 1): `breakPoint` in `@strukt/report` reads the samples for the first component that filled up or turned calls away, the fault that touched it and the connected ones that gave way after it; a card with the phrase, a mark on the chart and "Go to the break" on a level and on a shared replay, not on the E-12 study's level | merged, #73, 2026-12-05 |
| H45 | The case (07, step 2; the owner's idea): an optional `case` in each language of a scenario (story in parts, timeline with its time zone, the player's part, what the model simplifies), told for Square 2017, Heroku 2013 and Slack 2021 from their public postmortems only; the exercise opens with it the first time in a browser, "Read the case" brings it back; not on the E-12 study's level | merged #74 |
| H46 | The case is public: a signed-out visitor on an incident reads its whole case on the level's way in, instead of the brief alone, so each outage's story can be shared; reading it there marks it read, so the exercise opens on its workspace after the account is created | merged #75 |
| H47 | The waitlist (07, step 3; ADR-026, E-13): `/[locale]/waitlist`, linked from nowhere, draws one of four messages per visit, counts the visit with no identifier, and keeps an email only with an authorization (Ley 1581) and its version; `?m=` previews, `?ref=` names where the link was shared; the privacy page says what it keeps; `pnpm waitlist` reads the numbers and the criterion | merged #76 |
| H48 | Stars by quality (07, step 4, first part; ADR-024 amendment): one for passing, one for a cost at most 1.25 times the reference's, one for holding as much extra traffic as the reference; cost in capacity units counted in each level's own unit per kind, margin on a ladder of traffic steps; the server grades into `progress.grade`; hints shown apart; the E-12 level keeps stars by hints | merged #77 |
| H49 | The lessons' index shows that every lesson is open: the whole card opens it and says "Open the lesson"; before, only the city link of lesson 1 looked like a link, and the owner read the other lessons as locked | merged #78 |
| H50 | Attempts (07, step 4, second part; 06, section 3): every run the player asks for is a numbered attempt with its design, its outcome in one phrase ("It did not hold: API filled up at second 0.5", from the break point) and, when it passed, its stars; the list beside the canvas, newest first, puts any design back on the canvas without counting a new one; kept in this browser, 20 per level; not in the E-12 study | merged #79 |
| H51 | What is spare (07, step 4, third part; 06, section 3): a run that passes says which components no request reached and which used less than 10 % of their slots at their busiest, measured on the run (`surplus` in `@strukt/report`), each name selecting its component; locked components are left out, and the E-12 study shows nothing. Measured rather than read from the design, because a reading of each component's own work called the front service of six references idle | merged #80 |
| H52 | Engine 0.9.1 (07, step 5, first part; 06, section 4): every sample also counts the timeouts and retries of each component's own calls; the run itself and every fingerprint are unchanged, frozen as the eleventh version. The break point uses them: a caller whose calls start timing out after the origin is part of the cascade ("Login service waited too long and retried from second 10.4"), and when nothing fills up or turns calls away, the first component whose calls time out is where it broke | merged #81 |
| H53 | The break on the 2D canvas (07, step 5, second part; 06, section 5): from the moment each part broke, by the timeline's cursor, the origin shakes once and keeps pulsing red, each component the cascade reached cracks, and a red wave runs once along each connection between two broken components, from the one that broke first; a shared replay draws it too; with reduced motion only the colours stay | merged #82 |
| H54 | The collapse in the maquette and the replay of the break (07, step 5, third part; 06, section 5): the origin shakes, comes down and sheds debris seeded by its id, the pieces the cascade reached crack on a red plate, and a red pulse crosses each bridge between broken pieces; after a run that fails the timeline plays the break again at 2x, from a second before it, with both views centred on the origin, and it can be skipped; with reduced motion none of the movement and no replay | merged #83 |
| H55 | The library of exercises (07, step 6, first part; 06, section 6): the signed-in home page lists every scenario in one table, with its progress, topics, difficulty, stars and attempts in this browser, and four filters (kind, topic, difficulty, progress) kept in the address; scenarios carry `topics` and `difficulty` (ADR-007 amendment); a test admits only verified exercises: buying capacity alone fails or is refused, except in three named scenarios where capacity is the lesson; no lesson linked while E-12 runs | merged #84 |
| H56 | The cases of the ten levels and the three challenges (07, step 6, second part; 07, section 3): each opens with the situation of an invented local company, in Spanish and English: a set-lunch app on a promotion in Bogotá, a phone shop on launch day, a wallet on payday, a florist on Mother's Day, a bus-ticket platform before a holiday weekend, an enrolment portal, an events app on morning TV, a school-grades platform, a pharmacy in flu season, a shop on VAT-free day; for the challenges, a link shortener on a qualifier night, a news app on election night and a ticket seller on presale day. Each says it is invented and what the model simplifies, keeps the words of its fix out (a test per exercise), and tells figures checked against the starting design's run (the URL shortener's brief now says creating links gets slow, as the run shows, not that it stops working); the E-12 study's level still shows none | merged #85 |
| H57 | The judge test, E-14 (07, experiment 6; [experiments/E-14-prueba-del-juez.md](experiments/E-14-prueba-del-juez.md), Spanish): five to eight people who already write backend code solve levels 4, 6 and 8 with views alternated; what to ask before touching anything and after passing; thresholds approved by the owner (60 % of person-level pairs fixed without hints, the maquette counts only with 3 more pairs right than 2D); kept apart from E-12; a session sheet with no names; an AI part where a fresh agent per exercise gets only the exercise's text, run the same day: it passed all 16 exercises on the first attempt, 15 of them with three stars, and its explanations named the right cause in all 16, so passing does not prove understanding; [tools/judge-test/ai.mjs](../tools/judge-test/ai.mjs) writes the prompts and judges an answer, to repeat it with another model | merged, #86 |
| H58 | Shared exercise links name their place ([ADR-027](adr/ADR-027-shared-exercise-links.md); 07, experiment 3): a link to an exercise can end in `?ref=` and a place, and four steps are counted from it in `ref_step` with no identifier (the visit from outside the site, an account made with the form on the way in, the first run and the first pass); `safeNext` keeps `?ref=`; `pnpm refs` reads the counts with the signal (one place brings 100 accounts); the privacy page says so; the clips of experiment 3 link here instead of the waitlist | merged, #87 |
| H59 | Clips of the real incidents, E-15 (07, experiment 3; [experiments/E-15-clips-de-caidas.md](experiments/E-15-clips-de-caidas.md), Spanish): `tools/clips/record.mjs` records the starting design of Square, Heroku and Slack in the public player, frame by frame, vertical and horizontal, with the case's words over it and the break card in the site's words; Square's and Slack's are ready; Heroku's waits, because the break point marks every dyno fallen from the first second while its story is capacity to spare; the posts link to the exercise with `?ref=` (ADR-027); the signal is one place bringing 100 accounts; sample post texts; the fourth clip F asks for, a recent outage, waits for its exercise | merged, #88 |
| H60 | A saturation counts as a break only once it has held 3 s ([06, section 4](06-correr-como-intento.md#4-el-punto-de-quiebre), Spanish), or from its start when it ends in turning calls away or lasts to the end of the run: a server with one slot that fills up for a moment is waiting, not giving way. Heroku 2013's starting design has no break point any more (no card, no collapse; only its p99 fails), so its clip is ready; the URL shortener breaks at second 15, when the viral traffic arrives, not 11. A caller's call that timed out in a calm moment before the origin no longer hides the ones that time out in the cascade | merged, #89 |
| H61 | No label of the maquette covers another ([ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) amendment, Spanish): the labels in front, lower on the screen, keep their place, and one behind that would cover a label moves up until it is clear (`lib/declutter.ts`); each label's size is measured again only when its text changes. Seen in Heroku's maquette and clip, where the router's label hid dyno 2's | merged, #90 |
| H62 | The privacy page names who is responsible for the data, and the waitlist promises the paid plan ([ADR-026](adr/ADR-026-the-waitlist-experiment.md) amendment): a section "Quién es responsable de tus datos" with name, domicile, address, phone and email from `PRIVACY_OWNER`, `PRIVACY_CITY`, `PRIVACY_ADDRESS`, `PRIVACY_PHONE` and `PRIVACY_CONTACT`, set on the server and never in the public repository (Ley 1581); how a query (10 business days) and a claim (15) are answered, the Superintendencia de Industria y Comercio after that, and the date the policy applies from. The waitlist, whose promise (the library opening) was out of date since #84, now promises the paid plan with a founder's price; `CONSENT_VERSION` `waitlist-2026-12-07`; the list had no addresses | merged, #91 |
| H63 | GitHub 2026 is the fourth incident, the recent outage the fourth clip needs ([E-15](experiments/E-15-clips-de-caidas.md), Spanish): from GitHub's RCA of 17 August 2026, a new peak fills the mesh's sidecar, which did not grow with the load; the break goes from the sidecar to the gateway, and the clients' retries, 9 with no wait, multiply the calls to the token service. Growing the sidecar alone fails, and fewer retries alone fail; both pass 10 of 10. The case tells it in UTC, with what the team did and what the model simplifies. Scenarios accept `minProvisionUs` ([ADR-007](adr/ADR-007-formato-escenarios.md) amendment, Spanish): how long the platform takes to bring a new server, which the player does not choose; a shorter one is `provisionTooShort`. Without it, a 1 ms start-up solved the level without touching the retries. The landing page counts seventeen broken designs; the clip's script is in `tools/clips/scripts.mjs` | merged, #92 |
| H64 | The home page is a path ([08](08-ruta.md), Spanish; [ADR-028](adr/ADR-028-the-learning-path.md)): ten units, each a lesson, its level and the real outage that uses it with the outage's own lesson first, then the three challenges (`lib/learning-path.ts`, `components/LearningPath.tsx`). The next step not done comes first; a lesson seen to the end is marked in this browser (`lib/lessons-seen.ts`). The table of exercises moves to `/exercises`, and old links with filters go there. The menu is Path and Exercises; Lab and the model move to the footer, which links the lessons. A level names the lesson before it, an incident the lessons it uses, and so does the page a visitor sees; Next on a passed level opens the next step, which can be a lesson; a lesson's end leads back to the path; the landing page's main button opens lesson 1. The lessons are linked from now on: E-12 asks whether the person had used Ductila before and leaves a yes out of the criteria and the balance (`study_session.used_before`; ADR-023 and ADR-025 amendments) | merged, #93 |
| H65 | The level page puts what matters now first ([ADR-024](adr/ADR-024-level-flow-and-stars.md) amendment): the guide, then the verdict, where it broke and what is spare, then the design panel and the attempts; the brief and the source close the column, since the case told them before. A sandbox and the E-12 study's level keep the brief on top. In GitHub 2026 the load balancers with the gateway are one component, now called "Front door" ("Puerta de entrada"), so the break card reads "Puerta de entrada se llenó" instead of a plural name with a singular verb | merged #94 |
| H66 | Lesson 14, "What happened at GitHub in 2026?" (point 5 of [08](08-ruta.md)'s work order, Spanish; [ADR-023](adr/ADR-023-lessons-run-the-engine.md) amendment): the scenario's own model, where a new peak fills a mesh sidecar that does not grow while the token service has room to spare, and clients that retry nine times without waiting turn each request into ten. Growing the sidecar alone serves 0 %, retrying less alone serves 0 %, both serve 100 %; a test checks that the first and last designs are the scenario's start and solution. The path puts it before GitHub 2026 in unit 7: 31 steps, 14 lessons ([ADR-028](adr/ADR-028-the-learning-path.md) amendment) | merged #95 |
| H67 | Proposal [09-jugar-sin-cuenta.md](09-jugar-sin-cuenta.md) (Spanish): open the exercises without an account before the clips go out on 2026-12-09, offer the account after the first pass, upload the browser's progress when it is made; E-15's signal stays 100 accounts from one place. The owner chose C | merged #96 |
| H68 | Exercises are played without an account ([09](09-jugar-sin-cuenta.md) option C, Spanish; [ADR-022](adr/ADR-022-accounts-with-a-password.md) and [ADR-027](adr/ADR-027-shared-exercise-links.md) amendments): the level gate is gone and the case opens the exercise for anyone; after a pass signed out, a card under the verdict offers an account to keep the progress and the stars; creating the account or signing in sends every level played signed out at once, a passing design before the last one; signing out clears the browser's progress. The steps of a shared link are counted once per tab, so the run and the pass after the account are not counted twice | merged #97 |
| H69 | Proposal [10-que-mas-construir.md](10-que-mas-construir.md) (Spanish): what else to build, from the full vision, the market research, a review of the engine and the content, and a try on a phone. 24 ideas weighed by learning, reach, revenue, cost and risk; recommended order: playing on a phone, a diagnosis with figures and the review rules tied to the run, the reference after passing and how far a design holds, predicting before running; then the bank (an availability unit, levels for what the engine already does, an authoring tool, a first engine batch: optional calls, health checks, duplicate effects, latency between zones); revenue only with a signal. The owner approved the order | merged #98 |
| H70 | Playing on a phone, point 1 of [10](10-que-mas-construir.md)'s order (Spanish; [ADR-024](adr/ADR-024-level-flow-and-stars.md) amendment): on one column the canvas comes first, the design card follows it when a box is picked (and scrolls into view), then the guide, the verdict and the break, then the chart; on a phone a wide design is drawn as a column, as the lessons already did, the components to add scroll in one row, undo, reset and Run stay at the bottom of the screen, and the consent notice is smaller. A computer's page does not change | merged #99 |
| H71 | Why it broke, in figures, the first half of point 2 of [10](10-que-mas-construir.md)'s order (Spanish): under where a failed run broke, one sentence from the same run's samples says what reached the first component each second and what it served, its instances, the calls each serves at once and how long each call held a slot; its own work when the calls took clearly longer, and the component it waited on when that wait took most of the time; the retries among what reached it, when they come from callers that retry only towards it; a gateway's rate limit. Not said when the component was down or cut off by a fault, or when only timeouts broke the run. Checked against every exercise's starting design (`diagnose` in `packages/report`) | merged #100 |
| H72 | The design review at the break, the second half of point 2 of [10](10-que-mas-construir.md)'s order (Spanish): after a run that broke, up to four findings about the component that gave way and its connections are shown in the break card, not folded away (`findingsAt` in `packages/report`); the load figures the diagnosis already measured, and the shape of the design, are left out there. Four new rules: retries without jitter, an outside service with neither a call limit nor a circuit breaker (the slow dependency's cause can now be read from its design), a database in one zone of a design spread over zones, and a queue that delivers once to a consumer that depends on a failing outside service | merged #101 |
| H73 | Our solution after solving, the first half of point 3 of [10](10-que-mas-construir.md)'s order (Spanish; question 2 answered yes; [ADR-007](adr/ADR-007-formato-escenarios.md) amendment): once an exercise is solved, in this visit or before at its current version, a "How we solved it" card, opened on request, says what the reference changes in the starting design, component by component and connection by connection with its settings (`diffModels` in `packages/model`), what both cost and hold when the run was graded, and compares the two on the same traffic in the existing comparison, which gains "Against our solution". Spanish names for the components references add. Not in a sandbox or the E-12 study | merged #102 |
| H74 | How far it holds, the second half of point 3 of [10](10-que-mas-construir.md)'s order (Spanish): once a run passes, "How far does it hold?" raises every traffic phase step by step (the margin's ladder 1.1, 1.25, 1.5, 2, then 2.5, 3, 4, 5; `stressTraffic` in `packages/report`), on the level's own seed and faults, until the goal is missed, and tells where the design gave way at that step and why, as the break card does (`BreakLines`). It runs in its own worker; a changed design starts the card over. Not in the E-12 study | merged #103 |
| H75 | Predict before running, point 4 of [10](10-que-mas-construir.md)'s order (Spanish; question 3 answered: it can be skipped; [ADR-024](adr/ADR-024-level-flow-and-stars.md) amendment): before the first run the player asks for in a visit, the guide asks where the design will break, with its components (not the traffic's source) and "It passes" as choices, and "Run without predicting" beside them. After the run the guide says what became of the prediction against where the run broke first, and the attempt keeps whether it was right. Running from the header, or with the keyboard, skips it; it is asked once per visit. Not in a sandbox or the E-12 study | merged #104 |
| H76 | The availability unit, the start of point 5 of [10](10-que-mas-construir.md)'s order (Spanish; idea 9; [ADR-007](adr/ADR-007-formato-escenarios.md), [ADR-023](adr/ADR-023-lessons-run-the-engine.md) and [ADR-028](adr/ADR-028-the-learning-path.md) amendments): level 11, "One zone goes dark", where a money-transfer app runs a drill that switches off zone A and then zone B, and the only database lives in zone A; it passes when each zone carries on alone, with its own database and room for all the traffic. A new constraint, `inZones`, keeps components in the level's own zones, so moving the database out of every zone or into a new one is refused. Lesson 15, "What are two zones for?" (0 %, 66 %, 100 %), and unit 11 on the path: 33 steps, 15 lessons, 18 exercises. A dark zone's boxes say "Down" on the canvas; the break card says the planned fault took the zone down; a refusal names the component; the single-zone database rule speaks only when every database lives in that zone | merged #105 |
| H77 | The connection-limit level, the first of idea 10 in point 5 of [10](10-que-mas-construir.md)'s order (Spanish; [ADR-023](adr/ADR-023-lessons-run-the-engine.md) and [ADR-028](adr/ADR-028-the-learning-path.md) amendments): level 12, "More connections, fewer answers", where an invented health insurer opens the day's appointments at 7 in the morning and its database, allowed 100 queries at once, is past its best point: a ten-second peak leaves it stuck at 100 slow queries, serving less than a normal second brings, long after the peak. It passes when the database serves fewer queries at once (16 to 30) and the rest wait in its queue; more database instances, more API instances or shorter timeouts do not pass, and there is no room for a cache. Lesson 16, "Why do more connections serve less?" (89 % after the peak with 80 at once, 100 % with 16), and unit 12 on the path: 35 steps, 16 lessons, 19 exercises. The design review's note on a database past its best point gives whole requests per second (it said 938.6). No change to the engine or the scenario format | merged #106 |
| H78 | Dead letters, the second level of idea 10 in point 5 of [10](10-que-mas-construir.md)'s order (Spanish; Diego chose it on 2026-12-07 knowing it needed the engine; [ADR-007](adr/ADR-007-formato-escenarios.md), [ADR-023](adr/ADR-023-lessons-run-the-engine.md) and [ADR-028](adr/ADR-028-the-learning-path.md) amendments). Engine 0.9.2 counts what 0.9.1 did not: a queue's messages thrown away and kept nowhere (`lost`: the only delivery failed, or the queue was down when a failed one came back), and in every sample the messages a queue handed out again; nothing is drawn or scheduled differently, every fingerprint is the same, it is frozen as the twelfth version, and the Lab's results are recomputed with the same figures. Scenarios gain `maxLostAt` (no message thrown away), `maxCapacity` also limits a queue's size, and in a level what the world does (an outside service's error rate, a queue's share of poison) is refused when changed, like the traffic (`givenChanged`). Level 13, "The invoice that never goes through": an invented point-of-sale app in Medellín queues every sale's electronic invoice for the DIAN; 1 in 20 has a wrong tax ID and the queue hands each out up to 100 times, so the bad ones take the sender and the queue fills; one delivery throws good invoices away; 2 to 20 deliveries pass, with the bad ones kept as dead letters. Lesson 17, "What do you do with a message that always fails?" (full at second 21 with 50 deliveries, 690 thrown away with one, nothing lost with 3), and unit 13 on the path: 37 steps, 17 lessons, 20 exercises. The break card says how many messages were coming back after failing, and its review includes what the design review says of the queue that feeds a worker; the verdict names the component of a rejected-or-lost check | merged #107 |
| H79 | Read replicas, the third level of point 5 in [10](10-que-mas-construir.md)'s order (Spanish; the engine already simulates them and nobody taught them; [ADR-007](adr/ADR-007-formato-escenarios.md), [ADR-023](adr/ADR-023-lessons-run-the-engine.md) and [ADR-028](adr/ADR-028-the-learning-path.md) amendments). Level 14, "Everyone looking for a seat": an invented intercity bus ticket app in Bogotá, the Friday before a holiday weekend; 9 in 10 requests are searches and the database, already on the largest machine (10 queries at once), serves half of a 2,000-a-second rush. One read replica is not enough, 2 to 4 pass; a bigger main copy is over the level's limit and a cache would need a fourth component. Lesson 18, "What is a read replica for?" (67 % served at the peak with none, 77 % with one, all with two; replicas do not help with writes), and unit 14 on the path: 39 steps, 18 lessons, 21 exercises. What a level gives is now refused when changed for every component, not only outside services and queues: how long its own work takes, a database's contention, coherency and share of reads, also when the component is turned into another kind (making a component faster passed levels 1, 7, 9 and 12 and Slack 2021; a database with no contention passed level 12). The break card tells a database's reads that went to its read replicas, with the main copy's instances apart, and the diagram shows a database's replicas on its box. No change to the engine or the scenario format | merged #108 |
| H80 | A level keeps the work it starts with ([ADR-007](adr/ADR-007-formato-escenarios.md) amendment, Spanish). Taking a call away passed live exercises: a client with its connection removed calls nothing and every request "succeeds" (level 1), an API that no longer asks its database passed levels 2, 3 and 5, a payment never asked for passed level 6, a redirect that no longer looks the link up passed the URL shortener, and level 6 also passed with 1 payment in 100 calling the provider instead of 1 in 5. Now, in a level, a starting component cannot be taken out (`nodeRemoved`), and every starting call must still reach where it went, directly, through new components, or to a copy of the same kind that the world treats the same while the original is still reached (`callRemoved`): a cache or a queue in between is fine, and so is level 11's second database. The share of requests that makes a call is part of what the world gives (`givenChanged`), also when the call is made again between the same components; a new call is made by every request. A design the engine cannot run (a queue nobody reads) is now a model issue instead of an exception in `checkSubmission`. No change to the engine, the scenario format or any reference solution | merged #109 |
| H81 | The scenario audit, the first half of point 6 in [10](10-que-mas-construir.md)'s order (idea 15, the tool for writing exercises; Diego chose it on 2026-12-08 over a bulkhead level without optional calls or a CDN level that needed the format to change). `auditScenario` in `packages/scenarios` and `pnpm scenario:audit [id or file] [--verbose]` say whether a scenario is ready to ship: the start fails and our solution passes; the usual tricks are aimed at its starting design and must fail (a faster component, a call or a component taken away, the same work under another kind, fewer requests making a call, a kinder world, less traffic, more capacity than the level allows: the tricks that passed live exercises until H79 and H80); and every second its case's timeline names is a moment of the run (a change of traffic, a fault and its end, a cache warm again, the start of a checked window, the break and what gave way after it, the first rejection) or a second when it is failing, with the same seconds in both languages. It prints the start's figures for the case: what is served, what each component turned away, lost or kept. Run on main without H80, it finds exactly H80's holes; with it, the 26 scenarios are ready. A test runs it on the library in `pnpm check`. The internal page comes next | merged #110 |
| H82 | The internal audit page, the second half of point 6 in [10](10-que-mas-construir.md)'s order. `/[locale]/internal/audit` (`AuditView`, `useAudit`, an `audit` message in the worker) runs H81's audit on a library scenario or on one pasted as JSON before it is in the library, and shows its problems, the usual tricks and what refused each one, the case's seconds against the run, the start's figures, and the start against our solution on the same traffic (the comparison's chart). In English, like `pnpm scenario:audit`. Open in development; on a production server a 404 unless `DUCTILA_INTERNAL_TOOLS=1`, which compose.yml does not pass; `noindex` and linked from nowhere. On the way: comparing two designs in level 11 (zone-loss) failed, because the worker kept only the component a fault was aimed at and dropped the zone; `engineFaults` in `packages/scenarios` now gives the engine every fault with its target, for the judge, the stars, the audit, the comparison and "How far it holds" | merged #111 |

## Where the old things are

| What | Where |
|---|---|
| The whitepaper and the four strategy proposals | Word documents kept by the owner; not in the repository |
| The planning index (the README until H13) | [planning.md](planning.md), without its private links |
| Planning phases A to E | [00](00-contexto-fundador.md) to [05](05-mvp.md), in Spanish |
| Research behind phase B | [research/](research/) |
| Experiment reports, interview scripts, naming session | [experiments/](experiments/) |
| HTML twins of the planning documents and two experiment documents | [artifacts/](../artifacts/) |
| Brand personality proposals and the three logo proposals | [artifacts/marca-personalidad.html](../artifacts/marca-personalidad.html), [brand/options/](../brand/options/) |
| Throwaway prototypes of E-3, E-4 and E-9, with raw results | [experiments/](../experiments/) |
| The workflow that ran on GitHub Actions until 2026-12-03 | [.github/workflows/ci.yml](../.github/workflows/ci.yml), by hand only; [e4-determinism.yml](../.github/workflows/e4-determinism.yml) for the E-4 prototype |
| Every published engine since 0.3.0 | [packages/engine-archive/versions](../packages/engine-archive/versions); 0.1.0 and 0.2.0 came before replays and were never frozen |
| The branches of merged milestones | `origin/hNN/*` on GitHub |
| H83 | Engine 0.10.0, the first batch of idea 11 (point 7 in [10](10-que-mas-construir.md)'s order; Diego asked on 2026-12-08 for a large block over several points, merged and deployed as each part is ready; [ADR-006](adr/ADR-006-formato-modelo.md) and [ADR-007](adr/ADR-007-formato-escenarios.md) amendments). Four things the engine did not simulate, each off unless a model asks for it, so every model that uses none of them gives the same run as on 0.9.2 (every pinned fingerprint is the same, and the Lab's results are recomputed with the same figures): an optional call (`edges.*.optional`: when it fails, after its retries, the caller goes on without it and the request counts as degraded; `degraded` per window and per run, `fallbacks` per component); side effects (`sideEffect` on a service, worker, database or outside service: done again for the same request, it counts as a `duplicate`, unless the call carries an idempotency key, `edges.*.idempotencyKey`: then it is done once and a repeat whose effect is done is answered at once, `deduplicated`); health checks on a balancer (`healthCheckUs`: a target that is down or out of reach leaves the rotation at the next check, and comes back at the first check that finds it); and network time (`edges.*.latencyUs`, and `network.acrossZonesUs` and `acrossRegionsUs` between groups), each way, against the caller's timeout. A twelfth pinned case uses all four; it is frozen as the thirteenth version. In a level an optional call is refused unless the scenario names it in `constraints.optionalCalls` (`optionalNotAllowed`: answering without the payment of level 6 would pass it), and a call's network time, the time between groups and a component's side effect are what the level gives (`givenChanged`); the audit adds the `optional` trick. Nothing in the library changes its result; the interface for the new fields and the levels they open come next | merged #112 (with #113) |
| H84 | The interface for engine 0.10.0 (point 7 in [10](10-que-mas-construir.md)'s order). The inspector edits what the engine now simulates: on a call, whether it is optional (not on a client's, a balancer's or a queue's call, where it has no effect), whether it carries an idempotency key, and its network time each way; on a balancer, how often it checks its targets; on a service, worker, database or outside service, whether its work has a side effect. The canvas draws an optional call dashed and labels a call with what it carries ("optional · key · +35 ms"), and a component with its side effect or its health checks. The verdict says how many requests were served without an optional call, and a component's totals show its fallbacks, its duplicates and the repeats answered from their key. Two design review rules: `retryWithoutKey` (risk: a call repeated, by retries or by a queue's redeliveries, to a component with a side effect and no key) and `balancerWithoutHealthChecks` (note: a balancer that sends to targets in two or more zones or regions without checking them) | merged #113 |
| H85 | Graceful degradation (point 7 in [10](10-que-mas-construir.md)'s order), with what engine 0.10.0 simulates. Level 15, "The page that waits for suggestions": a product page waits for a suggestions service and a catalog; from second 10 to 30 the suggestions take twenty times longer, the page fills with visits waiting for them and turns away about 7,600. The page is at its limit of 100 slots, the suggestions are another team's, and the level names the call to the suggestions as the only one that may be optional (`optionalCalls`). Making it optional alone does not pass, because the page still waits 1.5 s; optional with a short wait does (99.9 % served, 52 % without suggestions), and so does a bulkhead on top of an optional call. A new objective, `maxDegradedRatio`, caps the share of answers served without an optional call (0.6 here), so cutting the call almost always does not pass either. Lesson 19, "What can a page do without?", compares three designs in the same slowness: waiting, optional with the same long wait (it still fills), and optional with a short wait. Unit 15 on the path: 16 units, 41 steps | merged #113 |
| H86 | A hole in the judge, found while designing the double charge level: making a sync call of the starting design async passed 19 of the 21 live exercises, level 1 among them. A client that does not wait for its answer counts every request as served; an API that hands its read off answers before it has the data. In a level, a call the caller waited for at the start is still waited for (`callNotWaited`): its callee, or a new copy of the same kind that the world treats the same, is still reached through sync calls, and a queue in between does not count, since it answers when it takes the message. A copy the caller already waited for at the start does not count either: a balancer that stops waiting for one target sends everything to the others. A level names the calls that may stop being waited for in `constraints.asyncCalls`: the email of levels 4 and 10. The audit adds the trap `async`. No reference solution changes its result | merged #113 |
| H87 | The double charge (point 7 in [10](10-que-mas-construir.md)'s order), with what engine 0.10.0 counts. Level 16, "Charged twice": a food delivery app pays for every order through a checkout that asks a payment provider to charge the card; the app waits 2 s and tries again up to twice. From second 10 to 25 the provider takes four times longer, answers come after the app has stopped waiting, and the provider charges again: 98.5 % of the orders are served and there are about 550 charges too many. The app and the provider are locked and no component fits. An idempotency key on the call to the provider passes (0 charges too many); turning the retries off is not the player's to do, and would lose orders. A new objective, `maxDuplicates`, caps the side effects done twice (0 here). A locked client now keeps its timeout and retries on its own calls too (`lockedNodeChanged`), and the audit adds the trap `calmerClient`. The review rule `retryWithoutKey` now also sees retries further up: a client that tries a request again makes every call after it again. Lesson 20, "Why does a retry charge twice?", compares the app's retries, no retries (84 % served) and retries with a key (98 %, no charge twice). Unit 16 on the path: 17 units, 43 steps. The reference shown after solving names the new settings (optional call, idempotency key, network time, health checks, side effect) instead of their field names | merged #114 |
| H88 | Losing a region (point 7 in [10](10-que-mas-construir.md)'s order), with the health checks of engine 0.10.0. Level 17, "The balancer that never looked": a global balancer takes turns between two regions, São Paulo and Virginia, each with its own database and room for all the traffic. In a drill each region is cut off the network in turn (a partition, from second 12.5 to 27.5 and from 37.5 to 52.5); the balancer keeps sending every other search to the region it cannot reach, and 74.9 % is served. Health checks every second pass (99.1 %), every two seconds too (98.2 %), every three or five do not; the objective is 98 %. Sending everything to one region fails when that one is cut off, and so does moving components, since everything that does work stays in the level's regions (`inZones`). A balancer that sends to the target with the fewest calls in progress also passes if it waits long enough for each call, because the calls that hang count as load: the level's takeaway says so. Lesson 21, "What does a balancer check?", compares no checks (1,210 failures while São Paulo is cut off for 12 s), checks every 5 s (454) and every second (45); it asks what a balancer that never checks does when São Paulo is cut off (about half fails), and whether checks take out a slow server (no). Unit 17 on the path: 18 units, 45 steps. The messages about zones now say "zones or regions" | merged #114 |
| H89 | Deleting an account (idea 24 in [10](10-que-mas-construir.md), hygiene). The account menu links to a new page, "Your account", which says what the account keeps and what deleting it takes: the email and the sign-in methods, the progress and the design of every exercise, the stored replays (their links stop working). The button waits until the account's own email is typed. `DELETE /api/account` checks the origin, the session and the email, signs the session out, and in one transaction deletes the personal organization (progress and replays by cascade), the account's rows elsewhere, its memberships and the user (sessions, sign-in methods and study permission by cascade); the answer clears the session cookie, and the page clears the browser's progress. The privacy page says it can be done from there. Before, deleting an account had to be asked for by email | merged #114 |
| H90 | How we know the engine does not make things up (idea 23 in [10](10-que-mas-construir.md), hygiene). A new section on the Lab page, "The engine against the formulas": for four simple systems queueing theory has exact answers, and the engine, which draws each arrival and service time instead of using them, is run on each with three seeds of 300 simulated seconds. Ten slots with a random service time (M/M/c, Erlang C: the mean wait at 70 % to 95 % load), one slot with a fixed service time (M/D/1, Pollaczek-Khinchine), ten slots with room for ten in the queue (M/M/c/K: the share turned away, up to 120 % load) and Little's law (requests in the system against arrivals times the time each stays). The limit, set before running it, is 5 %; the largest difference is 1.9 % (M/D/1 at 90 %). The page says what it does not show: retries, timeouts and what comes after a peak have no such formula, which is what the experiments on a real system are for. `packages/lab/src/theory.ts`, published as `results/theory.json` and at `/api/lab/theory`; `analyze.ts` recomputes it, and a test fails if the engine no longer gives it | merged #114 |
| H91 | Every page a visitor can open on its own is in the bar at the top (Diego asked on 2026-12-08: "todas esas rutas que tenemos escondidas, las quiero en el navbar"; this changes [08](08-ruta.md), section 4, which had put Lab and the model in the footer). The bar reads Path, Lessons, Exercises, Lab, The model; a lesson marks Lessons, a level marks Exercises. Signed out, it needs about 800 px in either language, so it folds into the menu below 860 px instead of 760. The landing, which has its own bar, links the same four pages in place of its section anchors (the reading line and the dark turn stay), and below 1040 px, where those links did not fit and were simply hidden, a menu button opens them with the way in. The landing's footer gains the lessons and the exercises. Not linked, on purpose: the waitlist (an experiment linked from nowhere, [ADR-026](adr/ADR-026-the-waitlist-experiment.md)), the study sessions (by invitation), a replay (opened from its link), the internal audit (off in production), and the embed | merged #115 |
| H92 | The levels' isometric view in every lesson (Diego asked on 2026-12-08: most lessons had no isometric option; [ADR-023](adr/ADR-023-lessons-run-the-engine.md) amendment). Every step on the diagram offers "2D" and "Isométrica", as a level does, and the maquette shows the step's design and run at the same tick. 2D is the default, and the choice is kept in the browser for the next lesson. A short legend, folded, says how to read it. Not offered over lesson 1's city, where the browser cannot draw it, or in the E-12 study, whose lesson compares the diagram with the city; tests check all three. The city stays on lesson 1 only | merged #116 |
| H93 | The maquette's own words in the lessons (Diego asked on 2026-12-08; [ADR-023](adr/ADR-023-lessons-run-the-engine.md) amendment). Under the isometric maquette, once a step stands still, a line says what it shows of the step's components, read from the same run with the drawing's own thresholds (`lib/iso-read.ts`, which `IsoView` now uses too): windows, floors, cracks and a lean, a queue's racks, a zone that is down. Lesson 1's client step gets its own words over the maquette (`iso`), as it has for the city. A test reads every step of every lesson in both languages | merged #117 |
| H94 | The lesson as a stage, and the maquette by default (Diego asked on 2026-12-08: "quiero que por defecto sea isométrico todo", and the maquettes were too small with the footer taking the screen; [ADR-023](adr/ADR-023-lessons-run-the-engine.md) and [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) amendments). Levels and lessons open on the isometric view; one choice for the whole site, kept in the browser (`lib/view-pref.ts`); the E-12 study, lesson 1's city and a browser without WebGL stay on 2D. Of three layouts Diego chose the stage: the scene fills the window below the bar beside a step panel whose buttons stay at its foot, the footer waits, and on a phone the scene comes first. The study keeps its page. The e2e tests start with 2D chosen; new ones test the default, the stage and the phone | merged #118 |
| H95 | Back to 2D by default (Diego decided on 2026-12-08, after seeing the stage: "ahora con la nueva vista, me parece mejor que el 2D esté por defecto"; [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) amendment). Levels and lessons open on the 2D diagram; the one choice for the whole site stays, so whoever picks the maquette keeps it. The lesson stays a stage. The e2e browsers no longer start with 2D chosen; the tests of the default check 2D, the switch and the kept choice | merged [#119](https://github.com/diegowritescode/ductila/pull/119) |
| H96 | The level guide follows the view (Diego asked on 2026-12-09: "ajusta los textos de la guía de niveles"; [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) amendment). Two steps of the guide point at the drawing: "see it fail" said a box in red cannot keep up on the canvas, and "change the design" said to click a component and add one from the bar above the canvas. On the maquette they now say a building with red windows is full and the chart is under the maquette, and to click a structure or a bridge, add a component from the bar above the maquette, and use Connect to join two structures. The 2D words stay as they were, so the E-12 study, which is always 2D, reads the same | merged [#120](https://github.com/diegowritescode/ductila/pull/120) |
| H97 | The level page head and side column (Diego asked on 2026-12-09: the buttons around the title looked cramped, "más que todo con el botón de tu ruta", and the side column ran far below the canvas, leaving a large empty space beside it; [08](08-ruta.md) section 4 change). "← Tu ruta" moves to a line above the title with the level number, so the title starts where the toolbar and canvas start; a shared run gets the same line. While the case is open, the head lines up with the case. The components to add wrap inside their own group beside their label. On a screen wider than 980 px the side column is sticky under the bar and scrolls on its own, the page, bar and footer take up to 1760 px as a lesson does, and a tall screen gives the canvas more height. "More tools" shows one tool at a time in tabs (Compare, Share, Review, File); each stays mounted, so a comparison or a link is kept. The E-12 study level keeps its head and layout. e2e: a new test checks the head, the sticky side column and the tabs; the tests that use a tool open its tab | merged [#121](https://github.com/diegowritescode/ductila/pull/121) |
| H98 | The wide frame on every page (Diego asked on 2026-12-09, after the level page of H97: "reestructura todo usando como referencia este estilo"; [08](08-ruta.md) section 4 change). The bar, the footer and every app page take up to 1760 px. A page has a head with a large title, then a main column beside a side column that is sticky under the bar and scrolls on its own (`.wide`, `.wide-grid`, `.wide-side` in globals.css). The path: units in three columns, and beside them the next step, progress by kind of step (lessons seen, levels, real outages, challenges) and the other orders. The exercises: the list, and beside it the next exercise, progress and the filters stacked. The lessons: four cards across, and beside them the first lesson not seen in this browser (`LessonsSide`), how many are seen and the two sections. The Lab, the model and privacy: each section a panel, two columns for the model and privacy, and beside them "On this page" (`Toc`), which marks the section being read; the Lab lists each experiment's verdict there. The account: where to go, and deleting it beside. Under 981 px there is one column, with the next step first. The visitors' landing page and the E-12 study pages keep their own frame. e2e: the path's progress by kind, and a test of the side column and its list of sections on the Lab and the model | merged [#122](https://github.com/diegowritescode/ductila/pull/122) |
| H99 | The wide frame for the views H98 missed (Diego asked on 2026-12-09, with a screenshot of a level's case: "estas vistas te faltaron"; [08](08-ruta.md) section 4 change). The case an exercise opens with (levels, incidents and challenges) takes the level's width: the story's parts are panels, two side by side when there is room, beside a side column that is sticky under the bar and scrolls on its own, with the player's part first, then what happened in order, what the model simplifies and the source. The way into the exercise sticks to the bottom of the screen, under the story on a wide screen and after the side column on a phone. A shared run (`/replay`, `/r/…`) gets the level's docked side column. An address that leads nowhere has its own page in the site's frame and language (`[locale]/not-found.tsx`, with a catch-all route under each language), instead of the framework's white page in English. The sign-in panel's words start where the bar's logo does. e2e: a test of the case's width, panels, side column and way in on a wide screen and a phone, and a test of the missing page in both languages | on branch `h99/wide-rest`, not merged |
| H100 | Drawn sign-in, sign-up and missing pages (Diego asked on 2026-12-09: the sign-in and sign-up pages were too plain next to the landing page, and the missing page needed illustrations and effects, to feel finished rather than provisional; [08](08-ruta.md) section 4 change). New isometric illustrations in SVG (`components/art`): the landing page's maquette drawn flat, in its palette and in the dark one, moved only by CSS, still with reduced motion. Signing in and signing up: a light page with a fine grid and a warm glow, a mono line in copper, a large title ending in the landing page's serif, a maquette of level 1 and three points beside the form in a floating card. Signing in, both API instances stand and the load holds; signing up, the story plays once: the API is full and its queue grows, a second instance rises, the queue drains and the label says it holds. On a phone the maquette comes small over the card. The missing page: the title and three round buttons beside a maquette of a road that ends at a barrier before an empty plot, with a floating "404" and the outline of the building that is not there; requests stop at the barrier and turn red. The landing page's two typefaces now load on these pages too. e2e: a test of the sign-in and sign-up pages (title, points, which story, reduced motion, phone) and the missing page's test checks the drawing and the buttons | on branch `h99/wide-rest`, not merged |
