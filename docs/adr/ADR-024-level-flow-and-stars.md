# ADR-024 · A level is played as one thread, and scored in stars by the hints seen

- **Status:** Accepted (2026-12-05)
- **Decided by:** Diego, after trying the level page: "hay bastantes botones, pero no entiendo el
  hilo", "no entiendo que significa el A contra el B", "algo lineal, como continuar, que te de un
  puntaje". Of the options Claude offered, Diego chose stars by hints and renaming and folding the
  comparison. Claude designed it.
- **Related:** [ADR-008](ADR-008-replay-y-versionado.md), [ADR-015](ADR-015-supuestos-visibles.md),
  [ADR-023](ADR-023-lessons-run-the-engine.md)

## Context
The level page grew one card at a time: the brief, the verdict, a share card, the lesson, the
design, a comparison of "A" and "B", the design review, export and import, and hints. Every card
was useful, but the page did not say what to do first or what came after solving. "A" and "B"
meant nothing to someone who had not read the comparison's note. Solving a level ended on the same
page with no way forward except the back link, and there was nothing to tell a clean solve from one
helped by every hint.

## Decision
- **A guide card leads the side panel** ([`LevelGuide.tsx`](../../apps/web/components/LevelGuide.tsx)).
  It shows four steps: see it fail, change the design, run it, result. It says what to do now and
  offers one button for it.
  - *See it fail:* the starting design has just run and failed. A button moves on.
  - *Change the design:* nothing to run until the design differs from the one that ran. After a
    failed run the step says so ("It does not hold yet") and points at the verdict below for why.
  - *Run it:* the design on the canvas differs from the one that ran (compared as JSON, so moving
    a box does not count). The guide offers "Run".
  - *Result:* the stars, what to take away (the level's `lesson` text, which had its own card), and
    "Next", which opens the next scenario in the board's order: the next level, then the first
    incident after the last level, and so on. "Back to the levels" goes to the board.

  A design changed after solving goes back to *Run it*. A design that was already solved and
  restored on opening goes straight to *Result*, with the best stars saved. A sandbox has nothing
  to solve and gets no guide; its ideas keep their card.
- **Hints are inside the guide**, one at a time, as before. Each button says how many stars would be
  left ("Show a hint (you would get 2 stars)"), and before the first one the rule is written out.
- **Stars: 3 without hints, 2 with one, 1 with more.** They are counted at the run that solves the
  level, from the hints seen until then in this visit. The best count is kept per level: in
  `localStorage` with the rest of the progress, and on the server in `progress.stars` when signed
  in. The board shows them on solved levels.
- **The server takes the browser's word for the stars, and only for a design it finds solves the
  level.** Hints are shown in the browser, so the server cannot count them; ADR-008 still holds for
  the verdict. `PUT /api/progress` accepts `stars` from 1 to 3 (400 otherwise), stores it only when
  its own run passes, and keeps `greatest(old, new)`. Stars are a player's own score, not a
  credential: a player who forges them only fools themselves.
- **Everything not needed to get through the level is folded under "More tools"**: the comparison,
  the share card, the design review, and export, import and the keyboard shortcuts (a card of its
  own, "Design file"). The comparison names the designs "Starting" (or "Reference" once pinned) and
  "Yours" instead of A and B, explains in one sentence what it does, and says "variations" instead
  of "seeds".

## Consequences
- The page now has one obvious next action at every moment, and the header keeps "Run" for those who
  do not use the guide (and Ctrl/⌘ + Enter).
- `progress` gets a column, added by an `alter table ... add column if not exists` line in
  `APP_SCHEMA`, so the next deploy adds it (runbook 8.2). Rows saved before stay `null`: a level
  solved before stars existed shows no stars until it is solved again.
- Stars earned while signed out are kept in the browser and merged with the server's (the best of
  the two) when signing in; the server learns them at the next solving run.
- The comparison, the share link and the design review are one click further away. The e2e tests
  open "More tools" first (`openTools` in [`e2e/helpers.ts`](../../apps/web/e2e/helpers.ts)).
