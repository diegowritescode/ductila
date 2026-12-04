# ADR-020 · Documentation lives in the repository and changes with the code

- **Status:** Accepted (2026-12-04)
- **Decided by:** Diego asked on 2026-12-04 for the documentation and the repository to follow the
  standard of his Zyrcle and AICFES repositories ("quiero que tu te bases en esos repos y su
  estructura, para que tu estructures tus docs, de esa misma manera"), and chose the language
  option "Inglés + README.es.md". Claude proposed the structure.
- **Related:** [ADR-012](ADR-012-i18n.md), [ADR-019](ADR-019-proprietary-license.md)

## Context
Until now the root README was a planning index in Spanish: phases A to E, links to private pages
and local files, and a status ten milestones behind the code. What the system is, how it runs and
why it is that way was spread over the planning documents, the per-package READMEs and chat
history. The repository is about to become public, and work happens in milestones that the owner
reviews afterwards.

## Decision
- **The README is the product page**: what Ductila does, how it works (one Mermaid diagram),
  screens, numbers, tech, layout, how to run it, a documentation table, status by milestone and the
  license. `README.md` is in English and `README.es.md` is its Spanish twin; each links to the other.
- **`docs/` holds the project's knowledge**, mapped by `docs/README.md` (dated status, an "I want to
  | Read" table, a glossary): architecture, flows, API, database, infrastructure with runbooks,
  security, repository guide and history. Diagrams are Mermaid blocks, so they change in the same
  diff as the code.
- **Every page says what it was checked against** (a commit and a date) and that the code wins when
  they disagree. A page that falls behind says so at the top.
- **A commit that changes behaviour, schema, configuration or operation updates the affected pages
  in the same commit.**
- **Languages.** Code, comments, commits and new repository documents in English. The planning
  documents (`docs/00` to `docs/05`, `docs/research`, `docs/experiments`) and ADR-001 to ADR-018
  were written in Spanish and stay as the record of what was thought then. The product is in
  Spanish and English (ADR-012).
- **ADRs** gain a **Decided by** line and an **Amendments** rule; accepted records are not
  rewritten (see [README.md](README.md)).

## Consequences
- Reviews check documentation like code.
- Decisions taken before this rule without a record were written afterwards (ADR-021, ADR-022),
  with the date each was taken.
- The HTML twins in `artifacts/` stay as they are: they belong to the planning phase.
