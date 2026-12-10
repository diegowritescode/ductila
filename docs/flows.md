# Ductila flows

Each flow below is drawn from the code as it is. Visitor = someone who is not signed in. Player =
someone signed in. Server = the Next.js app, in production one container on the owner's server
([infrastructure.md](infrastructure.md)): its pages and its API routes under
[`apps/web/app/api`](../apps/web/app/api). Worker = the Web Worker in the browser that runs the
engine ([`sim.worker.ts`](../apps/web/lib/sim.worker.ts)). Viewer = anyone who opens a shared
replay, signed in or not. Embedding site = another site's page that loads `player.js`. How the
parts fit together is in [architecture.md](architecture.md).

> Checked against commit `793b72f` (2026-12-04) and ADRs up to ADR-022. Written from the code: when
> this page and the code disagree, the code is right and this page is wrong. That commit includes
> password sign-in and the board of levels (`cb9853d`) and the new landing page (`d809a8c`), both
> merged to `main` in pull request #41. Since 2026-12-05 the server is the Next.js app on the
> owner's server (pull request #45); before, it ran on Vercel.

The flows assume accounts are on (`DATABASE_URL` and `BETTER_AUTH_SECRET` set), as in production.
Every API request that writes must carry an `Origin` of the same host or gets `403` (`sameOrigin`
in [`session.ts`](../apps/web/lib/server/session.ts)). Bodies are capped at 256 KiB for designs and
replays and at 2 KiB for events.

