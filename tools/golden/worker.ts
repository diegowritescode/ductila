/* Runs the pinned engine cases inside a Web Worker: one thread, no shared memory (ADR-009). */
import { GOLDEN } from "../../packages/engine/src/golden.ts";
import { simulate } from "../../packages/engine/src/index.ts";
self.onmessage = () => {
  const results = GOLDEN.map((g) => { const t0 = Date.now(); const got = simulate(g.model(), g.opts).fingerprint; return { name: g.name, expected: g.expected, got, ms: Date.now() - t0 }; });
  (self as unknown as { postMessage(m: unknown): void }).postMessage(results);
};
