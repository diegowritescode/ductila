/*
 * Pinned runs (ADR-010). The same list runs under Vitest on Node and inside a
 * Web Worker on Chromium, Firefox and WebKit. A fingerprint that changes means
 * saved replays break: bump ENGINE_VERSION (ADR-008) and update the value here.
 */
import { simulate } from "./index.ts";
import { EVERYTHING_FAULTS, SEC, everythingModel, fanOutModel, retryStormModel, saturationModel } from "./testkit.ts";

export interface GoldenCase { name: string; run: () => string; expected: string }

export const GOLDEN: GoldenCase[] = [
  { name: "saturation 0.9", run: () => simulate(saturationModel(900), { seed: 1, endUs: 60 * SEC }).fingerprint, expected: "d78862a367ae9aaf" },
  { name: "retry storm naive", run: () => simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC }).fingerprint, expected: "a6f1a219dedd114a" },
  { name: "retry storm backoff", run: () => simulate(retryStormModel("backoff"), { seed: 3, endUs: 70 * SEC }).fingerprint, expected: "2f15579086c6dfd7" },
  { name: "retry storm budget", run: () => simulate(retryStormModel("budget"), { seed: 2, endUs: 70 * SEC }).fingerprint, expected: "a4a1c2e85563d6bf" },
  { name: "fan out with errors", run: () => simulate(fanOutModel(0.1), { seed: 4, endUs: 60 * SEC }).fingerprint, expected: "5095baeddf102b95" },
  { name: "every component and fault", run: () => simulate(everythingModel(), { seed: 9, endUs: 80 * SEC, faults: EVERYTHING_FAULTS }).fingerprint, expected: "0db2b8c9587c89a1" },
];
