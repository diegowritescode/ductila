# @strukt/lab

Strukt Lab: canonical experiments run twice, on a real system and on the engine, with the same parameters (R-03 in `docs/03-soluciones.md`). The published page is `/lab` in the web app.

What it checks, in this order:

1. **Order.** Does the engine rank the alternatives as the real system does, and agree on which ones recover? This is the product's promise.
2. **Size of the error**, as a range. Secondary.

## What is here

| Path | What |
|---|---|
| `src/experiments.ts` | The experiments. One definition feeds both sides. |
| `bench/` | The real system: `component.mjs` (slots, bounded queue, service time, optional downstream call with timeout and retries), `loadgen.mjs` (open-loop Poisson arrivals, client timeout and retries), `docker-compose.yml` (one container and one CPU per component). Plain Node, no dependencies. |
| `src/run.ts` | Runs an experiment on the real system and writes one raw file per run. |
| `src/analysis.ts`, `src/summary.ts` | Measure a real run and an engine run the same way, and compare them. |
| `src/analyze.ts` | Writes the published summaries. |
| `results/raw/` | Every real run: outcome per second, latency percentiles, per-second counters of each component and of the generator. |
| `results/*.json` | The published summaries, one per experiment, with the engine version they were computed on. |
| `src/theory.ts` | The engine against queueing theory (Erlang C, Pollaczek-Khinchine, M/M/c/K, Little's law): no real side, so `results/theory.json` is all recomputed by `analyze.ts`. |

Experiments so far: saturation of one service, retry storm, and a database under contention (`usl`: a real PostgreSQL in containers, `bench/docker-compose.usl.yml`, fitted with the Universal Scalability Law in `src/usl.ts`). The engine does not agree on the last one at 8 clients, beyond the 15 % limit, and the page says so. Besides these, the engine is checked against the formulas of queueing theory for four simple systems, within 5 % (`src/theory.ts`). Still to come on a real system (a synchronous chain with timeouts, a queue that absorbs a peak, a cache that goes down).

## Repeat it

Needs Docker and Node 24. From the repository root:

```sh
node packages/lab/src/run.ts saturation      # about 5 minutes per repetition
node packages/lab/src/run.ts retry-storm     # about 5 minutes per repetition
node packages/lab/src/run-usl.ts [reps]      # the database experiment, on a real PostgreSQL
node packages/lab/src/analyze.ts             # real runs against the engine; writes results/*.json
```

After an engine change only the last command is needed: the real side stays and the engine side is recomputed. A test fails until that is done, so the published page never shows results of an engine that is no longer the current one.

## Reading the raw files

A raw file has the load generator's view (`load.windows`: arrivals, served and failed per second; `load.latencyMs`; `load.generatorLateMs`: the worst delay of the generator's own clock) and each component's counters per second (`received`, `answered`, `rejected`, `orphaned`, and for a caller `call`, `callOk`, `callRefused`, `callTimeout`, `retry`). The counters are there on purpose: in an earlier round of the retry storm they showed that an apparent recovery was the machine running out of TCP ports, not the system recovering.

## Limits

One machine. Synthetic service time (a timed wait, not a database). Few repetitions. See the page for the full list.
