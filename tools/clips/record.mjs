// Records short clips of the real incidents (07, section 5, experiment 3): the starting design of each one,
// run in the public embeddable player, with the case's words over it and the "Where it broke" card.
//   node tools/clips/record.mjs [--base URL] [--locale es|en] [--format vertical|horizontal|both] [--only id,id] [--out dir]
// Without --only, every clip scripts.mjs marks ready.
// Frames are drawn one by one: the page's animation frames are driven from here, so the video is smooth
// whatever the machine, and slow where the captions need time. Needs ffmpeg with libx264.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { CLIPS, FRAME } from "./scripts.mjs";

const { LIBRARY, loadScenario, checkSubmission, localizedModel } = await import("../../packages/scenarios/src/index.ts");
const { makeReplay, encodeReplay } = await import("../../packages/replay/src/index.ts");
const { breakPoint } = await import("../../packages/report/src/index.ts");
const { loadModel } = await import("../../packages/model/src/index.ts");
const { messages } = await import("../../apps/web/lib/i18n.ts");

const FPS = 30;
const INTRO_S = 3.5, OUTRO_S = 4.5, FADE = 8;
const FORMATS = { vertical: { width: 540, height: 960 }, horizontal: { width: 960, height: 540 } };

function args() {
  const ready = Object.keys(CLIPS).filter((id) => CLIPS[id].ready !== false);
  const out = { base: "https://ductila.deviego.xyz", locale: "es", format: "both", only: ready.join(","), out: ".clips" };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i += 2) {
    const k = a[i]?.replace(/^--/, "");
    if (!k || !(k in out) || a[i + 1] === undefined) { console.error(`Unknown or empty option: ${a[i]}`); process.exit(1); }
    out[k] = a[i + 1];
  }
  return out;
}

/** The words of the "Where it broke" card, as the site writes them. */
function breakWords(bp, names, t) {
  if (!bp?.origin) return "";
  const sec = (us) => (us / 1e6).toLocaleString(t.numberLocale, { maximumFractionDigits: 1 });
  const num = (x) => (x ?? 0).toLocaleString(t.numberLocale);
  const name = (id) => names[id] ?? id;
  const o = bp.origin;
  const first = o.cause === "saturated" ? t.breakSaturated(name(o.node), sec(o.atUs))
    : o.cause === "timingOut" ? t.breakTimingOut(name(o.node), sec(o.atUs), num(o.values.timeouts), num(o.values.retries))
    : t.breakRejecting(name(o.node), sec(o.atUs), num(o.values.rejected));
  const item = (e) => e.cause === "saturated" ? t.breakItemSaturated(name(e.node), sec(e.atUs))
    : e.cause === "timingOut" ? t.breakItemTimingOut(name(e.node), sec(e.atUs), (e.values.retries ?? 0) > 0)
    : t.breakItemRejecting(name(e.node), sec(e.atUs));
  const items = bp.spread.slice(0, 3).map(item);
  if (bp.spread.length > 3) items.push(t.breakMore(bp.spread.length - 3));
  const then = items.length ? ` ${t.breakThen(new Intl.ListFormat(t.numberLocale, { type: "conjunction" }).format(items))}` : "";
  return `${first}${o.fault ? ` ${t.breakFault[o.fault]}` : ""}${then}`;
}

// In the page: animation frames run only when the recorder says, with the time it says.
function driveFrames() {
  let now = 1000, next = 1, queue = new Map();
  window.requestAnimationFrame = (cb) => { const id = next++; queue.set(id, cb); return id; };
  window.cancelAnimationFrame = (id) => { queue.delete(id); };
  window.__clipStep = (dt) => { now += dt; const due = queue; queue = new Map(); for (const cb of due.values()) cb(now); };
}

