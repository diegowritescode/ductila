# Repository guide

How the monorepo is organised, the conventions every change follows, and how to run it locally.
Operation and deploys: [infrastructure.md](infrastructure.md). Decisions: [adr/](adr/README.md).

> Checked against commit `793b72f` (2026-12-04); the layout, the ignored files and the deploy steps
> were checked again against commit `0245b0b` on branch `h16/self-host`. When this page and the code
> disagree, the code is right.

## Layout

```
strukt/                       codename; the product is Ductila (ADR-001: one TypeScript monorepo)
├── apps/
│   └── web/                  Next.js 15 app, React 19; the only part that is deployed
│       ├── app/[locale]/     pages in en and es: home, play/<id>, learn/<id>, replay, r/<id>, lab,
│       │                     model, privacy, login, register (ADR-012); internal/audit, closed in
│       │                     production
│       ├── app/api/          route handlers: auth, events, health, lab, progress, replays
│       ├── app/embed/        pages the embeddable player frames (ADR-017)
│       ├── components/       canvas, isometric view, inspector, compare, board, lesson player;
│       │                     landing/ for the signed-out home page
│       ├── lib/              interface text, hooks, lessons, sim.worker.ts (the engine in a Web
│       │   │                 Worker, ADR-009)
│       │   └── server/       settings, database pool and schema, sign-in, sessions, embed licences
│       ├── scripts/          migrate.mjs: creates or updates every table
│       ├── test/             API route tests against Postgres (Vitest)
│       ├── e2e/              Playwright tests in Chromium, Firefox and WebKit
│       ├── fonts/            font files with their licences, read at build time
│       └── public/           player.js, the <ductila-player> element
├── packages/                 the shared core, TypeScript source (packages/README.md)
│   ├── detmath/              deterministic math and counter-based random numbers (ADR-002, 004)
│   ├── model/                open model format: Zod schema v1, migrations, JSON Schema (ADR-006)
│   ├── engine/               discrete-event engine 0.9.2 and its pinned cases (ADR-002 to 005)
│   ├── engine-archive/       every published engine, frozen: 0.3.0 to 0.9.2 (ADR-008)
│   ├── report/               objectives, A/B comparison, sensitivity, design review (ADR-015)
│   ├── scenarios/            scenario format; library/ holds 17 levels, 3 challenges,
│   │                         4 incidents, 2 AI proposals and 5 sandbox templates (ADR-007)
│   ├── replay/               replay envelope, link codec, verification (ADR-008)
│   └── lab/                  Strukt Lab: bench, raw runs, published results/
├── tools/
│   ├── archive/freeze.mjs    pnpm engine:freeze (ADR-008)
│   ├── golden/               pnpm golden:browsers: pinned cases in three browsers (ADR-010)
│   ├── audit/run.ts          pnpm scenario:audit: is a scenario ready to ship (10, idea 15)
│   └── ci/local.mjs          pnpm ci:local: every check; result as the status ci/local (ADR-021)
├── deploy/                   production on the owner's server: compose.yml, deploy.sh, ship.sh
│                             (pnpm ship), study.sh (pnpm study), backup.sh; the runbook is deploy/README.md
├── brand/                    logo files, the three proposals, build-brand.mjs, design system
├── docs/                     this documentation; planning 00 to 05, research/, experiments/; adr/
├── artifacts/                HTML twins of planning documents 01 to 05, of two experiment
│                             documents and of the brand personality proposals
├── experiments/              throwaway prototypes of E-3, E-4 and E-9; not product code
├── .github/workflows/        ci.yml (by hand only since 185f412), e4-determinism.yml
├── Dockerfile                the production image: builds apps/web, runs next start as user node
└── .dockerignore             what the image build leaves out
```

