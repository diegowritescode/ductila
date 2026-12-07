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

## Amendment, 2026-12-06: stars by quality, hints apart

Decided by Diego in [06, section 7](../06-correr-como-intento.md#7-decisiones-para-diego) (decisions 3
and 4) and put in the build order by [07](../07-rumbo.md) (section 4, step 4). Claude designed the
measures and proposed the thresholds.

- **Three stars, each for something the design does** (`gradeDesign` in
  [`packages/scenarios/src/grade.ts`](../../packages/scenarios/src/grade.ts)): one for passing, one for
  a cost at most 1.25 times the reference's (`COST_NEAR`), one for holding at least as much extra
  traffic as the reference. The reference itself always gets three, which the library tests check
  for every level, incident and challenge. A sandbox has no reference and gets none.
- **Cost is counted in capacity units, not money** (`designCost` in
  [`packages/report/src/quality.ts`](../../packages/report/src/quality.ts)). For each component: a
  weight for its kind times its slots (instances x concurrency, read replicas as copies), counted in
  the level's own unit for that kind, the concurrency of one instance in the starting design or else in
  the reference. Concurrency runs from 10 to 5,000 slots per instance across the library, so a raw
  count would make an entry point outweigh everything else; in the level's unit, doubling a
  component's concurrency costs as much as doubling its instances. Weights: service and worker 1,
  database 3 per copy, entry point and cache 0.5, CDN 0.5, queue and load balancer 0.25 once, clients and
  outside services 0. An autoscaled service costs the servers it actually had, averaged over a run
  sampled once a second.
- **Margin is the extra traffic held** (`trafficMargin`): every traffic phase multiplied by 1.1, 1.25,
  1.5 and 2, on the level's seed and faults, until the objective is missed. The margin is the last
  step held; 1 means only the level's traffic.
- **Hints take no stars away.** The guide says "Without hints" or "With N hints" next to the stars,
  and the browser sends how many it saw; `progress.no_hints` remembers a solve with none.
- **The server grades the design itself.** `PUT /api/progress` runs `gradeDesign` on a design it finds
  passes, stores it in `progress.grade` (the best is kept) and ignores any stars the browser sends.
  The browser grades in the worker too, right after the verdict, to show which stars were earned and
  why; the run is saved as soon as its verdict arrives, so leaving at once keeps it.
- **The E-12 study's level keeps stars by hints**, as when the study began (ADR-025): its texts, its
  hint button and the stars it records do not change.

Consequences: `progress.stars`, the hint count, is no longer written or read; a level solved before
shows no stars until it runs again, and a design restored on opening is graded again then. A cost
weight or a threshold that turns out wrong changes in one place each, with the library test as the
guard that the reference still gets three.

## Amendment, 2026-12-06: what is spare, measured on the run

The third layer of the verdict in [06, section 3](../06-correr-como-intento.md#3-cada-correr-es-un-intento)
("lo que sobra"), step 4 of [07](../07-rumbo.md). 06 asked for it as new findings of the design review;
Claude measured it on the run instead, for the reason below.

- **Two findings, measured on the run that passed** (`surplus` in
  [`packages/report/src/surplus.ts`](../../packages/report/src/surplus.ts)): `noTraffic`, a component no
  request reached during the run, and `idleAtPeak`, a component the player sizes (service, worker,
  database, entry point, cache) whose busiest 100 ms sample used less than 10 % of its slots
  (`SPARE_SHARE`). They are codes with numbers like every finding (ADR-012), and their texts sit with
  the others.
- **Not read from the design.** The design review works out a component's capacity from its own work
  alone. A front service holds a slot while it waits for the components it calls, so that reading put
  the front service of almost every level's reference under 10 %. On the run, six references still
  show something spare (the API of read-cache, async-queue and endless-backlog, the entry point of
  load-shedding, the authentication service of square-2017, the cache of url-shortener). Those are
  real slack the cost counts, and the note says so: a smaller design costs less but holds less extra
  traffic.
- **Shown with the result, not in the review.** A card under the verdict of a run that passed, each
  name selecting its component. The level's locked components are left out: the player cannot change
  them. A run that fails shows where it broke instead. The E-12 study's level shows nothing.

Consequences: what is spare changes no star and no verdict; it is a pointer, like the review. The share
changes in one place.


## Amendment, 2026-12-07: what matters now comes first, and Next follows the path

On a laptop screen the verdict and the "Where it broke" card fell below the fold. Above them were the brief,
the source, the guide and the design panel. The side column of a level now starts with the guide. Then come
what the last run said (verdict, where it broke, what is spare), the design panel and the attempts. The
brief and the source close it: the case told them before the workspace opened, and the verdict states the
goal's numbers. A sandbox template has no guide, so its brief stays on top. So does the E-12 study's level,
which stays as it was when the study began. "Next" on a passed level opens the next step of the path
([ADR-028](ADR-028-the-learning-path.md)), not the next scenario in the board's order.

## Amendment, 2026-12-07: the level page on a phone

Point 1 of [10](../10-que-mas-construir.md)'s order (Spanish), chosen by Diego on 2026-12-07. Whoever arrives from
a clip opens the exercise on a phone, and [05](../05-mvp.md) had left editing on a phone out. On one column (980 px
or less) the page puts the canvas and the timeline first, then the design card when a box is picked, then the guide,
the verdict and where it broke, then the chart, then the rest. Picking a box scrolls its card into view. On a phone
(600 px or less), as in the lessons, a design laid out wider than tall is drawn as a column, so the boxes stay big
enough to read; only the drawing turns, and the design keeps its own positions. The components to add are one row
that scrolls sideways. Undo, reset and Run stay fixed at the bottom of the screen; redo has no room there. The
consent notice is smaller. A computer's page does not change.

## Amendment, 2026-12-07: predict before running

Point 4 of [10](../10-que-mas-construir.md)'s order (Spanish), idea 7. Diego answered its question 3 on 2026-12-07:
the prediction can be skipped. The lessons already ask the learner to predict before each reveal; a level did not,
so a player could change things at random and run until something passed. Now, at step 3, before the first run the
player asks for in a visit, the guide asks "where will it break?". The choices are the components of the design about
to run, except the traffic's source, and "It passes". A link beside them runs without predicting, and so does Run in
the header or the keyboard. After the run the guide says what became of the prediction: right when the run passed
and the player said it would, or when the component they picked is where the run broke first; wrong otherwise,
including a design refused for breaking a limit. The attempt keeps the component named and whether it was right, in
this browser, so the attempts card can say "You predicted it." It is asked once per visit: later runs show the
plain Run button. No stars depend on it. Not in a sandbox, which has nothing to solve, nor in the E-12 study's
level, which stays as it was when the study began.
