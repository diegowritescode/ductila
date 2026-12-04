// Builds the single-file exploration page into artifacts/experiments/e12-ciudad.html.
// Run `node gen.ts` first: it writes src/series.json from real engine runs.
import { build } from "../e4-engine/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const three = fileURLToPath(new URL("../../apps/web/node_modules/three", import.meta.url));
const r = await build({
  entryPoints: ["src/main.ts"], bundle: true, format: "iife", write: false, minify: true, target: "es2020",
  alias: { three: three },
  plugins: [{ name: "three-examples", setup(b) { b.onResolve({ filter: /^three\/examples\// }, (a) => ({ path: `${three}/${a.path.slice(6)}` })); } }],
});
const html = readFileSync("template.html", "utf8").replace("/*__APP__*/", () => r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"));
mkdirSync("../../artifacts/experiments", { recursive: true });
writeFileSync("../../artifacts/experiments/e12-ciudad.html", html);
console.log("built", html.length, "bytes");
