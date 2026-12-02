# packages/

Product code. Shared core of every Strukt product line (see `docs/05-mvp.md`, section 5).

| Package | Status | What it is | ADRs |
|---|---|---|---|
| `@strukt/detmath` | First version | Deterministic `exp`, `log`, inverse normal, counter-based random numbers, sampling helpers and output fingerprints. Promoted from the E-4 prototype; its golden fingerprint matched on 12 engine and platform combinations. | 002, 004 |
| `@strukt/model` | **Draft, pending review** | Open architecture model format: Zod schema (version 1), validation with language-neutral issue codes, forward-only migrations and JSON Schema export. | 006, 012 |

Rules:

- `detmath` and the future `engine` may not call implementation-defined math (`Math.exp`, `Math.log`, `Math.pow`, `Math.random`, `**`, ...). ESLint and a source-scanning test enforce it.
- Durations are integer microseconds.
- A change that alters the `detmath` golden fingerprint breaks replays. It needs an engine version bump (ADR-008).

Commands, from the repo root: `pnpm check` runs typecheck, lint and tests.
