# packages/

Product code. Shared core of every Strukt product line (see `docs/05-mvp.md`, section 5).

| Package | Status | What it is | ADRs |
|---|---|---|---|
| `@strukt/detmath` | First version | Deterministic `exp`, `log`, inverse normal, counter-based random numbers, sampling helpers and output fingerprints. Promoted from the E-4 prototype; its golden fingerprint matched on 12 engine and platform combinations. | 002, 004 |
| `@strukt/engine` | Version 0.9.2 | Discrete-event simulation of a model: integer-microsecond clock, counter-based random numbers. All ten component kinds: source, CDN, gateway (rate limit), load balancer (round robin, least connections, weighted random), service (autoscaling), worker, database (with optional contention and coherency between queries, as in the Universal Scalability Law, read replicas and a connection limit), cache (hit ratio with warm-up), queue and external dependency (error rate). Sync calls with timeouts, orphaned work, retries with backoff, jitter and budget, circuit breakers and bulkheads (`maxConcurrent`). Async calls and queue delivery. Calls that only a share of requests make (`probability`). Injected faults: node down (in-flight work is lost, caches come back empty) and slow node, on one node or on every node of a group; and a partition around a group, where calls across its border are lost. Instances of a service or a worker can pause at a regular interval (`pause`), as in a garbage collection. Queues can hand a failed message out again (`maxDeliveries`) and carry poison messages (`poisonRatio`). | 002–005, 008–010 |
| `@strukt/report` | Version 0.1.0 | Objectives (success ratio over a window, p99), A/B comparison on common random numbers with a per-seed verdict, sensitivity analysis ("holds in 9 of 10 variations") over seed, traffic level and service times, the design review read from the model, and the break point of a run: the first component that filled up or turned calls away, when, and the connected ones that gave way after it, read from the samples, and why the first one gave way, in figures from the same samples (`diagnose`). Results are codes and numbers, never prose. | 004, 012, 015 |
| `@strukt/scenarios` | Version 0.1.0, **format is a draft** | Open scenario format (starting model, run, faults, objective, robustness, limits, bilingual text with an optional case the exercise opens with, reference solution), submission checking, and the ten levels of the first track (capacity, cache, retry budget, async queue, load shedding, circuit breaker, autoscaling, load balancing, queue capacity and a final level that needs two fixes). A test proves each scenario is fair: the starting design fails and the reference solution passes. | 007, 008, 012 |
| `@strukt/replay` | Version 0.1.0 | Replay envelope (scenario, submitted design, engine version, fingerprint), verification by running again on the engine version that made it, and a compact link encoding with size limits for untrusted input. | 008 |
| `@strukt/lab` | Version 0.1.0 | Strukt Lab: two canonical experiments (saturation, retry storm) run on a real system in containers and on the engine with the same parameters, and a third that checks the law the engine uses for database contention against a real PostgreSQL under pgbench. Bench, raw runs, analysis and the published summaries. A test fails when the summaries are not of the current engine. | R-03 |
| `@strukt/engine-archive` | Version 0.1.0 | Every published engine version, frozen as one self-contained file and loaded by its number, in the browser and on the server. Each frozen version keeps the pinned cases and the fingerprints it produced; a test runs them on every check. | 008 |
| `@strukt/model` | First version | Open architecture model format: Zod schema (version 1), validation with language-neutral issue codes, forward-only migrations, JSON Schema export, and the changes from one design to another as codes (`diffModels`). | 006, 012 |

Rules:

- `detmath` and the future `engine` may not call implementation-defined math (`Math.exp`, `Math.log`, `Math.pow`, `Math.random`, `**`, ...). ESLint and a source-scanning test enforce it.
- Durations are integer microseconds.
- A change that alters the `detmath` golden fingerprint breaks replays. It needs an engine version bump (ADR-008).

- The pinned runs in `packages/engine/src/golden.ts` must match on Node and, inside a Web Worker, on Chromium, Firefox and WebKit. If a fingerprint changes, bump `ENGINE_VERSION` and run `pnpm engine:freeze`.
- Files in `packages/engine-archive/versions` are never edited or deleted: saved replays run on them. `pnpm engine:freeze` refuses to freeze a version twice.

Commands, from the repo root: `pnpm check` runs typecheck, lint and tests. `pnpm golden:browsers` runs the pinned cases in three browsers.
