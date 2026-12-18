# Ductila architecture

What Ductila is, which parts it is made of, how they connect and why. Ductila is a web app where
you design a software architecture, run it under simulated load and failures with a deterministic
engine in your browser, see where it gives, change it, compare two designs on the same random
numbers and share a replay that anyone can verify. "Strukt" is the internal codename and survives
in package names (`@strukt/*`). Step-by-step flows are in [flows.md](flows.md). Decisions that
cannot be undone cheaply are ADRs in [adr/](adr/README.md) (in Spanish); the reversible defaults
are in section 3 of [05-mvp.md](05-mvp.md).

> Checked against commit `793b72f` (2026-12-04) and ADRs up to ADR-022. Written from the code: when
> this page and the code disagree, the code is right and this page is wrong. That commit includes
> password sign-in and the board of levels (`cb9853d`) and the new landing page (`d809a8c`), both
> merged to `main` in pull request #41. What this page says about hosting was checked again against
> commit `0245b0b` on branch `h16/self-host`: production moved from Vercel and Neon to the owner's
> server on 2026-12-05. Live
> at `https://ductila.deviego.xyz`. Search engines are kept out until the launch switch
> (`ALLOW_INDEXING=1`) is set.

## System at a glance

```mermaid
flowchart TB
    subgraph People
        V((Visitor))
        P((Player))
        ES((Embedding site))
    end
    subgraph Browser
        UI["Pages and editor<br/>React 19, React Flow<br/>apps/web/components"]
        ISO["Isometric view<br/>three.js, orthographic camera"]
        W["Web Worker<br/>lib/sim.worker.ts<br/>engine, scenarios, report, replay"]
        RP["Replay player<br/>ReplayView, also inside the embed frame"]
        LS[("localStorage<br/>progress, consent, random id")]
    end
    subgraph Server["web container on the owner's server: Next.js 15, next start, apps/web"]
        PG["Pages by locale<br/>/es and /en"]
        API["API routes<br/>auth, progress, replays,<br/>events, health, lab"]
        OG["Link preview pictures<br/>opengraph-image.tsx"]
        EMB["Embed routes<br/>/embed/[locale], player.js"]
        SV["Engine on the server<br/>checkSubmission, reproduceReplay"]
    end
    ARC["Engine archive<br/>packages/engine-archive<br/>frozen 0.3.0 to 0.10.0"]
    DB[("Postgres 17, its own container<br/>Better Auth tables, org,<br/>progress, replay, event")]
    GH["GitHub OAuth<br/>optional"]
    LAB["Strukt Lab results<br/>packages/lab/results"]
    V & P --> UI
    UI <-->|postMessage| W
    UI --> ISO
    RP <-->|postMessage| W
    UI --- LS
    UI -->|HTTPS| PG & API
    ES -->|iframe from player.js| EMB --> RP
    API --> SV
    API --- DB
    OG --- DB
    W -.->|older replays| ARC
    SV -.->|older replays| ARC
    API -.->|sign-in| GH
    PG -.->|Lab page, landing| LAB
```

The engine runs in two places from the same source: in a Web Worker for instant feedback, and in
the server's API routes, which re-run every design before they store a result or a replay
([ADR-008](adr/ADR-008-replay-y-versionado.md)). Dashed arrows are loaded on demand or optional.
Without `DATABASE_URL` and `BETTER_AUTH_SECRET` the server keeps only the pages: accounts, saved
progress and short links are off ([`env.ts`](../apps/web/lib/server/env.ts)). In production the
server is one container behind the server's Traefik, and Postgres is a second container on the same
machine, on a network only the app reaches ([infrastructure.md](infrastructure.md)).

## 1. Problem it solves

The target user is a mid-level or senior engineer who wants to see how an architecture breaks and
practise system design, in English or in Spanish ([05-mvp.md](05-mvp.md), section 1). The promise
is comparative: design or repair an architecture, put it under load and failures, and compare
alternatives under explicit assumptions, with an engine that publishes how often it agrees with
real systems ([ADR-015](adr/ADR-015-supuestos-visibles.md)). It does not size a production system.

The content is data, in 31 scenario files in
[`packages/scenarios/library`](../packages/scenarios/library): 17 levels, 4 real incidents (each
with its public source), 3 interview challenges, 2 AI proposals and 5 sandbox templates. The 26 non-sandbox
scenarios have a goal and a reference solution; a sandbox has neither, and the player may change
its traffic and inject up to 4 faults ([`check.ts`](../packages/scenarios/src/check.ts)).

## 2. The engine

`@strukt/engine` is a discrete-event simulator in plain TypeScript, with no DOM, no React and no
I/O ([ADR-002](adr/ADR-002-motor-typescript-determinista.md)). Its event loop is
[`engine.ts`](../packages/engine/src/engine.ts) (1,026 lines); `ENGINE_VERSION` is `"0.10.0"`. Since 0.10.0 a sync call can be optional (the caller answers without it when it fails, and the request counts as degraded), a component can have a side effect (done again for the same request, it is a duplicate, unless the call carries an idempotency key), a balancer can check its targets' health, and a call can take network time each way (its own, and the model's time between zones or regions); a model that uses none of them gives the same run as on 0.9.2.

