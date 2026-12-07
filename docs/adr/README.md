# Architecture decision records

Every decision that would be expensive to undo is written down here: if it is wrong, fixing it means
rewriting the core, invalidating saved data or breaking someone who depends on it. Reversible
defaults (framework, hosting, styling, the landing page) are listed with their reason in section 3
of [05-mvp.md](../05-mvp.md).

ADR-001 to ADR-018 were written in Spanish during planning and stay as they were decided. Records
from ADR-019 on are in English ([ADR-020](ADR-020-documentation-in-the-repository.md)).

## How a decision is recorded

- **One file per decision**, numbered in the order it was written: `ADR-NNN-short-title.md`.
  Sections: Context (why it had to be decided), Decision (what, with the values), Alternatives
  considered, Consequences (what it costs and what it leaves open). The Spanish records add
  "Cómo se verifica".
- **Status and date** first: proposed, accepted, superseded by ADR-NNN.
- **Decided by** next: who proposed it and who confirmed it, with the confirmation quoted when
  there is one. Claude proposes decisions while working on a milestone; Diego confirms them. A
  record stays proposed until he does. Records before ADR-019 have no such line: the founder approved
  them with each planning phase (phases A to E).
- **Accepted records are not rewritten.** A change is either a new record that supersedes the old
  one, or, for a detail, an entry under **Amendments** at the end, with its date and who decided
  it. The text above the amendments stays as it was decided.
- **A decision taken without a record is written afterwards**, with the date it was taken and
  "recorded" with the date it was written.

## Index

| ADR | Decision | Status | Decided by |
|---|---|---|---|
| [001](ADR-001-monorepo-typescript.md) | One TypeScript monorepo for the whole stack | accepted 2026-12-02 | founder, with phase E |
| [002](ADR-002-motor-typescript-determinista.md) | Engine in pure, deterministic TypeScript | accepted 2026-12-02, confirmed by E-4 | founder, with phase E |
| [003](ADR-003-tiempo-entero.md) | Simulated time in integer microseconds | accepted 2026-12-02 | founder, with phase E |
| [004](ADR-004-prng-subflujos.md) | Counter-based random generator with substreams | accepted 2026-12-02 | founder, with phase E |
| [005](ADR-005-eventos-discretos-y-escala.md) | Discrete events, one entity per request | accepted 2026-12-02, corrected by E-4 | founder, with phase E |
| [006](ADR-006-formato-modelo.md) | An open model format | accepted 2026-12-02 | founder, with phase E |
| [007](ADR-007-formato-escenarios.md) | An open, bilingual scenario format | accepted 2026-12-02 | founder, with phase E |
| [008](ADR-008-replay-y-versionado.md) | Replay envelope, engine versions, the server as the authority | accepted 2026-12-02 | founder, with phase E |
| [009](ADR-009-worker-sin-memoria-compartida.md) | Engine in a Web Worker without shared memory | accepted 2026-12-02 | founder, with phase E |
| [010](ADR-010-pruebas-doradas.md) | Golden tests on four engines and two architectures | accepted 2026-12-02 | founder, with phase E |
| [011](ADR-011-multi-tenant.md) | Organisations from day one | accepted 2026-12-02 | founder, with phase E |
| [012](ADR-012-i18n.md) | English and Spanish from day one | accepted 2026-12-02 | founder, with phase E |
| [013](ADR-013-cobro-merchant-of-record.md) | Billing through a merchant of record | proposed (waits for an accountant) | — |
| [014](ADR-014-vistas-isometrica-y-2d.md) | Isometric and 2D views of equal rank, no physics engine | proposed (E-3 validates it) | — |
| [015](ADR-015-supuestos-visibles.md) | No figure without its assumptions | accepted 2026-12-02 | founder, with phase E |
| [016](ADR-016-telemetria-y-privacidad.md) | Telemetry centred on comparisons, private by design | accepted 2026-12-02 | founder, with phase E |
| [017](ADR-017-embed-licenciable.md) | Embeddable player with technical licensing | accepted 2026-12-02 | founder, with phase E |
| [018](ADR-018-licencia-motor-y-formatos.md) | Open formats, proprietary engine | superseded by ADR-019 (never accepted) | — |
| [019](ADR-019-proprietary-license.md) | Proprietary license, all rights reserved | accepted 2026-12-04 | Diego chose it; Claude proposed the options |
| [020](ADR-020-documentation-in-the-repository.md) | Documentation lives in the repository and changes with the code | accepted 2026-12-04 | Diego asked for it and chose the languages; Claude proposed the structure |
| [021](ADR-021-checks-run-locally.md) | The checks run on the owner's machine, not on GitHub Actions | accepted 2026-12-03, recorded 2026-12-04 | Diego |
| [022](ADR-022-accounts-with-a-password.md) | Accounts with an email and a password, and an account to play | accepted 2026-12-03, recorded 2026-12-04 | Diego asked for it; Claude designed it |
| [023](ADR-023-lessons-run-the-engine.md) | Lessons run the real engine and quote its numbers | accepted 2026-12-04 | Diego approved the plan; Claude designed it |
| [024](ADR-024-level-flow-and-stars.md) | A level is played as one thread, and scored in stars by the hints seen | accepted 2026-12-05 | Diego chose stars by hints and folding the comparison; Claude designed it |
| [025](ADR-025-the-e12-study-in-the-product.md) | The E-12 study runs in the product, anonymous, with its criteria fixed in code | accepted 2026-12-05 | Diego asked for the next block and approved the thresholds; Claude designed it |
| [026](ADR-026-the-waitlist-experiment.md) | The waitlist tests four messages, counts visits without identifying anyone, and keeps an address only with an authorization | accepted 2026-12-06 | Diego set the direction and asked to start the step; Claude designed it |
| [027](ADR-027-shared-exercise-links.md) | A shared exercise link names its place, and four steps are counted from it without identifying anyone | accepted 2026-12-06 | Diego took the recommendation for the clips' links (experiment 3); Claude designed the counting |
| [028](ADR-028-the-learning-path.md) | The home page is a path: a lesson, its level, then the real outage that uses it | accepted 2026-12-07 | Diego found the site split and the lessons out of sight; Claude proposed the path (08) |

Later decisions get the next number when they are taken.
