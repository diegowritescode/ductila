import { runSuite } from "./suite.ts";
import { writeFileSync, mkdirSync } from "node:fs";
const r = runSuite();
const env = { engine: "node " + process.version, platform: process.platform, arch: process.arch };
mkdirSync("results", { recursive: true });
writeFileSync(`results/node-${process.platform}-${process.arch}.json`, JSON.stringify({ env, ...r }, null, 1));
console.log(JSON.stringify({ env, combined: r.combined, detmathHash: r.detmathHash, nativeExpDiffs: r.nativeExpDiffs, nativeLogDiffs: r.nativeLogDiffs }));
