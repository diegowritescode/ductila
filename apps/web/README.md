# apps/web

The web application (Next.js, App Router). First slice of H3.

- `/es` and `/en`: the level list.
- `/es/play/<id>`: a level. The starting design runs at once, so the first thing shown is the failure.
  - Canvas (React Flow): components coloured by utilization, queue bars and call rates at the time cursor.
  - Editing: change a component's or a connection's properties, add components the level allows, connect by dragging between handles, remove.
  - Run: the submission is checked in a Web Worker with `@strukt/scenarios`. The verdict shows the objective checks, robustness and any limit the design breaks.
  - Timeline and chart: requests arriving and served per second, with the measured window shaded.

Run it from the repo root:

```
pnpm dev          # http://localhost:3000
pnpm build:web    # production build
```

Not here yet: the isometric view, accounts, saving, replays and payments.
