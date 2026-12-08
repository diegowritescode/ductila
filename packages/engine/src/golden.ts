/*
 * Pinned runs (ADR-010). The same list runs under Vitest on Node and inside a
 * Web Worker on Chromium, Firefox and WebKit. A fingerprint that changes means
 * saved replays break: bump ENGINE_VERSION (ADR-008), update the value here and freeze the new
 * version with `pnpm engine:freeze`. Each frozen version keeps a copy of these cases and its own
 * fingerprints, so the cases are data: the same input can be given to any version of the engine.
 */
import type { Model } from "@strukt/model";
import type { RunOptions } from "./engine.ts";
import { BULKHEAD_FAULTS, DEGRADATION_FAULTS, EVERYTHING_FAULTS, REDELIVERY_FAULTS, REPLICAS_FAULTS, SEC, ZONES_FAULTS, bulkheadModel, degradationModel, pausesModel, redeliveryModel, replicasModel, zonesModel, everythingModel, fanOutModel, retryStormModel, saturationModel } from "./testkit.ts";

export interface GoldenCase { name: string; model: () => Model; opts: RunOptions; expected: string }

export const GOLDEN: GoldenCase[] = [
  { name: "saturation 0.9", model: () => saturationModel(900), opts: { seed: 1, endUs: 60 * SEC }, expected: "d78862a367ae9aaf" },
  { name: "retry storm naive", model: () => retryStormModel("naive"), opts: { seed: 1, endUs: 70 * SEC }, expected: "a6f1a219dedd114a" },
  { name: "retry storm backoff", model: () => retryStormModel("backoff"), opts: { seed: 3, endUs: 70 * SEC }, expected: "2f15579086c6dfd7" },
  { name: "retry storm budget", model: () => retryStormModel("budget"), opts: { seed: 2, endUs: 70 * SEC }, expected: "a4a1c2e85563d6bf" },
  { name: "fan out with errors", model: () => fanOutModel(0.1), opts: { seed: 4, endUs: 60 * SEC }, expected: "5095baeddf102b95" },
  { name: "every component and fault", model: () => everythingModel(), opts: { seed: 9, endUs: 80 * SEC, faults: EVERYTHING_FAULTS }, expected: "fb400d9554e8e710" },
  { name: "bulkhead and database contention", model: () => bulkheadModel(), opts: { seed: 5, endUs: 70 * SEC, faults: BULKHEAD_FAULTS }, expected: "aeda2d1f8fdc6bb0" },
  { name: "read replicas and connection limit", model: () => replicasModel(), opts: { seed: 6, endUs: 70 * SEC, faults: REPLICAS_FAULTS }, expected: "ad6406704b7f957f" },
  { name: "message redelivery and poison messages", model: () => redeliveryModel(), opts: { seed: 7, endUs: 70 * SEC, faults: REDELIVERY_FAULTS }, expected: "e407f18582c95cb9" },
  { name: "instances that pause", model: () => pausesModel(), opts: { seed: 8, endUs: 60 * SEC }, expected: "e22d3683eb4217d5" },
  { name: "zone loss and partition", model: () => zonesModel(), opts: { seed: 10, endUs: 70 * SEC, faults: ZONES_FAULTS }, expected: "f5dd47491a701031" },
  { name: "optional calls, side effects, health checks and network time", model: () => degradationModel(), opts: { seed: 11, endUs: 70 * SEC, faults: DEGRADATION_FAULTS }, expected: "d96abfca1ee48954" },
];
