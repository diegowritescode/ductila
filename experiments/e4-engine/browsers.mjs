// Runs the bundled suite in a Web Worker on Chromium, Firefox and WebKit.
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const bundle = readFileSync("dist/worker.js");
const server = createServer((req, res) => {
  if (req.url === "/worker.js") { res.writeHead(200, { "content-type": "text/javascript" }); res.end(bundle); }
  else { res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>e4</title>"); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;
mkdirSync("results", { recursive: true });

const out = [];
for (const [name, type] of [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]) {
  const browser = await type.launch();
  const page = await browser.newPage();
  await page.goto(url);
  const result = await page.evaluate(() => new Promise((resolve, reject) => {
    const w = new Worker("/worker.js");
    w.onmessage = (e) => resolve({ ...e.data, sab: typeof SharedArrayBuffer !== "undefined" && self.crossOriginIsolated === true });
    w.onerror = (e) => reject(new Error(e.message));
    w.postMessage("run");
  }));
  const env = { engine: `${name} ${browser.version()}`, platform: process.platform, arch: process.arch };
  await browser.close();
  writeFileSync(`results/${name}-${process.platform}-${process.arch}.json`, JSON.stringify({ env, ...result }, null, 1));
  out.push({ env, combined: result.combined, detmathHash: result.detmathHash, nativeExpDiffs: result.nativeExpDiffs, nativeLogDiffs: result.nativeLogDiffs, crossOriginIsolated: result.sab });
  console.log(JSON.stringify(out[out.length - 1]));
}
server.close();
const hashes = new Set(out.map((o) => o.combined));
if (hashes.size !== 1) { console.error("MISMATCH between browsers"); process.exit(1); }
