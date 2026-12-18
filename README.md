<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/ductila-mark-dark.svg" />
  <img src="brand/ductila-mark.svg" width="76" alt="Ductila" />
</picture>

# Ductila

**Design systems that bend without breaking.**

You get a software architecture that fails under load. You watch it give, second by second, change
it, and run it again until it holds. In the browser, with numbers you can check.

[![Live](https://img.shields.io/badge/live-ductila.deviego.xyz-0F3B46)](https://ductila.deviego.xyz)
[![Engine](https://img.shields.io/badge/engine-0.9.2%20deterministic-B8632B)](packages/README.md)
[![Tests](https://img.shields.io/badge/tests-311%20%2B%2061%20browser%20journeys-3FA48F)](docs/repository.md)
[![Decision records](https://img.shields.io/badge/decision%20records-22-0F3B46)](docs/adr/README.md)
[![License](https://img.shields.io/badge/license-proprietary-555)](LICENSE)

[**Live**](https://ductila.deviego.xyz) · [Documentation](docs/README.md) ·
[Architecture](docs/architecture.md) · [Decisions](docs/adr/README.md) ·
[Lab results](packages/lab/README.md) · [Leer en español](README.es.md)

<img src="docs/assets/readme/social-preview.png" alt="Ductila: «Design systems that bend without breaking». Beside it, the 3D scene of level 1 breaking under load, that run's verdict («It did not hold») and the comparison that proves the fix on the same traffic" width="100%" />

</div>

## What it does

Every scenario starts as a design that breaks: an API that cannot keep up, a cache that stampedes,
retries that turn a blip into an outage. You draw the fix on a canvas (more instances, a queue, a
circuit breaker, backoff with a budget), run it, and the engine tells you whether it now meets the
objective, with the requests served, the latency and where the queue built up.

The point is the comparison, not the prediction. Two designs get exactly the same traffic and the
same random numbers, over several seeds, so "yours is better" means yours is better, not luckier. Every
figure says the engine version and the assumptions it rests on.

| What there is | What it teaches | Where |
|---|---|---|
| 17 levels | One idea each, in order: capacity, caching, retries, queues, load shedding, autoscaling, losing a zone, too many connections, messages that always fail, read replicas, what a page can do without, a retry that charges twice, a balancer that checks | `/play/<level>` |
| 5 real incidents | Simplified models of failures that a company described in public | `/play/<incident>` |
| 3 interview challenges | Classic system design questions, as designs that must hold under variations | `/play/<challenge>` |
| 2 AI proposals | Designs an AI assistant drew and explained well, to run, doubt and fix | `/play/<proposal>` |
| A sandbox | 5 working designs to load, break and compare freely | `/play/<template>` |
| Compare | Your design against the starting one, with the same traffic, over 5 seeds | in every scenario |
| Replays | A short link that re-runs the exact same simulation for anyone, signed in or not | `/r/<id>` |
| Embed | The replay player on another site, with attribution or a licence | `/embed/...` |
| Strukt Lab | The engine against a real system, published whether they agree or not | [`/lab`](https://ductila.deviego.xyz/en/lab) |

## How it works

```mermaid
flowchart LR
    U((Player)) -->|draws| D["Design<br/>2D canvas or isometric view"]
    D --> M["Model JSON<br/>validated by Zod"]
    M --> W[["Web Worker<br/>discrete-event engine"]]
    S["Scenario<br/>traffic, seed, objective"] --> W
    W --> R["Run<br/>per-second metrics"]
    R --> V{"Objective met?"}
    V -->|no| D
    W -->|same seeds, A and B| C["Comparison<br/>wins on N of 5 seeds"]
    R --> E["Replay envelope<br/>model + scenario version + engine version"]
    E --> SV["Server re-runs it<br/>and checks the fingerprint"]
    SV --> L((Short link, embed))
```

The engine simulates every request as its own entity in integer microseconds, with a counter-based
random generator split into substreams. The same model, seed and engine version give the same run,
byte for byte, in every browser. A replay stores the design, the scenario and its version (which
fix the traffic and the seed), the engine version and the fingerprint of the run, so the server can
run it again and refuse one that was tampered with.

## Screens

<table>
  <tr>
    <td valign="top"><img src="docs/assets/readme/landing-queue.jpg" width="430" alt="The landing page's model of level 1: the queue in front of the API is full, red requests are turned away, and a label says «It did not hold, 82.61 %, p99 251 ms»" /><br/><sub><b>The landing page.</b> Level 1 plays as you scroll; its figures come from the engine, not from copy.</sub></td>
    <td valign="top"><img src="docs/assets/readme/board.jpg" width="430" alt="The board of levels: «Your levels, 0 of 16 solved», the next level to play, and cards for levels 1 to 8" /><br/><sub><b>The board.</b> What to play next, progress, and one tab per kind of scenario.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/level.jpg" width="430" alt="Level 1 in the 2D editor: a client sends 1,230 calls per second to an API whose queue is full; beside it the guide, at step 1 of 4, says «As it is, it does not hold», and the verdict «It did not hold»" /><br/><sub><b>A level.</b> The starting design fails: 82.6 % served against a goal of 99 %. The guide says what to do next.</sub></td>
    <td valign="top"><img src="docs/assets/readme/isometric.jpg" width="430" alt="The same level in the isometric view after the fix, with the verdict «It held»" /><br/><sub><b>The isometric view.</b> The same model as a maquette; a second instance and it holds.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/compare.jpg" width="205" alt="The comparison panel: «Yours is better», it wins in 5 of 5 variations, 82.9 % against 100.0 % served" /> <img src="docs/assets/readme/landing-phone.jpg" width="205" alt="The landing page on a phone" /><br/><sub><b>Compare, and the phone.</b> The starting design and yours get the same traffic; the landing page on a 390 px screen.</sub></td>
    <td valign="top"><img src="docs/assets/readme/lab.jpg" width="430" alt="The Lab page: «Lab: the engine against a real system», with the method and the first experiment" /><br/><sub><b>Strukt Lab.</b> Each experiment runs on real processes over HTTP and in the engine, with the same parameters.</sub></td>
  </tr>
</table>

## Built to be trusted

- **The same run, every time.** Time is an integer number of microseconds and randomness comes
  from seeded substreams, so 11 golden runs give the same fingerprint in Chromium, Firefox and
  WebKit, on macOS and on Linux ([ADR-003](docs/adr/ADR-003-tiempo-entero.md),
  [ADR-004](docs/adr/ADR-004-prng-subflujos.md), [ADR-010](docs/adr/ADR-010-pruebas-doradas.md)).
- **Old replays keep playing.** Every engine version that shipped is frozen in
  `packages/engine-archive`, and a replay runs on the version that made it
  ([ADR-008](docs/adr/ADR-008-replay-y-versionado.md)).
- **Checked against a real system, misses included.** Strukt Lab publishes both sides of each
  experiment. Saturation and the retry storm agree. The database contention model does not: at 8
  clients the engine is 19.4 % below the real system, beyond the 15 % limit fixed beforehand, and
  the Lab page says so. The same page checks the engine against the formulas of queueing theory
  (Erlang C, Pollaczek-Khinchine, M/M/c/K, Little's law) for four simple systems: within 2 %.
- **Fair comparisons.** A and B share their random numbers, and the verdict counts seeds won, so a
  lucky run cannot decide it.
- **Every scenario is tested to fail and to be fixable.** For each one, the starting design fails
  and the reference solution passes, in the test suite (`packages/scenarios`).
- **No figure without its assumptions.** Results name their seeds, the engine version and what
  the model leaves out ([ADR-015](docs/adr/ADR-015-supuestos-visibles.md)); `/model` explains it.
- **Private by design.** Nothing is measured before a yes, and both answers weigh the same: three
  events, a random identifier, no IP address
  ([ADR-016](docs/adr/ADR-016-telemetria-y-privacidad.md)).

## By the numbers

- **27 broken designs** to fix (17 levels, 5 real incidents, 3 interview challenges, 2 AI proposals) and
  5 sandbox templates, each in English and Spanish.
- **311 unit and API tests**, and **61 browser journeys** run in Chromium, Firefox and WebKit.
- **11 golden runs** checked bit for bit in three browsers and two operating systems.
- **12 frozen engine versions**, from 0.3.0 to 0.9.2.
- **22 decision records**, each with its context, the alternatives and who decided
  ([docs/adr](docs/adr/README.md)).
- **3 Lab experiments** against a real system, with the raw data
  ([packages/lab/results](packages/lab/results)).

## Tech

![TypeScript](https://img.shields.io/badge/TypeScript_5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_24-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![React Flow](https://img.shields.io/badge/React_Flow_12-FF0072?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber_9-000000?style=flat-square)
![Framer Motion](https://img.shields.io/badge/Framer_Motion_12-0055FF?style=flat-square&logo=framer&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_4-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-000000?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest_2-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm_9-F69220?style=flat-square&logo=pnpm&logoColor=white)

## Repository

```
apps/web               Next.js app: the landing page, levels, the editor and isometric view,
                       compare, replays, accounts, the Lab page, the embed, the API routes
packages/detmath       Math that gives the same bits in every JavaScript engine
packages/engine        The discrete-event engine, run in a Web Worker
packages/engine-archive  Every engine version that shipped, frozen for old replays
packages/model         The model format: Zod schema and JSON Schema
packages/scenarios     Levels, incidents, challenges and sandbox templates, with their checks
packages/replay        The replay envelope and its fingerprint
packages/report        Verdicts, comparisons and the design review
packages/lab           Strukt Lab: experiments against a real system and their results
tools                  Local CI, golden runs in three browsers, the engine archive
deploy                 Docker Compose and the scripts that run production on the owner's server
brand                  Logo, symbol and the files that build them
docs                   Architecture, flows, API, database, operation, security, decisions, history
experiments            Throwaway prototypes from planning (E-3, E-4, E-9), not product code
```

## Run it locally

Node 24 and pnpm 9. Without a database the app runs with accounts off: progress stays in the
browser. Details in [apps/web/README.md](apps/web/README.md).

```bash
pnpm install
pnpm dev                  # http://localhost:3000
```

The checks, as they run before every merge ([ADR-021](docs/adr/ADR-021-checks-run-locally.md)):

```bash
pnpm check                # types, lint, unit tests
pnpm ci:local             # everything: API, three browsers, golden runs, a Linux container
```

## Documentation

| I want to | Read |
|---|---|
| Understand what Ductila is and how its parts fit | [Architecture](docs/architecture.md) |
| Follow a level, a comparison or a shared replay step by step | [Flows](docs/flows.md) |
| Call the API | [API reference](docs/api.md) |
| Know every table and who writes it | [Database](docs/database.md) |
| Deploy, operate or roll it back | [Infrastructure and runbooks](docs/infrastructure.md) |
| See what is protected and how | [Security](docs/security.md) |
| Work on the code | [Repository guide](docs/repository.md) |
| Know why something is the way it is | [Decision records](docs/adr/README.md) |
| See how it got here | [History](docs/history.md) |

<details>
<summary><b>Status, milestone by milestone</b></summary>

See [history.md](docs/history.md#milestones-at-a-glance) for the table of milestones (H0 to H13),
each with its pull request and date. In short: the engine, the 21 scenarios, compare, replays, the
isometric view, accounts, the embed and Strukt Lab are live at
[ductila.deviego.xyz](https://ductila.deviego.xyz). Password sign-in, the board and this landing
page are on a branch, not merged yet. Billing is not built
([ADR-013](docs/adr/ADR-013-cobro-merchant-of-record.md) is proposed).

</details>

## From a plan to a product

Ductila started on 1 December 2026 as a plan, under the codename Strukt: five phases, from the full
product down to an MVP without stoppers, each approved before the next
([planning.md](docs/planning.md), in Spanish). The code came after, in milestones, one pull request
each. The codename survives in the package names (`@strukt/*`). [History](docs/history.md) tells
how it went.

## Brand

The logo is the d that gives: a lowercase d whose stem is bent over, in copper, the ductile metal.
Files, colours and rules are in [brand/README.md](brand/README.md).

## License

Proprietary, all rights reserved. The code is public to be read and evaluated, not reused: see
[LICENSE](LICENSE) and [ADR-019](docs/adr/ADR-019-proprietary-license.md). Third-party libraries
and fonts keep their own licenses.