const CSS = `
.embed-head, .embed-foot, .timeline, .iso-camera, .assumptions { display: none !important; }
#clip { position: fixed; inset: 0; pointer-events: none; color: var(--ink); z-index: 50; }
#clip .top, #clip .bottom { position: absolute; }
#clip .kicker { font-size: 12.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--copper); font-weight: 600; }
#clip .title { font-weight: 700; line-height: 1.1; margin-top: 6px; color: var(--pri); }
#clip .caption { margin-top: 14px; line-height: 1.35; }
#clip .break { margin-top: 12px; border-left: 4px solid var(--bad); padding: 8px 12px; background: var(--surface); font-size: 15px; line-height: 1.35; display: none; box-shadow: 0 1px 3px rgba(15,42,50,.12); }
#clip .break strong { display: block; color: var(--bad); font-size: 12.5px; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 4px; }
#clip .bottom { font-size: 13px; color: var(--muted); }
#clip .bar { height: 4px; background: var(--line); border-radius: 2px; margin-top: 8px; overflow: hidden; }
#clip .bar i { display: block; height: 100%; background: var(--pri); width: 0; }
#clip .brand { font-weight: 700; color: var(--pri); float: right; }
#clip .card { position: absolute; inset: 0; background: rgba(246,248,246,.93); display: flex; flex-direction: column; justify-content: center; gap: 16px; opacity: 0; }
#clip .card .big { font-weight: 700; line-height: 1.2; color: var(--pri); }
#clip .card .text { line-height: 1.4; }
#clip .card .url { font-weight: 700; color: var(--copper); }
#clip .card .small { font-size: 14px; color: var(--muted); line-height: 1.4; }
.v .embed { padding: 300px 10px 80px !important; }
.v #clip .top, .v #clip .bottom { left: 24px; right: 24px; }
.v #clip .top { top: 28px; } .v #clip .bottom { bottom: 26px; }
.v #clip .title { font-size: 30px; } .v #clip .caption { font-size: 19px; }
.v #clip .card { padding: 40px 32px; } .v #clip .card .big { font-size: 28px; } .v #clip .card .text, .v #clip .card .url { font-size: 20px; }
.h .embed { padding: 16px 16px 16px 360px !important; }
.h #clip .top, .h #clip .bottom { left: 28px; width: 304px; }
.h #clip .top { top: 30px; } .h #clip .bottom { bottom: 28px; }
.h #clip .title { font-size: 28px; } .h #clip .caption { font-size: 18px; }
.h #clip .card { padding: 40px 120px; } .h #clip .card .big { font-size: 30px; } .h #clip .card .text, .h #clip .card .url { font-size: 20px; }
`;

// In the page: the words over the player, and one call per video frame that moves time and updates them.
function mountOverlay(c) {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? "" });
  const root = el("div", ""); root.id = "clip";
  const top = el("div", "top"), bottom = el("div", "bottom"), card = el("div", "card");
  const caption = el("div", "caption"), brk = el("div", "break");
  brk.append(el("strong", "", c.breakTitle), el("span", "", c.breakText));
  top.append(el("div", "kicker", c.kicker), el("div", "title", c.title), caption, brk);
  const clock = el("span", "clock"), bar = el("div", "bar"), fill = el("i", "");
  bar.append(fill);
  bottom.append(el("span", "brand", c.host), clock, bar);
  root.append(top, bottom, card);
  document.body.append(root);
  document.documentElement.classList.add(c.layout);

  const showCard = (parts) => { card.replaceChildren(...parts.map(([cls, text]) => el("div", cls, text))); };
  showCard([["kicker", c.kicker], ["big", c.hook], ["text", c.simulated]]);
  card.style.opacity = "1";

  const read = () => { const r = document.getElementById("tick"); return { tick: Number(r?.value ?? 0), max: Number(r?.max ?? 0), replaying: !!document.querySelector(".encore-skip") }; };
  const rate = (s) => c.pace.reduce((v, p) => (s >= p.from ? p.rate : v), c.pace[0].rate);
  let shown = null, since = 0, frame = 0, seenReplay = false;
  window.__clipFrame = () => {
    const before = read();
    const runS = (before.tick + 1) / 10;
    window.__clipStep(before.replaying ? 1000 / c.fps : (1000 / c.fps) * rate(runS) / 8);
    const s = read();
    seenReplay ||= s.replaying;
    const sec = (s.tick + 1) / 10;
    const text = s.replaying ? c.replay : [...c.captions].reverse().find((x) => sec >= x.at)?.text ?? "";
    if (text !== shown) { shown = text; since = 0; caption.textContent = text; }
    caption.style.opacity = String(Math.min(1, ++since / c.fade));
    brk.style.display = s.replaying && c.breakText ? "block" : "none";
    clock.textContent = c.second.replace("{s}", String(Math.floor(sec)));
    fill.style.width = `${s.max ? (100 * s.tick) / s.max : 0}%`;
    card.style.opacity = String(Math.max(0, 1 - ++frame / c.fade));
    return { ...s, done: s.max > 0 && s.tick >= s.max && !s.replaying && (seenReplay || !c.breakText) };
  };
  window.__clipOutro = (k) => {
    if (k === 0) showCard([["big", c.question], ["text", c.solve], ["url", c.url], ["small", c.note]]);
    card.style.opacity = String(Math.min(1, (k + 1) / c.fade));
    window.__clipStep(0);
  };
}

