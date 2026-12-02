import { chromium } from "../e4-engine/node_modules/playwright/index.mjs";
import { readFileSync } from "node:fs";
const html = "<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width'></head><body style='margin:0'>" + readFileSync("../../artifacts/experiments/e3-vistas.html", "utf8") + "</body></html>";
const b = await chromium.launch();
for (const [name, w, scheme, view] of [["iso-light", 1200, "light", "iso"], ["2d-dark", 1200, "dark", "2d"], ["iso-phone", 400, "light", "iso"]]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, colorScheme: scheme });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.setContent(html, { waitUntil: "networkidle" });
  if (view === "2d") await p.click("#v-2d");
  await p.waitForTimeout(500);
  await p.screenshot({ path: `/private/tmp/claude-501/-Users-diegoandresramirezmejia-Dev-Strukt/e78f23c6-e4b9-45d3-970b-3963738fa490/scratchpad/e3-${name}.png`, fullPage: false });
  console.log(name, "errors:", errs.length ? errs : "none", "scrollW", await p.evaluate(() => document.documentElement.scrollWidth));
  await p.close();
}
await b.close();