- **Its own math.** `exp`, `log` and the inverse normal are ported into `@strukt/detmath`
  ([`math.ts`](../packages/detmath/src/math.ts)). ESLint forbids `Math.exp`, `Math.log`,
  `Math.pow`, `Math.random` and similar inside the engine and detmath
  ([`eslint.config.js`](../eslint.config.js)), because native results differ between JavaScript
  engines. Experiment E-4 got the same fingerprint on 12 combinations of Node, Chromium, Firefox and
  WebKit on three platforms, at 2.3 to 4.6 million events per second
  ([E-4](experiments/E-4-resultados.md)).
- **Integer time.** The clock and every timestamp are whole microseconds
  ([ADR-003](adr/ADR-003-tiempo-entero.md)). 2^53 microseconds are about 285 years.
- **Counter-based random numbers.** Every draw is a pure function of (seed, stream, entity,
  counter), built from integer mixing (`u32At` in [`random.ts`](../packages/detmath/src/random.ts)).
  Ten streams (`Arrival`, `Service`, `Retry`, `Fault`, `Cache`, `Routing`, `Variation`, `Read`,
  `Poison`, `Pause`) are part of the replay format and are never renumbered. Changing one
  component cannot shift the draws of another, which is what makes A/B comparison on common random
  numbers possible ([ADR-004](adr/ADR-004-prng-subflujos.md)).
- **One entity per request.** Events sit in a binary heap ordered by (time, sequence)
  ([`heap.ts`](../packages/engine/src/heap.ts)), so ties break the same way everywhere. E-4 showed
  that "one entity stands for k requests" distorts latency (p99 up 16 % at k = 2), so it was dropped
  ([ADR-005](adr/ADR-005-eventos-discretos-y-escala.md)). A test checks mean queueing delay against
  Erlang C within 10 % at 80 % and 90 % load
  ([`engine.test.ts`](../packages/engine/src/engine.test.ts)). The aggregated mode for very large
  scenarios is reserved in the ADR and not built.
- **What it models.** Ten component kinds (source, CDN, gateway, load balancer, service, worker,
  database, cache, queue, external dependency), sync and async calls, timeouts with orphaned work,
  retries with backoff, jitter and budget, circuit breakers, bulkheads, autoscaling, database
  contention after the Universal Scalability Law, read replicas, redelivery and poison messages,
  pauses, and injected faults (`down`, `slow`, and `partition` for a group). The list per version is
  in [`packages/README.md`](../packages/README.md). Control logic runs on simulated time only.
- **Versions and fingerprints.** Every run ends in a 16-hex-character fingerprint of its output
  (two FNV-1a lanes, [`fingerprint.ts`](../packages/detmath/src/fingerprint.ts)). Eleven pinned
  runs in [`golden.ts`](../packages/engine/src/golden.ts) must give their stored fingerprint on Node
  and inside a Web Worker on Chromium, Firefox and WebKit ([`run.mjs`](../tools/golden/run.mjs),
  [ADR-010](adr/ADR-010-pruebas-doradas.md)). A change that moves a fingerprint must bump
  `ENGINE_VERSION`.
- **Frozen archive** ([ADR-008](adr/ADR-008-replay-y-versionado.md)). `pnpm engine:freeze`
  ([`freeze.mjs`](../tools/archive/freeze.mjs)) bundles the engine and detmath into one file per
  version, with the pinned cases and the fingerprints that version produced. Thirteen versions, 0.3.0 to
  0.10.0, sit in [`versions/`](../packages/engine-archive/versions); they are never edited or frozen
  twice, and [`archive.test.ts`](../packages/engine-archive/src/archive.test.ts) re-checks every
  stored fingerprint. `engineFor(version)` ([`index.ts`](../packages/engine-archive/src/index.ts))
  gives the live engine for the current version and a lazily imported file for an older one.

## 3. The model and scenario formats

Both formats are JSON with a schema version, defined in Zod, and validated on every read. They are
the contract between the editor, the engine, the server and stored data.

- **Model** ([ADR-006](adr/ADR-006-formato-modelo.md)): `SCHEMA_VERSION = 1` in
  [`schema.ts`](../packages/model/src/schema.ts). Nodes, edges and groups are maps by stable id,
  never ordered arrays, so a later move to concurrent editing stays cheap. `loadModel`
  ([`validate.ts`](../packages/model/src/validate.ts)) checks graph invariants and returns
  language-neutral issue codes; [`migrate.ts`](../packages/model/src/migrate.ts) holds forward-only
  migrations (none yet). `modelJsonSchema()` exports JSON Schema; no schema file is published yet.