- [1. From visitor to player](#1-from-visitor-to-player)
- [2. Playing a level](#2-playing-a-level)
- [3. Comparing two designs](#3-comparing-two-designs)
- [4. Saving progress and finding it in another browser](#4-saving-progress-and-finding-it-in-another-browser)
- [5. Sharing a run](#5-sharing-a-run)
- [6. Embedding the player on another site](#6-embedding-the-player-on-another-site)
- [7. Consent and usage events](#7-consent-and-usage-events)
- [8. From a real-system run to the Lab page](#8-from-a-real-system-run-to-the-lab-page)

## 1. From visitor to player

Since H68 ([09](09-jugar-sin-cuenta.md), Spanish; [ADR-022](adr/ADR-022-accounts-with-a-password.md)
amendment) a level is played with or without an account. The account is offered after a pass, and
what the browser played goes to it when it is made. From `cb9853d` until then, a level was played
only by someone signed in. Since H102 (09, section 8; ADR-022 amendment of 2026-12-10) that holds
for a sample, one of each kind ([`open.ts`](../apps/web/lib/open.ts)); any other lesson or exercise
asks a visitor for an account first.

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    participant S as Server
    participant BA as Better Auth at /api/auth
    participant DB as Postgres
    V->>S: GET /
    S-->>V: redirect to /es or /en, from Accept-Language
    V->>S: GET /es
    S-->>V: the landing page, figures from landingFigures
    V->>S: GET /es/play/saturation, from a shared or found link
    S-->>V: Play: the case, then the workspace, signed out
    V->>V: runs and a pass, kept in localStorage, marked local
    V->>V: SaveCard under the verdict: keep the progress and the stars
    V->>S: GET /es/register?next=/es/play/saturation, encoded
    S-->>V: AuthPage, with next checked by safeNext
    V->>BA: POST /api/auth/sign-up/email with email, password, name
    BA->>DB: user, account with the password hash, session
    BA-->>V: session cookie, signed in at once
    V->>S: full page load of next
    S-->>V: Play, signed in
    V->>S: PUT /api/progress for every level marked local, then the saved design runs
```

1. `/` redirects to the first language the browser asks for, Spanish by default
   ([`app/page.tsx`](../apps/web/app/page.tsx)). Signed out, `/es` is the landing
   ([`[locale]/page.tsx`](../apps/web/app/[locale]/page.tsx)), whose buttons open `/es/register`
   without `next`; after sign-up that leads to the path ([ADR-028](adr/ADR-028-the-learning-path.md)).
   The landing page's main button opens lesson 1, which needs no account.
2. A level address (a shared link, the sitemap, or "Open this design in the editor" on a replay)
   renders `Play` ([`play/[id]/page.tsx`](../apps/web/app/[locale]/play/[id]/page.tsx)), with or
   without a session for an open one. Signed out, any other renders
   [`Locked`](../apps/web/components/Locked.tsx) instead ([`locked.ts`](../apps/web/lib/server/locked.ts)):
   its links to sign up or sign in carry the address, the place and the fragment in `next`, so the
   same level opens after. A lesson address works the same way. A shared design travels in
   the fragment (`#d=...`) and opens at once. Signed out, `save` marks each level `local`
   ([`progress.ts`](../apps/web/lib/progress.ts)). After a pass,
   [`SaveCard`](../apps/web/components/SaveCard.tsx) offers the account; its links carry the level, and
   the place of a shared link, in `next`. The fragment is left out: after signing in, the level opens on
   the design that was saved.
3. [`AuthPage`](../apps/web/components/AuthPage.tsx) passes `next` through `safeNext`
   ([`next-path.ts`](../apps/web/lib/next-path.ts)): only `/xx/...` paths of this site with an
   optional fragment, never `//`, else `/es`. Someone already signed in goes there at once.
4. [`AuthForm`](../apps/web/components/AuthForm.tsx) calls `authClient.signUp.email` (or
   `signIn.email` on `/login`). Better Auth refuses passwords under 8 characters, a taken address,
   and over 100 requests a minute from one address ([`auth.ts`](../apps/web/lib/server/auth.ts)).
5. On success the page does `window.location.assign(next)`, a full load, so every part is drawn
   again signed in. With GitHub configured, `signIn.social` takes the same `next` as its callback.
6. Signed in, `useProgress` reads the account's progress and sends every level marked `local` at once,
   with `PUT /api/progress`; the server runs each design again. A level solved and then broken sends its
   passing design, from the attempts, before the last one. The mark goes once the server has it; a
   failure leaves it for the next page. Signing out clears the progress from the browser.
   Tested in [`account.spec.ts`](../apps/web/e2e/account.spec.ts).

## 2. Playing a level

```mermaid
sequenceDiagram
    autonumber
    actor P as Player
    participant UI as Play page
    participant W as Worker for runs
    UI->>W: id, scenario, first design, sampleUs 100000
    P->>UI: edits on the canvas, the inspector or the isometric view
    P->>UI: Run, or Ctrl or Cmd plus Enter
    UI->>W: id + 1, scenario, design
    W->>W: loadScenario, loadModel, compile
    alt the design does not load or compile
        W-->>UI: an error code
    else it loads
        W->>W: limitViolations, and nothing runs if any
        W->>W: simulate on the scenario's seed, length and faults
        W->>W: evaluate the objective, then sensitivity if the scenario asks for robustness
        W-->>UI: CheckResult
    end
    UI->>UI: keep only the answer to the latest id
    UI->>P: verdict, chart, timeline, colours at the time cursor
```

1. [`Play`](../apps/web/components/Play.tsx) starts a worker through
   [`useSim`](../apps/web/lib/useSim.ts) and runs a first design at once: one from a replay link,
   else the player's saved design for this scenario version, else the starting design with
   component names in the page's language (`localizedModel`).
2. A level limits what can change: locked components, allowed kinds, the number of components,
   capacity, the traffic itself (`trafficChanged`), what the world gives (`givenChanged`: own work time,
   an outside service's errors, poison messages, a database's contention and reads, the share of
   requests that make each call), and the work it starts with: no starting component taken out
   (`nodeRemoved`) and every starting call still reaching where it went, directly, through new
   components or to a copy (`callRemoved`). A sandbox accepts traffic up to 5,000 req/s
   and up to 4 faults. A broken limit means nothing is simulated and the verdict says why
   (`checkSubmission` in [`check.ts`](../packages/scenarios/src/check.ts)).
3. `evaluate` ([`objective.ts`](../packages/report/src/objective.ts)) checks the success ratio over
   each window, the p99 and rejections. Samples every 100 ms feed the timeline, both views, where a
   failed run broke (`breakPoint`) and why, in figures (`diagnose`), and what a run that passed left spare
   (`surplus`); never the verdict.
4. On a pass: the lesson, what is spare, our solution on request (`localizedSolution`, `diffModels`), how far the design
   holds on request (`stressTraffic`, then the break at that step), a save (flow 4) and, the first time in this browser, `scenarioCompleted`
   with consent (flow 7). "Design review" ([`findings.ts`](../packages/report/src/findings.ts))
   reads the design without running it, only on request: it can reveal part of a level's answer. After a run
   that broke, the findings about the component that gave way and its connections (`findingsAt`) are shown with
   the break, not folded away.

## 3. Comparing two designs

A is the starting design or a pinned one; B is the design on the canvas. Both run on the same
seeds, so the difference comes from the design, not luck ([ADR-004](adr/ADR-004-prng-subflujos.md)).

```mermaid
sequenceDiagram
    autonumber
    actor P as Player
    participant C as Compare card
    participant W as Worker for comparisons
    P->>C: Pin the current design as A, optional
    P->>C: Compare A with B
    C->>W: compare, scenario, A, B, seeds 5
    W->>W: load and compile A, then B, and name the side that fails
    loop seeds: the scenario seed plus 0 to 4
        W->>W: simulate A and B on the same seed
        W->>W: the seed goes to whoever meets the objective, else serves more, else has the lower p99
    end
    W->>W: B is better if it wins at least 80 % of seeds and A wins none, and the reverse
    W->>W: one more pair on the scenario seed for the chart, and each side's broken limits
    W-->>C: comparison, series, limits
    C->>P: verdict, what decided it, table, served per second, difference per seed
```

1. [`Compare`](../apps/web/components/Compare.tsx) has its own worker
   ([`useCompare.ts`](../apps/web/lib/useCompare.ts), `COMPARE_SEEDS = 5`), so "Run" never waits.
   `compare` ([`compare.ts`](../packages/report/src/compare.ts)) decides each seed by the first
   metric that separates the sides: objective met, then success ratio (ties under 0.5 points), then
   p99 (ties under 5 %). Without a clear majority the verdict is `noClearDifference`.
2. A design that breaks the level's limits is still compared, and the card says the level would
   refuse it. Each finished comparison sends `comparisonRun` with its verdict, with consent (flow 7).
3. **Sensitivity** belongs to the verdict, not to the comparison. Eight of the 16 scenarios (levels
   3 and 10, every challenge, every incident) also require the design to hold in 8 of 10 runs.
   `planVariations` ([`sensitivity.ts`](../packages/report/src/sensitivity.ts)) keeps the base case
   and draws nine more from the `Variation` stream: seed plus 1 to 9, traffic and service times
   each multiplied by 0.9, 1 or 1.1. The result reads "Holds in 9 of 10 variations (needs 8)".

## 4. Saving progress and finding it in another browser

```mermaid
sequenceDiagram
    autonumber
    participant UI as Play, first browser
    participant L as localStorage
    participant S as Server at /api/progress
    participant DB as Postgres
    participant B2 as Library, second browser
    UI->>L: ductila.progress.v1: passed, everPassed, design, scenario version
    UI->>S: PUT scenarioId and design
    S->>S: whoAmI: the session and its personal organization
    S->>S: checkSubmission again: the server's own verdict
    S->>DB: upsert progress, ever_passed stays true once true
    Note over B2: the same person signs in elsewhere
    B2->>S: GET /api/progress
    S->>DB: rows of this organization and user
    S-->>B2: result and design per scenario
    B2->>B2: merge with local, the server wins for the levels it knows
    B2->>B2: count solved levels, pick what comes next
```

1. After a run the player asked for, `save` ([`progress.ts`](../apps/web/lib/progress.ts)) writes
   the browser copy, then sends `PUT /api/progress` without waiting; a failure leaves the local copy.
2. The route ([`route.ts`](../apps/web/app/api/progress/route.ts)) never trusts the browser's
   verdict ([ADR-008](adr/ADR-008-replay-y-versionado.md)). `whoAmI` creates the personal
   organization on the first request, under an advisory lock
   ([ADR-011](adr/ADR-011-multi-tenant.md)).
3. On another browser the signed-in home page is the path ([`LearningPath`](../apps/web/components/LearningPath.tsx)),
   and `/exercises` is the [`Library`](../apps/web/components/Library.tsx). Both read the same progress:
   the account's, with the levels played signed out (sent at once, section 1) and older local-only ones
   (uploaded on their next run). The path suggests the
   first step not done; the lessons seen stay in the browser that saw them.
   In [`account.spec.ts`](../apps/web/e2e/account.spec.ts) browser 2 shows "1 de 16 resueltos".

## 5. Sharing a run

```mermaid
sequenceDiagram
    autonumber
    actor P as Player
    participant S as Server
    participant DB as Postgres
    actor V as Viewer, signed out
    participant W as Viewer's worker
    participant A as Engine archive
    P->>S: Create link: POST /api/replays with the envelope
    S->>S: whoAmI, envelope schema, known scenario
    S->>S: reproduceReplay on the engine version that made it
    alt verified, and fewer than 60 this hour
        S->>DB: insert replay: 10-character id, organization, user, envelope
        S-->>P: the short link /es/r/id
    else not verified, or too many
        S-->>P: 422 notVerified or 429 tooMany
        P->>P: the long link /es/replay with the envelope in the fragment
    end
    V->>S: GET /es/r/id
    S->>DB: storedReplay: id format, row, envelope schema, else 404
    S-->>V: ReplayView with the stored envelope, a title and a preview picture
    V->>W: scenario, design, replay
    opt made with an older engine version
        W->>A: import that version's frozen file
    end
    W->>W: checkSubmission on that engine, then fingerprint and verdict compared
    W-->>V: the run, its timeline and a status badge
```

1. "Create link" in [`Play`](../apps/web/components/Play.tsx) builds the envelope with `makeReplay`
   ([`envelope.ts`](../packages/replay/src/envelope.ts)). Signed out, or when the request fails, it
   falls back to `/es/replay#<data>`: JSON, deflate and base64url
   ([`codec.ts`](../packages/replay/src/codec.ts)). `replayShared` carries `stored` true or false.
2. [`POST /api/replays`](../apps/web/app/api/replays/route.ts) stores only what it reproduced, on
   the engine from `engineFor` ([`index.ts`](../packages/engine-archive/src/index.ts)).
3. `/es/r/<id>` needs no account ([`r/[id]/page.tsx`](../apps/web/app/[locale]/r/[id]/page.tsx)).
   Its title names the level and the result, `opengraph-image.tsx` draws the preview, `index: false`.
4. [`ReplayView`](../apps/web/components/ReplayView.tsx) shows `verified` (same engine, scenario
   version, fingerprint and verdict), `engineChanged` (version not in the archive: shown, not
   guaranteed), `scenarioChanged`, `mismatch` (edited, or a bug) or `invalid`. "Open this design in
   the editor" goes to `/es/play/<id>#d=<data>`; signed out, that is flow 1.

## 6. Embedding the player on another site

[ADR-017](adr/ADR-017-embed-licenciable.md). "Share this run", then "Embed in a page", gives the
code to paste (`embedSnippet` in [`Play.tsx`](../apps/web/components/Play.tsx)).

```mermaid
sequenceDiagram
    autonumber
    participant H as Embedding site
    participant PJ as player.js
    participant F as Frame on /embed
    participant S as Server
    H->>PJ: script tag and a ductila-player element: replay, lang, licence
    PJ->>F: sandboxed iframe on /embed/es/r/id?k=key, lazy
    F->>S: GET with Referer: the site's origin
    S->>S: storedReplay, else 404
    S->>S: embedLicensed: key listed in DUCTILA_EMBED_LICENCES, Referer host on its domains
    S-->>F: EmbedLayout and ReplayView, may be framed anywhere, noindex
    F->>F: the replay runs in the frame's own worker, as in flow 5
    alt licensed
        F-->>H: the run and its verdict, without attribution
    else public
        F-->>H: the run, its verdict and a line naming Ductila that opens /es/r/id
    end
```

1. [`player.js`](../apps/web/public/player.js) defines `<ductila-player>`. With `replay` it opens
   `/embed/<lang>/r/<id>`; with `data`, `/embed/<lang>` with the replay in the fragment; `licence`
   becomes `?k=`. The frame is sandboxed with referrer policy `strict-origin-when-cross-origin`, so
   the server learns the embedding site's origin and nothing more of its address.
2. [`embed.ts`](../apps/web/lib/server/embed.ts) reads the licence list: keys of 8 characters or
   more, lowercase domains, `*.example.org` for subdomains; a malformed entry is dropped. No key,
   an unknown key, an unlisted domain or no `Referer` all give the public mode.
3. The embed layout ([`layout.tsx`](../apps/web/app/embed/layout.tsx)) has no navigation and no
   consent banner, so the player never asks and never measures. Every page outside `/embed/` refuses
   to be framed ([`next.config.mjs`](../apps/web/next.config.mjs)). Tested in
   [`embed.spec.ts`](../apps/web/e2e/embed.spec.ts) and
   [`embed.test.ts`](../apps/web/test/embed.test.ts).

## 7. Consent and usage events

[ADR-016](adr/ADR-016-telemetria-y-privacidad.md). Nothing is sent, and no id exists, before a yes.

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor or player
    participant CB as Consent banner
    participant L as localStorage
    participant S as Server at /api/events
    participant DB as Postgres
    CB->>CB: readConsent, and Global Privacy Control counts as no
    alt no answer yet
        CB->>V: yes and no, equally visible
        V->>CB: yes
        CB->>L: ductila.consent.v1 analytics true, ductila.anon.v1 a random UUID
    end
    V->>S: POST version 1, name, anonId, locale, props
    S->>S: Sec-GPC 1 means 204 and nothing stored
    S->>S: parseEvent keeps only the schema's fields, the scenario must exist
    S->>DB: 300 or more events from this id in the last hour means 429
    S->>DB: insert event: no organization, user, IP address or user agent
    S->>DB: about one request in fifty deletes events older than 365 days
    V->>S: privacy page, take the yes back and delete: DELETE anonId
    S->>DB: delete every event of that id
```

1. The banner ([`ConsentBanner.tsx`](../apps/web/components/ConsentBanner.tsx)) appears only when
   the deployment can store events (`DATABASE_URL` set) and the browser has not answered.
2. `track` ([`consent.ts`](../apps/web/lib/consent.ts)) sends with `keepalive` and never delays the
   page: `comparisonRun` from [`Compare.tsx`](../apps/web/components/Compare.tsx),
   `scenarioCompleted` and `replayShared` from [`Play.tsx`](../apps/web/components/Play.tsx).
3. [`POST /api/events`](../apps/web/app/api/events/route.ts) validates against
   [`telemetry.ts`](../apps/web/lib/telemetry.ts), the whole schema, and purges old events with
   `purgeOldEvents` ([`events.ts`](../apps/web/lib/server/events.ts)).
4. On `/es/privacy` the list of events comes from the schema. "No" removes the random id; "Say no
   and delete my events" (`forgetMe`) also sends `DELETE /api/events`. Tested in
   [`telemetry.spec.ts`](../apps/web/e2e/telemetry.spec.ts) and
   [`events.test.ts`](../apps/web/test/events.test.ts).

## 8. From a real-system run to the Lab page

```mermaid
flowchart TB
    EX["experiments.ts<br/>one definition per experiment"]
    RUN["run.ts saturation or retry-storm<br/>Docker: component.mjs, loadgen.mjs"]
    USL["run-usl.ts<br/>Docker: PostgreSQL 16 and pgbench"]
    RAW[("results/raw<br/>one JSON file per real run")]
    ENG["engineRuns<br/>the engine on ENGINE_VERSION, 5 seeds"]
    AN["analyze.ts<br/>summarize, summarizeUsl"]
    SUM[("results<br/>saturation.json, retry-storm.json, usl.json")]
    T{{"lab.test.ts<br/>same engine version, same engine side"}}
    IDX["@strukt/lab<br/>RESULTS, USL_RESULT, PUBLISHED"]
    PAGE["/[locale]/lab page"]
    API["/api/lab/[id]"]
    LAND["landing-figures.ts<br/>pinned by landing.test.ts"]
    EX --> RUN --> RAW
    USL --> RAW
    EX --> ENG --> AN
    RAW --> AN --> SUM
    SUM --> T
    SUM --> IDX --> PAGE & API & LAND
```

1. One definition per experiment ([`experiments.ts`](../packages/lab/src/experiments.ts)) feeds the
   real bench and the engine (`toModel`), so a disagreement cannot come from different parameters.
2. `node packages/lab/src/run.ts saturation` (or `retry-storm`) starts the bench with Docker
   Compose ([`bench/`](../packages/lab/bench/docker-compose.yml)) and writes one raw file per run,
   such as `results/raw/saturation/rps-380-2.json` ([`run.ts`](../packages/lab/src/run.ts)); about
   5 minutes per repetition. [`run-usl.ts`](../packages/lab/src/run-usl.ts) runs pgbench at scale
   10, 15 s at each of 1, 2, 4, 8, 16, 32 and 64 clients, after a warm-up run that is not kept.
3. `node packages/lab/src/analyze.ts` ([`analyze.ts`](../packages/lab/src/analyze.ts)) measures
   both sides the same way and writes the three summaries in [`results/`](../packages/lab/results),
   each stamped with the engine version. After an engine change only this step is needed:
   [`lab.test.ts`](../packages/lab/src/lab.test.ts) fails until the summaries are of the current
   `ENGINE_VERSION` and the engine still gives their engine side.
4. [`index.ts`](../packages/lab/src/index.ts) imports the JSON into the build. The Lab page
   ([`page.tsx`](../apps/web/app/[locale]/lab/page.tsx)) draws both sides and
   [`/api/lab/[id]`](../apps/web/app/api/lab/[id]/route.ts) serves each summary as JSON.
   [`landing.test.ts`](../apps/web/test/landing.test.ts) checks the landing gives each Lab verdict.