async function record(browser, opts, id, locale, layout) {
  const r = LIBRARY.map((d) => loadScenario(d)).find((x) => x.ok && x.scenario.id === id);
  const words = CLIPS[id]?.[locale];
  if (!r || !words) throw new Error(`No clip for ${id} in ${locale}`);
  const t = messages[locale], frame = FRAME[locale];
  const design = localizedModel(r.scenario, locale);
  const res = checkSubmission(r.scenario, r.model, design, { sampleUs: 100_000 });
  const env = makeReplay(r.scenario, design, res);
  if (!env) throw new Error(`${id}: the starting design did not run`);
  const names = Object.fromEntries(Object.values(design.nodes).map((n) => [n.id, n.name]));
  const bp = breakPoint(loadModel(design).model, res.run, { faults: r.scenario.run.faults });
  const host = new URL(opts.base).host;

  const context = await browser.newContext({ viewport: FORMATS[layout], deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "no-preference", locale: locale === "es" ? "es-CO" : "en-US" });
  await context.addInitScript(driveFrames);
  const page = await context.newPage();
  await page.goto(`${opts.base}/embed/${locale}#${await encodeReplay(env)}`);
  // Until the run arrives, frames are drawn without moving time.
  for (let i = 0; ; i++) {
    const ready = await page.evaluate(() => { window.__clipStep(0); return Number(document.getElementById("tick")?.max ?? 0) > 0 && !!document.querySelector(".iso canvas"); });
    if (ready) break;
    if (i > 600) throw new Error(`${id}: the player did not show the run`);
    await page.waitForTimeout(50);
  }
  await page.addStyleTag({ content: CSS });
  await page.evaluate(mountOverlay, {
    layout: layout === "vertical" ? "v" : "h", fps: FPS, fade: FADE, pace: CLIPS[id].pace, host,
    kicker: words.kicker, title: r.scenario.text[locale].title, hook: words.hook, simulated: frame.simulated,
    captions: words.captions, replay: frame.replay, breakTitle: frame.breakTitle, breakText: breakWords(bp, names, t),
    second: frame.second("{s}"), question: words.question, solve: frame.solve, url: host, note: words.note,
  });
  for (let i = 0; i < 5; i++) await page.evaluate(() => window.__clipStep(0));
  await page.evaluate(() => document.fonts.ready);

  const file = join(opts.out, `${id}-${locale}-${layout}.mp4`);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });
  const put = async (buf, times = 1) => { for (let i = 0; i < times; i++) if (!ff.stdin.write(buf)) await once(ff.stdin, "drain"); };
  const shot = () => page.screenshot({ type: "jpeg", quality: 94 });

  await put(await shot(), Math.round(INTRO_S * FPS));
  let frames = 0;
  for (;;) {
    const s = await page.evaluate(() => window.__clipFrame());
    await put(await shot());
    if (s.done || ++frames > 120 * FPS) break;
  }
  for (let k = 0; k < FADE; k++) { await page.evaluate((n) => window.__clipOutro(n), k); await put(await shot()); }
  await put(await shot(), Math.round(OUTRO_S * FPS) - FADE);
  ff.stdin.end();
  const [code] = await once(ff, "close");
  await context.close();
  if (code !== 0) throw new Error(`ffmpeg failed on ${file}`);
  return file;
}

const opts = args();
opts.out = resolve(opts.out);
mkdirSync(opts.out, { recursive: true });
const layouts = opts.format === "both" ? ["vertical", "horizontal"] : [opts.format];
const browser = await chromium.launch();
try {
  for (const id of opts.only.split(",")) for (const layout of layouts) console.log(await record(browser, opts, id, opts.locale, layout));
} finally {
  await browser.close();
}