- **Scenario** ([ADR-007](adr/ADR-007-formato-escenarios.md)): `SCENARIO_SCHEMA_VERSION = 1` in
  [`schema.ts`](../packages/scenarios/src/schema.ts), marked as a draft. A scenario holds a starting
  model, a run (seed, length, faults), an objective (success ratio over windows, p99, rejections, share of answers served degraded, side effects done twice, messages every queue of the design drops or still holds at the end),
  an optional robustness rule, limits (locked components, allowed kinds, maximum capacity), text in
  `en` and `es`, an optional public source, and a reference solution as patches. A test proves each
  scenario is fair: the start fails and the solution passes (`verifyScenario` in
  [`check.ts`](../packages/scenarios/src/check.ts)). The audit
  ([`audit.ts`](../packages/scenarios/src/audit.ts), `pnpm scenario:audit`) adds that the usual tricks
  fail, those aimed at the start and those that undo what the solution adds (a queue of one message, a
  worker with one thread, the handed-off call with no queue, a cache in front of work that has to
  happen), and that every second the case names is a moment of the run; a test runs it on the library,
  and the internal page `/[locale]/internal/audit` shows it for a scenario not in the library yet.
  The scenario object, solution included, reaches
  the browser with the level page because the worker needs it; the solution is never displayed.
- **Replay envelope** ([ADR-008](adr/ADR-008-replay-y-versionado.md)): `REPLAY_FORMAT = 1` in
  [`envelope.ts`](../packages/replay/src/envelope.ts): engine version, scenario id and version, the
  submitted model, the fingerprint, the verdict, and the faults for a sandbox run. A replay is what
  is needed to run the same thing again, not a recording.

## 4. Components

