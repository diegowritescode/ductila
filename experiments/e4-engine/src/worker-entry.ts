/* Runs the suite inside a Web Worker: single thread, no shared memory (ADR-009). */
import { runSuite } from "./suite.ts";
self.onmessage = () => { (self as unknown as { postMessage(m: unknown): void }).postMessage(runSuite()); };
