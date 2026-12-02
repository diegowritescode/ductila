// Bundles the pinned cases and runs them in a Web Worker on Chromium, Firefox and WebKit (ADR-010).
import { build } from "esbuild";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "node:http";

const bundle = (await build({ entryPoints: ["tools/golden/worker.ts"], bundle: true, format: "iife", write: false })).outputFiles[0].text;
const server = createServer((req, res) => {
  if (req.url === "/worker.js") { res.writeHead(200, { "content-type": "text/javascript" }); res.end(bundle); }
  else { res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>golden</title>"); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;

let bad = 0;
for (const [name, type] of [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]) {
  const browser = await type.launch();
  const page = await browser.newPage();
  await page.goto(url);
  const results = await page.evaluate(() => new Promise((resolve, reject) => {
    const w = new Worker("/worker.js");
    w.onmessage = (e) => resolve(e.data);
    w.onerror = (e) => reject(new Error(e.message));
    w.postMessage("run");
  }));
  for (const r of results) {
    const ok = r.got === r.expected;
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${name} ${browser.version()} ${process.platform}/${process.arch} · ${r.name} · ${r.got} · ${r.ms} ms`);
  }
  await browser.close();
}
server.close();
process.exit(bad ? 1 : 0);
