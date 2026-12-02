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

  - Isometric view (three.js, orthographic camera): the same run drawn as structures. Colour is utilization, tanks and troughs fill with the queue, cracks follow recent saturation and close when it eases, a structure tilts after several seconds of sustained overload. Everything is derived from the samples at the time cursor, with no physics engine. Read-only for now.

- `/es/replay#<data>`: a shared run. The link carries the design in its fragment; opening it runs the same simulation and shows whether the fingerprint matches the one recorded. "Open this design in the editor" loads it into the level.

Not here yet: editing in the isometric view, accounts, saving, short links stored on a server, and payments.
