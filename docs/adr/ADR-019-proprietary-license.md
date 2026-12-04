# ADR-019 · Proprietary license, all rights reserved

- **Status:** Accepted (2026-12-04). Supersedes [ADR-018](ADR-018-licencia-motor-y-formatos.md),
  which was never accepted.
- **Decided by:** Diego, on 2026-12-04, choosing "Propietaria tipo Zyrcle" among three options
  (proprietary like Zyrcle; proprietary with the Lab results and format schemas under CC BY 4.0;
  source-available for non-commercial use). Claude proposed the options and the text.
- **Related:** DF-8 in [05-mvp.md](../05-mvp.md), [ADR-017](ADR-017-embed-licenciable.md),
  [ADR-020](ADR-020-documentation-in-the-repository.md)

## Context
The repository had no license, so every right was reserved by default, but the intent was unclear.
ADR-018 proposed opening the model and scenario formats and Strukt Lab, and keeping the engine and
the app proprietary. It stayed proposed. The repository is about to become public, like the owner's
other products (Zyrcle and AICFES), to be read and evaluated. Opening something later is possible;
closing something that was opened is not.

## Decision
- `LICENSE` at the root is the Ductila Proprietary License, the same text as Zyrcle's with the
  product's name: the code may be read and run locally to evaluate it, and nothing else without
  written permission. It covers the engine, the app, the scenarios, the Lab results, the
  documentation and the brand.
- Third-party libraries and fonts keep their own licenses (the fonts' OFL texts are kept beside the
  font files in `apps/web/fonts/`).
- The README's License section says it in two sentences, in both languages.

## Alternatives considered
- **Proprietary, with the Lab results and format schemas under CC BY 4.0.** ADR-018's idea. Rejected
  for now: two licenses in one repository, and the formats are still changing.
- **Source-available for non-commercial use (PolyForm Noncommercial).** More adoption, less control
  while the licensing model (line L5) is untested.

## Consequences
- Contributions from outside need an explicit agreement first.
- Someone who wants to embed or run Ductila commercially needs a written license; the technical side
  of that already exists for the embed ([ADR-017](ADR-017-embed-licenciable.md)).
- Opening the formats or the Lab data later takes a new ADR and a second license file.
