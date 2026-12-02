# packages/

Product code. Shared core of every Strukt product line (see `docs/05-mvp.md`, section 5).

| Package | Status | What it is | ADRs |
|---|---|---|---|
| `@strukt/detmath` | First version | Deterministic `exp`, `log`, inverse normal, counter-based random numbers, sampling helpers and output fingerprints. Promoted from the E-4 prototype; its golden fingerprint matched on 12 engine and platform combinations. | 002, 004 |
| `@strukt/engine` | Core, version 0.1.0 | Discrete-event simulation of a model: integer-microsecond clock, counter-based random numbers, bounded queues, sequential synchronous calls, timeouts, orphaned work, retries with backoff, jitter and budget, external dependencies with an error rate. Supports `source`, `gateway`, `service`, `worker`, `database` and `external`; `cdn`, `loadBalancer`, `cache`, `queue` and async edges come next. | 002–005, 008–010 |
| `@strukt/model` | First version | Open architecture model format: Zod schema (version 1), validation with language-neutral issue codes, forward-only migrations and JSON Schema export. | 006, 012 |

Rules:

- `detmath` and the future `engine` may not call implementation-defined math (`Math.exp`, `Math.log`, `Math.pow`, `Math.random`, `**`, ...). ESLint and a source-scanning test enforce it.
- Durations are integer microseconds.
- A change that alters the `detmath` golden fingerprint breaks replays. It needs an engine version bump (ADR-008).

- The pinned runs in `packages/engine/src/golden.ts` must match on Node and, inside a Web Worker, on Chromium, Firefox and WebKit. If a fingerprint changes, bump `ENGINE_VERSION`.

Commands, from the repo root: `pnpm check` runs typecheck, lint and tests. `pnpm golden:browsers` runs the pinned cases in three browsers.
