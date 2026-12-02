// Builds the single-file page: template + bundled engine. Output goes to artifacts/experiments/.
import { build } from "../e4-engine/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const r = await build({ entryPoints: ["entry.ts"], bundle: true, format: "iife", globalName: "E3", write: false, minify: true });
const html = readFileSync("template.html", "utf8").replace("/*__ENGINE__*/", () => r.outputFiles[0].text);
mkdirSync("../../artifacts/experiments", { recursive: true });
writeFileSync("../../artifacts/experiments/e3-vistas.html", html);
console.log("built", html.length, "bytes");