| Path | Component | Notes |
|---|---|---|
| `packages/detmath` | Deterministic math | `exp`, `log`, inverse normal, counter-based random numbers, distributions, fingerprints. Integer operations only in the generator ([ADR-002](adr/ADR-002-motor-typescript-determinista.md), [ADR-004](adr/ADR-004-prng-subflujos.md)). |
| `packages/model` | Model format | Zod schema v1, validation with issue codes, migrations, JSON Schema export, `diffModels` (what changed from one design to another, as codes) ([ADR-006](adr/ADR-006-formato-modelo.md), [ADR-012](adr/ADR-012-i18n.md)). |
| `packages/engine` | Simulation engine | `compile` then `run`; `simulate`, `ENGINE_VERSION`, `CURRENT_ENGINE`; the pinned cases in `golden.ts` ([ADR-002](adr/ADR-002-motor-typescript-determinista.md) to [ADR-005](adr/ADR-005-eventos-discretos-y-escala.md), [ADR-010](adr/ADR-010-pruebas-doradas.md)). |
| `packages/engine-archive` | Frozen engine versions | One bundled file per published version, loaded by number in the browser and on the server; `registry.ts` is generated by `freeze.mjs` ([ADR-008](adr/ADR-008-replay-y-versionado.md)). |
| `packages/report` | Results | `evaluate` (objective checks; the queue checks take the design that ran), `compare` (A/B on common random numbers, 5 seeds in the app), `sensitivity` ("holds in 9 of 10"), `findings` and `findingsAt` (design review without running), `surplus` (what a run that passed left spare: components nothing reached, capacity under 10 % at its busiest), `breakPoint` (where a run gave way first and what gave way after it, callers whose calls started timing out included, read from its samples; a saturation counts once it has held 3 s, or when it ends in turning calls away or lasts to the end of the run), `diagnose` (why the break's first component gave way, in figures from the same samples: what reached it and what it served per second, its slots and how long each call held one, its own work and what it waited on, the retries among its calls, a gateway's rate limit; nothing when a fault took it down or only timeouts broke the run), `designCost` and `trafficMargin` (what a design costs in capacity units and how much more traffic it holds), `stressTraffic` (the same climb on to five times the traffic, and the step where it gives way). Codes and numbers, never prose ([ADR-004](adr/ADR-004-prng-subflujos.md), [ADR-015](adr/ADR-015-supuestos-visibles.md)). |
| `packages/scenarios` | Scenario format and library | Schema, `checkSubmission` (the same function in the worker and on the server), `gradeDesign` (the stars of a design that passes, against the reference: [ADR-024 amendment](adr/ADR-024-level-flow-and-stars.md#amendment-2026-12-06-stars-by-quality-hints-apart)), limits, the 21 scenario files ([ADR-007](adr/ADR-007-formato-escenarios.md), [ADR-012](adr/ADR-012-i18n.md)). |
| `packages/replay` | Replays | Envelope, `verifyReplay`, `reproduceReplay` on the archived engine, link codec with size limits ([ADR-008](adr/ADR-008-replay-y-versionado.md)). |
| `packages/lab` | Strukt Lab | Experiments defined once for the real bench and the engine, raw runs, analysis, published summaries; section 8 ([ADR-015](adr/ADR-015-supuestos-visibles.md)). |
| `apps/web/app` | Routes | Pages under `[locale]`, API routes under `api/`, the embed frame under `embed/`, sitemap, robots, link preview pictures ([ADR-012](adr/ADR-012-i18n.md), [ADR-017](adr/ADR-017-embed-licenciable.md)). |
| `apps/web/components` | Interface | `Play` (editor page), `CaseView` (the case an exercise opens with) around `CaseStory` (the story), `SaveCard` (after a pass without an account, the offer to keep it), `Locked` (signed out, a lesson or an exercise that opens with an account: the way in, beside `art/LockedArt`), `Attempts` (the numbered runs of a level, from `lib/attempts.ts`), `LevelGuide` (the level's steps, the prediction before the first run, hints and stars), `Canvas` (React Flow; it also draws where a run broke, up to the time on screen), `IsoView` (three.js) with `iso-pieces` (its maquette pieces), `Compare`, `ReplayView`, `Library` (the home page of someone signed in: every exercise, with filters), `AuthForm`, `LessonPlayer`, `lesson-city/` (the maquette of the city version, and the kit both maquettes share), `Study` (the E-12 study's parts), `landing/` ([ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md), [ADR-015](adr/ADR-015-supuestos-visibles.md), [ADR-023](adr/ADR-023-lessons-run-the-engine.md), [ADR-024](adr/ADR-024-level-flow-and-stars.md), [ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)). |
| `apps/web/lib` | Client logic and text | `sim.worker.ts`, `useSim`, `useCompare`, `useRuns`, `progress.ts`, `consent.ts`, `telemetry.ts`, `i18n.ts`, `landing-figures.ts`, `lessons/` (one file per lesson, `model.ts` with what they share, `index.ts` with the list and the figures), `study.ts` (the study's questions, parsers and criteria) ([ADR-009](adr/ADR-009-worker-sin-memoria-compartida.md), [ADR-012](adr/ADR-012-i18n.md), [ADR-016](adr/ADR-016-telemetria-y-privacidad.md), [ADR-023](adr/ADR-023-lessons-run-the-engine.md)). |
| `apps/web/lib/server` | Server only | `env.ts`, `db.ts` (pool and app schema), `auth.ts` (Better Auth), `session.ts` (`whoAmI`, personal organization), `stored.ts`, `embed.ts` (licences), `events.ts` ([ADR-011](adr/ADR-011-multi-tenant.md), [ADR-017](adr/ADR-017-embed-licenciable.md)). |
| `apps/web/public/player.js` | Embeddable element | Defines `<ductila-player>`, which opens a sandboxed frame on `/embed/...` ([ADR-017](adr/ADR-017-embed-licenciable.md)). |
| `apps/web/test`, `apps/web/e2e` | Tests | Route handlers against a real Postgres (`pnpm test:api`); Playwright in Chromium, Firefox and WebKit on the production build (`pnpm test:e2e`) ([ADR-008](adr/ADR-008-replay-y-versionado.md), [ADR-016](adr/ADR-016-telemetria-y-privacidad.md), [ADR-017](adr/ADR-017-embed-licenciable.md)). |
| `tools/golden`, `tools/archive` | Determinism tooling | Pinned cases in three browsers; freezing an engine version ([ADR-008](adr/ADR-008-replay-y-versionado.md), [ADR-010](adr/ADR-010-pruebas-doradas.md)). |
| `tools/ci` | Local CI | `pnpm ci:local` runs check, web build, API tests, e2e and golden on macOS, then check and golden on Linux in Docker, and writes the commit status `ci/local`. GitHub Actions ([`ci.yml`](../.github/workflows/ci.yml)) runs only by hand since `185f412` ([ADR-010](adr/ADR-010-pruebas-doradas.md)). |
| `experiments/` | Throwaway prototypes | E-3 (views), E-4 (engine), E-9 (calibration). Not product code ([ADR-002](adr/ADR-002-motor-typescript-determinista.md), [ADR-005](adr/ADR-005-eventos-discretos-y-escala.md), [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md)). |

The logo files and their build script are in [`brand/`](../brand/README.md). The packages depend
on each other as follows (from each `package.json`):

```mermaid
flowchart LR
    detmath["@strukt/detmath"] --> engine["@strukt/engine"]
    model["@strukt/model"] --> engine
    engine --> archive["@strukt/engine-archive"]
    engine & model & detmath --> report["@strukt/report"]
    engine & model & report --> scenarios["@strukt/scenarios"]
    engine & archive & scenarios --> replay["@strukt/replay"]
    engine & model --> lab["@strukt/lab"]
    replay & scenarios & report & lab --> web["apps/web"]
```

## 5. The web app

Next.js 15 with the App Router and React 19. In production it runs as one `next start` process,
in a Docker image built from the repository root ([`Dockerfile`](../Dockerfile)), on the owner's
server ([infrastructure.md](infrastructure.md)).
The core packages ship TypeScript source and Next compiles them with the app (`transpilePackages`
in [`next.config.mjs`](../apps/web/next.config.mjs)).

| Route | What it shows |
|---|---|
| `/` | Redirects to `/es` or `/en` from `Accept-Language`, Spanish by default ([`page.tsx`](../apps/web/app/page.tsx)) |
| `/[locale]` | Signed out with accounts on: the landing page. Signed in, or accounts off: the library of exercises ([`page.tsx`](../apps/web/app/[locale]/page.tsx)), its filters in the query (`?kind=incident&topic=retries&difficulty=2&progress=solved`) |
| `/[locale]/play/[id]` | `Play`. Signed out, only for the open sample ([09](09-jugar-sin-cuenta.md), section 8; [`lib/open.ts`](../apps/web/lib/open.ts)), whose progress stays in the browser until an account is made; any other shows `Locked`, the way in. `?ref=` names where the link was shared, and four steps are counted from it ([ADR-027](adr/ADR-027-shared-exercise-links.md)) |
| `/[locale]/learn` | Every lesson in order, with the level or incident it ends in; reachable only by its link while E-12 runs: no link in the site, not in the sitemap, `noindex` ([ADR-023](adr/ADR-023-lessons-run-the-engine.md)) |
| `/[locale]/learn/[id]` | A lesson (`LessonPlayer`), in 2D or, with `?v=city`, in the city; lessons 1 and 11 open without an account, the others show `Locked` signed out ([09](09-jugar-sin-cuenta.md), section 8); not in the sitemap, `noindex` ([ADR-023](adr/ADR-023-lessons-run-the-engine.md)) |
| `/[locale]/study/[id]` | The E-12 study (`Study`), only `e12`: consent, the lesson in an assigned version, three questions, level 1, a preference; no account, `noindex`, closed in `robots.txt` ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)) |
| `/[locale]/study/[id]/results` | The study's answers (`StudyPanel`), only for accounts the owner granted with `pnpm study grant`; a 404 for anyone else; `noindex` ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)) |
| `/[locale]/waitlist` | The waitlist experiment (`Waitlist`): one of four messages drawn per visit (`?m=` previews one, `?ref=` names where the link was shared) and an email with an authorization; no account, `noindex`, closed in `robots.txt`, linked from nowhere ([ADR-026](adr/ADR-026-the-waitlist-experiment.md)) |
| `/[locale]/login`, `/[locale]/register` | `AuthPage` with `AuthForm` and a drawing of level 1 (`AuthArt`); `?next=` is checked by `safeNext` ([`next-path.ts`](../apps/web/lib/next-path.ts)), which keeps a fragment and a `?ref=`, and no other query |
| `/[locale]/replay` | A replay carried in the address fragment, which the server never sees |
| `/[locale]/r/[id]` | A stored replay, public, with its own link preview picture |
| `/[locale]/lab`, `/[locale]/model`, `/[locale]/privacy` | Strukt Lab, the scope statement, privacy and consent |
| `/[locale]/internal/audit` | The scenario audit (`AuditView`, [10](10-que-mas-construir.md) idea 15), in English: a library scenario or one pasted as JSON, its problems, the usual tricks and what refused each, the case's seconds against the run, the start's figures, and the start against our solution on the same traffic. Internal: open in development; on a production server a 404 unless `DUCTILA_INTERNAL_TOOLS=1`, which compose.yml does not pass; `noindex`, linked from nowhere |
| `/[locale]/[...missing]` | Any other address under a language: the language's 404 page ([`not-found.tsx`](../apps/web/app/[locale]/not-found.tsx)), in the site's frame, with a drawing of a road that ends (`MissingArt`) and links to the home page, the exercises and the lessons |
| `/embed/[locale]`, `/embed/[locale]/r/[id]` | The player frame, with its own layout and no navigation |
| `/api/auth/[...all]`, `/api/progress`, `/api/replays`, `/api/events`, `/api/study`, `/api/waitlist`, `/api/refs`, `/api/health`, `/api/lab/[id]` | API routes |

**Server and client.** Pages are server components. The locale layout
([`layout.tsx`](../apps/web/app/[locale]/layout.tsx)) is rendered per request and passes whether
accounts are on and who is signed in to client components (`BackendProvider`, `SessionProvider`).
`Play`, `Library`, `ReplayView`, `AuthForm`, `LessonPlayer`, `Study` and the landing are client components.

**The worker** ([ADR-009](adr/ADR-009-worker-sin-memoria-compartida.md)). A level page starts two
workers from [`sim.worker.ts`](../apps/web/lib/sim.worker.ts), one for runs and replays (`useSim`)
and one for comparisons (`useCompare`), so a comparison never delays "Run". Messages are plain
`postMessage` objects with no shared memory, which lets the player run inside any page. Runs are
sampled every 100 ms ([`useSim.ts`](../apps/web/lib/useSim.ts)); sampling never changes the run.
A lesson starts one worker that runs its designs as they are, with no level to check (`useRuns`).
The internal audit page starts one that audits a scenario (`useAudit`).

**Two views of one run** ([ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md), proposed until the E-3
user test). `Canvas` draws the design with React Flow, coloured by utilization at the time cursor.
`IsoView` ([`IsoView.tsx`](../apps/web/components/IsoView.tsx)) draws the same model and positions
with three.js and an orthographic camera, as the maquette chosen in E-12 (one piece per kind of
component in [`iso-pieces.ts`](../apps/web/components/iso-pieces.ts), built from the lesson city's
kit): floors are instances, lit windows are requests in progress, parcels on a queue's racks are
messages waiting, figures on the bridges are calls, cracks follow recent saturation and a structure
tilts after sustained overload. Where a run broke, the origin shakes, comes down and sheds debris
seeded by its id, the pieces the cascade reached crack on a red plate, and a red pulse crosses each
bridge between two broken pieces. The board turns and zooms (drag the ground, pinch, or the corner
buttons). After a run that fails, `useTimeline` plays the break again, slower, while both views
centre on its origin; it can be skipped. Everything is derived
from the samples at the cursor, with no physics engine, so a replay always looks the same. Both
views edit the design. Every figure carries its seed and engine version
([ADR-015](adr/ADR-015-supuestos-visibles.md)).

**The landing page** (`d809a8c`). Signed out, the home page is a scroll story in
[`components/landing`](../apps/web/components/landing/Landing.tsx): a maquette of level 1, then the
waiting-time curve, what there is to play, the Lab, and a close. Since H101 the maquette is drawn in
SVG ([`scene/Maquette.tsx`](../apps/web/components/landing/scene/Maquette.tsx)) with the isometric kit
of the sign-in pages ([`components/art/iso.tsx`](../apps/web/components/art/iso.tsx)); until then it
was a React Three Fiber scene with a perspective camera. Lenis and Framer Motion are used on this page
only; the product views still follow ADR-014 ([05-mvp.md](05-mvp.md), reversible defaults). One clock,
`t` from 0 to 5 in [`story.ts`](../apps/web/components/landing/story.ts), drives the maquette and the
captions: its frame, queue, lit windows, second instance and labels are functions of `t`
([`scene/timeline.ts`](../apps/web/components/landing/scene/timeline.ts)). The requests also move with
the wall clock, so the traffic keeps flowing while the page stands still; they stop when the story is
off screen. With reduced motion each moment is a still. The landing hides the site navigation and
footer with `body:has(> .landing)` in `landing.css`.

Its figures are computed, not copied ([`landing-figures.ts`](../apps/web/lib/landing-figures.ts)).
Level 1 (`saturation`) runs in the engine before and after its reference solution, on the
scenario's own seed (1) and length (30 s), sampled each second. The Lab figures come from the
published summaries, and the list of what to play from the scenario library. The result is
computed once per server process. [`landing.test.ts`](../apps/web/test/landing.test.ts) pins it:
82.61 % served and p99 251 ms before, 99.97 % and 46.5 ms after, against a goal of 99 % and
p99 under 100 ms, so an engine or Lab change shows up in a test before it reaches the page.

**Headers.** Every page except `/embed/*` refuses to be framed; `/embed/*` may be framed anywhere
and is never indexed. Until `ALLOW_INDEXING=1`, every page answers `X-Robots-Tag: noindex` and
[`robots.ts`](../apps/web/app/robots.ts) disallows everything.

**Defaults that were not taken.** The reversible defaults in [05-mvp.md](05-mvp.md) name Drizzle,
the Better Auth organizations plugin, Zustand, Tailwind, ELK, Sentry, PostHog and object storage
for replays. None of them is a direct dependency of `apps/web`: queries are SQL through `pg`,
organizations are the app's own tables, layout is `autoLayout` in
[`doc.ts`](../apps/web/lib/doc.ts), styles are plain CSS, telemetry is first-party (section 9) and
replays are rows in Postgres.

## 6. Accounts and progress

Accounts exist only when `DATABASE_URL` and `BETTER_AUTH_SECRET` are set (`backendEnabled`). In
production the database is Postgres 17 in a container on the same server as the app, reachable only
from it ([infrastructure.md](infrastructure.md), section 4).

- **Sign-in** (`cb9853d`): Better Auth ([`auth.ts`](../apps/web/lib/server/auth.ts)) with an email
  and a password (8 to 128 characters, signed in on creation), and GitHub when both of its keys are
  set. The emailed sign-in link of earlier versions is gone. No email is sent: password reset and
  address checks wait for an email provider, so a password account is never joined to a GitHub
  sign-in with the same address. Attempts are rate limited in the database, 100 per 60 seconds, so
  the count survives a restart or a deploy of the `next start` process. All of it is served by
  [`/api/auth/[...all]`](../apps/web/app/api/auth/[...all]/route.ts), which answers `503
  backendDisabled` when accounts are off.
- **No account is needed to try** ([ADR-022](adr/ADR-022-accounts-with-a-password.md) amendments,
  2026-12-07 and 2026-12-10): signed out, the home page is the landing, and a sample opens as for anyone,
  one of each kind ([`lib/open.ts`](../apps/web/lib/open.ts)). Any other lesson or exercise shows
  `Locked`, decided on the server ([`lib/server/locked.ts`](../apps/web/lib/server/locked.ts)), and the
  lists set the open items apart and dim the locked ones for a visitor, with a padlock, and say how many
  open (`VisitorCard`, H104). Signed out, the home page is the landing, so neither the bar nor the footer
  links to the path, and the way back from a page is the list of exercises (`BackLink`, H106). After a pass,
  a card offers the account; when it is made, or the player signs in, the levels played signed out go
  to it at once ([flows.md](flows.md#1-from-visitor-to-player)). Signing out clears the browser's
  progress.
- **Organizations** ([ADR-011](adr/ADR-011-multi-tenant.md)): every progress row and replay belongs
  to an organization. `whoAmI` ([`session.ts`](../apps/web/lib/server/session.ts)) creates the
  user's personal organization on first use, under a transaction-scoped advisory lock so two first
  requests cannot create two. Team organizations exist in the schema and are not exposed.
- **Schema.** [`migrate.mjs`](../apps/web/scripts/migrate.mjs) creates the Better Auth tables and
  then the app tables in `APP_SCHEMA` ([`db.ts`](../apps/web/lib/server/db.ts)): `org`,
  `org_member`, `progress`, `replay`, `event`. It is safe to run again. `/api/health` reports
  whether the five key tables exist, without secrets.
- **Progress** ([`progress.ts`](../apps/web/lib/progress.ts)): always kept in the browser under
  `ductila.progress.v1`; signed in, also sent to `PUT /api/progress`
  ([`route.ts`](../apps/web/app/api/progress/route.ts)), which runs the design again with
  `checkSubmission` and stores its own verdict, so a client cannot mark a level solved. `ever_passed`
  only goes from false to true. The library counts solved levels from it (16 to solve).

## 7. Replays and sharing

- **Two links.** Signed out, or if storing fails, the envelope travels in the address fragment of
  `/[locale]/replay#...`: JSON, deflate, base64url ([`codec.ts`](../packages/replay/src/codec.ts)),
  capped at 64 Ki characters encoded and 256 KiB decoded because a link is untrusted input. Signed
  in, `POST /api/replays` ([`route.ts`](../apps/web/app/api/replays/route.ts)) stores it and returns
  a 10-character id from a 56-character alphabet, opened at `/[locale]/r/<id>` by anyone, with no
  account.
- **Verification** ([ADR-008](adr/ADR-008-replay-y-versionado.md)). The server stores a replay only
  after `reproduceReplay` says `verified`, and at most 60 per user per hour. Whoever opens a replay
  runs it again in the worker on the engine version that made it, loaded from the archive, and sees
  one of five statuses: `verified`, `engineChanged` (version not in the archive), `scenarioChanged`,
  `mismatch` (fingerprint or verdict differ) or `invalid`.
- **Link previews.** A stored replay gets a title naming its level and whether it held, and a PNG
  from [`r/[id]/opengraph-image.tsx`](../apps/web/app/[locale]/r/[id]/opengraph-image.tsx)
  (`c908aca`). Replays are never indexed.
- **Embedding** ([ADR-017](adr/ADR-017-embed-licenciable.md)).
  [`player.js`](../apps/web/public/player.js) defines `<ductila-player>`, which opens a sandboxed
  frame on `/embed/...`; the run happens there, in its own worker, and the host page shares nothing
  with it. Public mode shows a line naming Ductila that opens the full replay. White label needs a
  key from `DUCTILA_EMBED_LICENCES` and an embedding page on one of that key's domains, read from
  the frame request's `Referer` ([`embed.ts`](../apps/web/lib/server/embed.ts)). A key is not a
  secret; the domain list protects it. Anything malformed or unknown gives the public mode. ADR-017
  names a package `@strukt/player`; the code has no such package.

## 8. Strukt Lab

Strukt Lab runs canonical experiments twice, on a real system in containers and on the engine,
from one definition ([`experiments.ts`](../packages/lab/src/experiments.ts)), and publishes both
sides. It checks order first (does the engine rank the alternatives as the real system does) and
size of error second ([`packages/lab/README.md`](../packages/lab/README.md)). The bench is plain
Node in Docker, one container and one CPU per component
([`bench/`](../packages/lab/bench/docker-compose.yml)).

The three published summaries in [`results/`](../packages/lab/results) are computed on engine
0.10.0 (the same figures as 0.9.0) from 57 raw runs measured on 2026-12-03 (Docker on linux/arm64, 3 repetitions):

| Experiment | Real side | Result |
|---|---|---|
| Saturation | One service of 20 slots × 50 ms (400 req/s), loads 120 to 440 req/s | Latency knee at 380 req/s and failures from 440 req/s on both sides: agrees |
| Retry storm | 280 req/s with a 600 req/s spike, four policies: none, immediate, backoff, budget | Same order and same recoveries on both sides: agrees |
| Database contention | PostgreSQL 16 under pgbench, 1 to 64 clients; the law is fitted on 1, 4, 16 and 64 and checked on 2, 8 and 32 | At 8 clients the engine is 19.4 % below the measured median, over the 15 % tolerance; the real peak is at 8 clients, the engine's at 16: does not agree |

The third is the published miss: the Universal Scalability Law the engine uses for contention gets
the shape of the curve and misses its bend, and the scope page says so.
[`lab.test.ts`](../packages/lab/src/lab.test.ts) fails when a summary is not of the current
`ENGINE_VERSION`, or the engine no longer gives its engine side. The page is `/[locale]/lab`
([`page.tsx`](../apps/web/app/[locale]/lab/page.tsx)); `/api/lab/[id]` serves each summary as
JSON. Limits: one machine, synthetic service times, few repetitions, and three of the five planned
experiments are still to come.

## 9. Telemetry and privacy

[ADR-016](adr/ADR-016-telemetria-y-privacidad.md). Analytics is first-party and waits for a yes.

- **Schema** ([`telemetry.ts`](../apps/web/lib/telemetry.ts), version 1): three events, each with
  a declared purpose: `comparisonRun` (the north metric), `scenarioCompleted`, `replayShared`. An
  event carries its name, the scenario id, one allowed value, the locale and a random id. The server
  drops every other field. The conversion event named in the ADR does not exist: there is no billing.
- **Consent** ([`consent.ts`](../apps/web/lib/consent.ts)): the answer and the random id live in
  `localStorage`; no cookie is set for analytics. A browser with Global Privacy Control is never
  asked and counts as a no, in the page and on the server (`Sec-GPC`).
- **Storage**: the `event` table has no organization, user, IP address or user agent; the route
  never reads them. Events older than 365 days are deleted. `DELETE /api/events` removes every
  event of one random id. The embedded player never asks and never measures. The privacy page
  lists the events from the schema itself, so it cannot drift from what the code can store.
- **The E-12 study is not analytics** ([ADR-025](adr/ADR-025-the-e12-study-in-the-product.md)): it
  asks its own consent on its own page, where the analytics banner is not shown, and stores in
  `study_session`, not `event`. Its level sends no events and saves no progress.
- **The waitlist is not analytics either** ([ADR-026](adr/ADR-026-the-waitlist-experiment.md)): a
  visit is a row in `waitlist_visit` with the message, the language and the ref, and nothing that
  identifies anyone, so it needs no consent and the banner is not shown there. An address goes to
  `waitlist_signup` only with the authorization ticked, with its version and date; it is deleted on
  request (`pnpm waitlist delete`) or after 24 months.
- **Nor are shared exercise links** ([ADR-027](adr/ADR-027-shared-exercise-links.md)): a link to an
  exercise can end in `?ref=` and a place. The visit, an account made with the form on the way in, the
  first run and the first pass of that visit are rows in `ref_step` with the place, the step, the
  exercise and the language. Nothing identifies anyone or ties a row to an account, so it needs no
  consent. `pnpm refs` reads them.

## 10. Internationalisation

[ADR-012](adr/ADR-012-i18n.md). English and Spanish everywhere, from the first commit.

- **Routes** by language, `/en/...` and `/es/...`, each page with a canonical address, `hreflang`
  links and `x-default` pointing at Spanish ([`site.ts`](../apps/web/lib/site.ts)). The sitemap
  lists every content page in both.
- **Interface text** in [`i18n.ts`](../apps/web/lib/i18n.ts), typed `Record<Locale, Messages>` with
  `Messages = typeof en`, so a Spanish key that is missing fails the typecheck. Site, page, Lab and
  landing text follow the same pattern (`site-text.ts`, `pages.ts`, `lab.ts`, `landing/text.ts`).
- **Scenario text** lives in each scenario under `text.en` and `text.es`, both required by the
  schema, including the names of the starting components (`localizedModel`).
- **Results are codes**: issues, limit violations, compile errors, findings and verdicts leave the
  packages as codes and numbers; only the app turns them into words. Numbers use `es-CO` or `en-US`.
- Code, comments and these pages are in English; the planning documents and ADRs are in Spanish.

## 11. What is simulated and what is not

The public statement of scope is the page `/es/model` or `/en/model`, whose text is in
[`pages.ts`](../apps/web/lib/pages.ts) and must be kept true when the engine changes
([ADR-015](adr/ADR-015-supuestos-visibles.md)). In short:

- **Modelled directly:** the mechanisms listed in section 2, with queueing checked against Erlang C.
- **Simplified:** service times come from a chosen distribution; traffic is a sequence of constant
  phases; a database is a concurrency limit plus USL contention, not queries or locks; a GC pause is
  fixed; the incidents are simplified models of the mechanism their source describes.
- **Left out:** network latency and loss, message ordering, data consistency, memory and CPU
  contention inside a process, geography and cost. A partition is all or nothing around one zone.

## 12. Not built yet

From the "out" table of [05-mvp.md](05-mvp.md) and the gaps in the code at this commit:

- **Billing.** A merchant of record, Paddle or Polar
  ([ADR-013](adr/ADR-013-cobro-merchant-of-record.md), proposed, waiting for an accountant). There
  is no billing code, and the free and paid split of 05-mvp section 4 is not enforced.
- **Teams and collaboration**: team organizations, real-time editing, the Edu panel and LTI,
  Assess. The schema and the model format leave room for them
  ([ADR-006](adr/ADR-006-formato-modelo.md), [ADR-011](adr/ADR-011-multi-tenant.md)).
- **Other lines**: the public API and MCP server, the DSL and IaC import, the AI assistant, SSO,
  editing on a phone.
- **Embedding**: private scenarios, the licensed library, usage measurement, a licence admin screen.
- **Accounts**: email (password reset, address checks) and deleting an account from the interface.
- **Engine**: the aggregated mode for very large scenarios
  ([ADR-005](adr/ADR-005-eventos-discretos-y-escala.md)); three of the five Lab experiments.
- **Open formats**: a published JSON Schema and specification. ADR-018 proposed opening the
  formats and the Lab data; it was superseded by
  [ADR-019](adr/ADR-019-proprietary-license.md): the whole repository is proprietary, and opening
  anything later takes a new record.
