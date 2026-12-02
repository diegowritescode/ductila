// Fails when any result file disagrees with the golden fingerprints.
import { readFileSync, readdirSync } from "node:fs";
const golden = JSON.parse(readFileSync("golden.json", "utf8"));
let bad = 0;
for (const f of readdirSync("results").filter((x) => x.endsWith(".json"))) {
  const r = JSON.parse(readFileSync("results/" + f, "utf8"));
  const ok = r.combined === golden.combined && r.detmathHash === golden.detmathHash;
  console.log(`${ok ? "OK  " : "FAIL"} ${r.env.engine} ${r.env.platform}/${r.env.arch} ${r.combined} (native exp diffs ${r.nativeExpDiffs}, log diffs ${r.nativeLogDiffs})`);
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
