// node brand/social-preview.mjs
// Makes the repository's social preview (docs/assets/readme/social-preview.png, 1280 × 640) from real
// screens of the app: the landing's 3D scene of level 1 breaking, the verdict of that run and the
// comparison that proves the fix. GitHub takes it by hand: Settings, General, Social preview.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = (p) => path.join(root, p);
const data = (p, type) => `data:${type};base64,${fs.readFileSync(file(p)).toString("base64")}`;
const font = (p) => data(`apps/web/fonts/${p}`, "font/woff2");
const shot = (p) => data(`docs/assets/readme/${p}`, "image/jpeg");
const logo = data("brand/ductila-logo.svg", "image/svg+xml");

const C = { bg: "#F6F8F6", ink: "#0F2A32", muted: "#51686E", line: "#D5DEDB", soft: "#EAF0EC", petrol: "#0F3B46", copper: "#B8632B", ok: "#1F7A5C", bad: "#B42318" };

// A piece of a screenshot: the box (x, y, w, h) of an image of size (iw, ih), drawn at `scale`.
const crop = (src, iw, ih, x, y, w, h, scale) =>
  `width:${w * scale}px;height:${h * scale}px;background:url(${src}) ${-x * scale}px ${-y * scale}px / ${iw * scale}px ${ih * scale}px no-repeat`;

const html = `<!doctype html><html><head><style>
@font-face { font-family: O; src: url(${font("outfit-400.woff2")}); font-weight: 400; }
@font-face { font-family: O; src: url(${font("outfit-600.woff2")}); font-weight: 600; }
@font-face { font-family: S; src: url(${font("instrument-serif-400-italic.woff2")}); font-style: italic; }
@font-face { font-family: M; src: url(${font("jetbrains-mono-variable.woff2")}); font-weight: 100 800; }
* { box-sizing: border-box; margin: 0; }
body { width: 1280px; height: 640px; overflow: hidden; position: relative; background: ${C.bg}; color: ${C.ink}; font-family: O; }
.grid { position: absolute; inset: 0; background-image: linear-gradient(${C.line}66 1px, transparent 1px), linear-gradient(90deg, ${C.line}66 1px, transparent 1px); background-size: 40px 40px; mask-image: linear-gradient(90deg, transparent 0%, #000 45%, #000 100%); }
.glow { position: absolute; inset: 0; background: radial-gradient(42% 62% at 78% 46%, rgba(15,59,70,.10), transparent 70%), radial-gradient(28% 40% at 96% 100%, rgba(184,99,43,.16), transparent 70%); }
.copy { position: absolute; left: 72px; top: 60px; bottom: 56px; width: 590px; display: flex; flex-direction: column; }
h1 { margin-top: 34px; font: 600 62px/1.02 O; letter-spacing: -.03em; }
h1 em { font: italic 400 72px/1 S; color: ${C.copper}; letter-spacing: -.01em; }
.sub { margin-top: 22px; font: 400 23px/1.42 O; color: ${C.muted}; max-width: 540px; }
.chips { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 8px; }
.chips span { font: 500 14px M; padding: 6px 11px; border-radius: 999px; background: ${C.soft}; color: ${C.petrol}; border: 1px solid ${C.line}; }
.url { margin-top: auto; font: 500 19px M; color: ${C.muted}; }
.card { position: absolute; background: #fff; border-radius: 18px; overflow: hidden; box-shadow: 0 0 0 1px ${C.line}, 0 34px 70px -28px rgba(15,42,50,.45); }
.bar { height: 34px; display: flex; align-items: center; gap: 7px; padding: 0 14px; border-bottom: 1px solid ${C.line}; background: #fff; }
.bar i { width: 10px; height: 10px; border-radius: 50%; background: ${C.line}; }
.bar b { margin-left: 12px; font: 500 12px M; color: ${C.muted}; }
.tag { position: absolute; font: 600 12px M; letter-spacing: .08em; text-transform: uppercase; padding: 5px 9px; border-radius: 7px; color: #fff; }
</style></head><body>
<div class="grid"></div><div class="glow"></div>
<div class="copy">
  <img src="${logo}" style="height:50px;width:auto;align-self:flex-start">
  <h1>Design systems that <em>bend</em> without breaking.</h1>
  <p class="sub">Load an architecture until it gives, watch why, second by second, then prove the fix on the same traffic.</p>
  <div class="chips"><span>Deterministic engine</span><span>Next.js + Three.js</span><span>16 broken designs</span></div>
  <p class="url">github.com/diegowritescode/ductila</p>
</div>

<!-- The scene: level 1 breaking on the landing page. -->
<div class="card" style="left:676px;top:58px;transform:rotate(-2.5deg)">
  <div class="bar"><i></i><i></i><i></i><b>ductila.deviego.xyz</b></div>
  <div style="${crop(shot("landing-queue.jpg"), 1440, 900, 600, 160, 840, 700, 0.66)}"></div>
</div>

<!-- The verdict of that run. -->
<div class="card" style="left:640px;top:440px;padding:6px;transform:rotate(-4deg)">
  <div style="${crop(shot("level.jpg"), 1440, 900, 1060, 251, 360, 106, 0.95)}"></div>
</div>

<!-- The fix, proven on the same traffic. -->
<div class="card" style="left:1036px;top:318px;padding:4px;transform:rotate(4deg)">
  <div style="${crop(shot("compare.jpg"), 720, 1480, 20, 360, 680, 540, 0.31)}"></div>
</div>
<span class="tag" style="left:1046px;top:286px;background:${C.ok};transform:rotate(4deg)">The fix, same traffic</span>
<span class="tag" style="left:650px;top:412px;background:${C.bad};transform:rotate(-4deg)">Level 1 breaks</span>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const out = process.argv[2] ?? file("docs/assets/readme/social-preview.png");
await page.screenshot({ path: out });
await browser.close();
console.log(`written: ${path.relative(process.cwd(), out)}`);
