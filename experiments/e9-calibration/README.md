# E-9 calibration rig (throwaway)

Real system (load generator, API, database as Node processes over HTTP) against the E-4 prototype engine, on the same parameters (`config.mjs`).

- `./run-real.sh [reps]` runs the four retry policies.
- `./run-one.sh <policy> <tag>` runs one policy with per-second counters (`STATS`).
- `node compare.ts` compares real results with the engine. `node probe.ts` prints the engine's internal rates.

Sockets are deliberately not destroyed on timeout. Destroying them exhausts the host's ephemeral ports (`EADDRNOTAVAIL`) and fakes a recovery. The first round, kept in `results/run1-port-exhaustion/`, shows that artifact. Results: `docs/experiments/E-9-resultados.md`.