Ignored: `node_modules`, `dist`, `apps/web/.next`, `*.tsbuildinfo`, every `.env*` except
`.env.example` (so `deploy/.env` on the server too), `*.log` (so `deploy/history.log`),
`deploy/neon.url` (the old database's connection string, read once on the server in the move; no
longer read), `.vercel` (the link to the deleted Vercel project, which an old clone may still have), `.ci-local/` (logs of `pnpm ci:local`), `apps/web/e2e/.*` (server log, report,
traces), `test-results`, `playwright-report` ([.gitignore](../.gitignore),
[apps/web/.gitignore](../apps/web/.gitignore)).

## Where a change goes

| You change | Also change |
|---|---|
| The engine's results (`packages/engine/src`, `packages/detmath/src`) | `ENGINE_VERSION` in `packages/engine/src/engine.ts`, a pinned case in `golden.ts`, `pnpm engine:freeze`, `node packages/lab/src/analyze.ts`; the archive and Lab tests fail until both ran ([infrastructure.md](infrastructure.md), runbook 8.4; ADR-008, ADR-010). Never edit a file in `packages/engine-archive/versions` |
| The model format | `SCHEMA_VERSION` in `packages/model/src/schema.ts` and a forward step in `migrate.ts`; steps are never edited after release, and saved designs and replays are model documents (ADR-006) |
| The scenario format | `SCENARIO_SCHEMA_VERSION` in `packages/scenarios/src/schema.ts`; the format is still a draft (ADR-007) |
| A scenario (`packages/scenarios/library/*.json`) | its `version` when its outcome changes (level 10 is at 2, `ab966df`); text in English and Spanish; a reference solution. [scenarios.test.ts](../packages/scenarios/src/scenarios.test.ts) proves the starting design fails and the solution passes, that both languages are complete, and that the design review finds the cause; `pnpm scenario:audit <id or file>`, or the internal page `/<locale>/internal/audit` in development, says whether it is ready to ship (the usual tricks fail, the case's seconds are moments of the run), and [audit.test.ts](../packages/scenarios/src/audit.test.ts) runs it on the library |
| A route under `apps/web/app/api/` | a test in `apps/web/test/`, [api.md](api.md); an e2e test when a page depends on it |
| A table or column | `APP_SCHEMA` in `apps/web/lib/server/db.ts` (or the better-auth options in `auth.ts`), so `scripts/migrate.mjs` creates it; the truncate list in `test/setup.ts`; the table list in `app/api/health/route.ts` if the app needs it; nothing for production, where every deploy migrates (runbook 8.2); [database.md](database.md) |
| A setting | `apps/web/lib/server/env.ts`, `.env.example`, the test settings in `playwright.config.ts` and `test/setup.ts`, `deploy/compose.yml` and `deploy/.env.example` (the app sees only what compose passes), [infrastructure.md](infrastructure.md) section 5 |
| User-facing text | both locales: `lib/i18n.ts`, `lib/site-text.ts`, `lib/pages.ts`, `components/landing/text.ts`; scenario text inside the scenario (ADR-012) |
| A figure on the landing page | nothing by hand: it is computed in `lib/landing-figures.ts`. Update the pinned values in [apps/web/test/landing.test.ts](../apps/web/test/landing.test.ts) and say why in the commit |
| An analytics event | `apps/web/lib/telemetry.ts`, with its declared purpose; the privacy page lists it from there (ADR-016) |
| A check | `tools/ci/local.mjs`; `ci.yml` too while it describes the same checks |
| A logo or colour | `node brand/build-brand.mjs <tools>`, which rewrites `brand/` and its two copies in `apps/web` ([brand/README.md](../brand/README.md)) |
| A decision that is expensive to undo | an ADR, or an amendment to one ([adr/README.md](adr/README.md)) |

## Conventions

**Languages.** Code, comments, commit messages and repository documents in English. The planning
documents ([00](00-contexto-fundador.md) to [05](05-mvp.md), `research/`, `experiments/`) and
ADR-001 to ADR-018 were written in Spanish and stay as the record of what was decided then. The
product is in Spanish and English: every page exists under `/es` and `/en`, and Spanish is the
default ([ADR-012](adr/ADR-012-i18n.md), [ADR-020](adr/ADR-020-documentation-in-the-repository.md)).

**Units.** Simulated time is integer microseconds; the model schema rejects a non-integer duration
([ADR-003](adr/ADR-003-tiempo-entero.md), `packages/model/src/model.test.ts`). Results are codes and
numbers, never prose; the interface turns them into text.

**Determinism.** `detmath` and `engine` may not call `Math.exp`, `Math.log`, `Math.pow`,
`Math.random`, `**` or any other implementation-defined math. ESLint enforces it
([eslint.config.js](../eslint.config.js), [ADR-002](adr/ADR-002-motor-typescript-determinista.md)).

**TypeScript.** `strict` and `noUncheckedIndexedAccess` everywhere; the packages add
`exactOptionalPropertyTypes`, `noImplicitOverride` and `verbatimModuleSyntax`
([tsconfig.json](../tsconfig.json), [apps/web/tsconfig.json](../apps/web/tsconfig.json)). Packages
import their own files with explicit `.ts` extensions and ship source, which Next compiles.

**Tests.** Every behaviour change comes with a test. Unit tests sit next to the code
(`packages/*/src/*.test.ts`). API tests call the route handlers against a real Postgres database.
End-to-end tests drive the production build in three browsers and fail on any console error. The
golden runs check the pinned fingerprints on Node and in three browsers. Each scenario has a
fairness test, and the landing page's figures are pinned.

**Commits.** Conventional Commits with an optional scope: `feat`, `fix`, `test`, `ci`, `docs`,
`chore`, and `experiment(e4)` for throwaway work. The subject is a plain sentence of what changed
(`feat: engine 0.4.0 with bulkheads and database contention`); the body says why, with the numbers
that matter. One logical change per commit.

**Branches and pull requests.** One branch per piece of a milestone, named `hNN/topic`
(`h10/engine-db`, `h11/brand`), and `fix/topic` for a fix on its own (`fix/health-schema`). Each
branch becomes one pull request, checked with `pnpm ci:local` and merged by the owner with a merge
commit. A merge to `main` does not deploy to the server: the owner runs `pnpm ship` afterwards
([infrastructure.md](infrastructure.md), runbook 8.1).

**Decisions and docs.** A change that moves behaviour, schema, configuration or operation updates
the affected documents in the same commit. Every document says what commit it was checked against
and that the code wins when they disagree; a document that falls behind says so at the top
([ADR-020](adr/ADR-020-documentation-in-the-repository.md)).

## Run it locally

Prerequisites: Node 24 (the version the workflow, Strukt Lab and the production image use; the
root asks for `>=22`, and `migrate.mjs` runs TypeScript files directly), pnpm 9.12.0, Docker for
Postgres and `pnpm ci:local`, and the Playwright browsers for end-to-end and golden runs.

```bash
pnpm install
pnpm exec playwright install chromium firefox webkit

# Postgres for accounts (optional: without it the app runs with accounts off)
docker run -d --name strukt-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=strukt -p 54329:5432 postgres:17-alpine
cp apps/web/.env.example apps/web/.env.local   # then set BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm --filter @strukt/web migrate

pnpm dev                     # http://localhost:3000
pnpm check                   # typecheck, lint, unit tests
pnpm golden:browsers         # pinned cases in a Web Worker on Chromium, Firefox and WebKit

# API and end-to-end tests need a database whose name ends in _test
docker exec strukt-pg psql -U postgres -c "create database strukt_test"   # once
TEST_DATABASE_URL=postgres://postgres:dev@localhost:54329/strukt_test pnpm test:api
TEST_DATABASE_URL=postgres://postgres:dev@localhost:54329/strukt_test pnpm test:e2e

pnpm ci:local                # everything, before asking for a merge (runbook 8.5)
```

`pnpm test:e2e` builds the app and serves it on port 4311; `pnpm ci:local` starts its own database
on port 54331. Route by route, the app is described in [apps/web/README.md](../apps/web/README.md);
the packages in [packages/README.md](../packages/README.md); Strukt Lab's bench in
[packages/lab/README.md](../packages/lab/README.md).
