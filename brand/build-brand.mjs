// Builds every logo file of Ductila from the three symbol drawings below.
// Usage: node brand/build-brand.mjs <tools>
// <tools> is a folder with opentype.js and @fontsource/outfit installed (npm i opentype.js @fontsource/outfit).
// The word "ductila" is turned into curves from Outfit 600, so the files need no font to show.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tools = process.argv[2];
if (!tools) throw new Error("usage: node brand/build-brand.mjs <tools>");
const require = createRequire(join(tools, "package.json"));
const opentype = require("opentype.js");
const here = dirname(fileURLToPath(import.meta.url));

// The colours of the interface (apps/web/app/globals.css).
const LIGHT = { main: "#0F3B46", copper: "#B8632B" };
const DARK = { main: "#7FD1C0", copper: "#E39A63" };
const ON_PETROL = { main: "#F6F8F6", copper: "#E39A63" };
const PETROL = "#0F3B46";

// Each symbol is drawn in a 64 × 64 box with round strokes 7 wide. `main` and `copper` are the two inks.
const MARKS = {
  // A · The beam: a beam on two supports gives under a load and does not break.
  a: ({ main, copper }) =>
    `<path d="M3 58L12 41L21 58Z" fill="${main}"/>` +
    `<path d="M43 58L52 41L61 58Z" fill="${main}"/>` +
    `<path d="M6 31Q32 53 58 31" fill="none" stroke="${main}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="32" cy="24" r="8" fill="${copper}"/>`,
  // B · The d that gives: the letter d, with the top of its stem bent over. The bent part is copper, the ductile metal.
  b: ({ main, copper }) =>
    `<circle cx="25" cy="40" r="14.5" fill="none" stroke="${main}" stroke-width="7"/>` +
    `<path d="M39.5 54.5V27" fill="none" stroke="${main}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M39.5 27Q39.5 10 56 10" fill="none" stroke="${copper}" stroke-width="7" stroke-linecap="round"/>`,
  // C · The yield curve: load against deformation of a ductile material. It rises straight, yields at the dot, and keeps going.
  c: ({ main, copper }) =>
    `<path d="M8 56L26 23C30 16 37 18 44 18S54 14 57 12" fill="none" stroke="${main}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="27" cy="22" r="8.5" fill="${copper}"/>`,
};

const font = opentype.parse(readFileSync(join(tools, "node_modules/@fontsource/outfit/files/outfit-latin-600-normal.woff")).buffer);

/** The word as one path, `size` tall in font units, starting at x = 0 with its baseline at y = 0. */
function word(size) {
  const tracking = -0.02 * size;
  let x = 0;
  let d = "";
  for (const glyph of font.stringToGlyphs("ductila")) {
    d += glyph.getPath(x, 0, size).toPathData(2);
    x += (glyph.advanceWidth / font.unitsPerEm) * size + tracking;
  }
  return { d, width: x - tracking };
}

const svg = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

const out = (name, text) => { const p = join(here, name); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); };

for (const [key, draw] of Object.entries(MARKS)) {
  const K = key.toUpperCase();
  // The symbol alone.
  out(`options/mark-${key}.svg`, svg(64, 64, draw(LIGHT), `Ductila, símbolo ${K}`));
  out(`options/mark-${key}-dark.svg`, svg(64, 64, draw(DARK), `Ductila, símbolo ${K}`));
  // The symbol and the word. The word's x-height sits level with the body of the symbol.
  const w = word(46);
  const total = Math.ceil(64 + 14 + w.width + 2);
  const lockup = (inks) => `${draw(inks)}<path transform="translate(78 48)" d="${w.d}" fill="${inks.main}"/>`;
  out(`options/logo-${key}.svg`, svg(total, 64, lockup(LIGHT), "Ductila"));
  out(`options/logo-${key}-dark.svg`, svg(total, 64, lockup(DARK), "Ductila"));
  // The app icon: the symbol at 60 % on petrol, inside a square with round corners.
  out(`options/icon-${key}.svg`, svg(64, 64, `<rect width="64" height="64" rx="14" fill="${PETROL}"/><g transform="translate(12.8 12.8) scale(0.6)">${draw(ON_PETROL)}</g>`, `Ductila, ícono ${K}`));
}

// The word alone.
{
  const w = word(46);
  const total = Math.ceil(w.width + 2);
  out("ductila-word.svg", svg(total, 64, `<path transform="translate(0 48)" d="${w.d}" fill="${LIGHT.main}"/>`, "Ductila"));
  out("ductila-word-dark.svg", svg(total, 64, `<path transform="translate(0 48)" d="${w.d}" fill="${DARK.main}"/>`, "Ductila"));
}
// ---- The chosen logo (Diego, 2026-12-03): symbol B, "the d that gives" ----
// Next to the word, the symbol IS the first letter: it takes the place of the d, and "uctila" follows.
// The symbol is scaled so its bowl is as tall as the x-height of Outfit 600 and stands on the same baseline;
// its stem then reaches the height of the l, and its stroke is as thick as the stems of the letters.
{
  const SIZE = 46;
  const em = (units) => (units / font.unitsPerEm) * SIZE;
  const box = (ch) => font.charToGlyph(ch).getBoundingBox();
  const xHeight = em(box("x").y2);
  const overshoot = em(-box("o").y1); // round letters dip a little under the baseline
  // In the 64 box the bowl runs from y = 22 to y = 58 (36 tall) and from x = 7 to x = 43; the bend ends at x = 59.5.
  const k = (xHeight + 2 * overshoot) / 36;
  const BASE = 52; // baseline of the lockup, in a box 64 tall
  const dx = 2 - 7 * k;
  const dy = BASE + overshoot - 58 * k;
  // "uctila" starts where the d would end: the right edge of its stem plus the d's own right side bearing.
  const dGlyph = font.charToGlyph("d");
  const bearing = em(dGlyph.advanceWidth - dGlyph.getBoundingBox().x2);
  const tracking = -0.02 * SIZE;
  let x = dx + 43 * k + bearing + tracking;
  let d = "";
  for (const glyph of font.stringToGlyphs("uctila")) {
    d += glyph.getPath(x, BASE, SIZE).toPathData(2);
    x += em(glyph.advanceWidth) + tracking;
  }
  const width = Math.ceil(x - tracking + 2);
  // Inside the word the symbol is drawn with the letters' own weight: a stroke as wide as the stem of the l,
  // and a flat foot like theirs. Its outline keeps the same outer size as the symbol on its own.
  const w = em(box("l").x2 - box("l").x1) / k;
  const letter = ({ main, copper }) => {
    const sx = (43 - w / 2).toFixed(2), top = (6.5 + w / 2).toFixed(2), bend = (6.5 + w / 2 + 8).toFixed(2); // the stem stays straight most of its height, so the letter still reads as a d
    return `<circle cx="25" cy="40" r="${(18 - w / 2).toFixed(2)}" fill="none" stroke="${main}" stroke-width="${w.toFixed(2)}"/>` +
      `<path d="M${sx} 58V${bend}" fill="none" stroke="${main}" stroke-width="${w.toFixed(2)}"/>` +
      `<path d="M${sx} ${bend}Q${sx} ${top} ${(59.5 - w / 2).toFixed(2)} ${top}" fill="none" stroke="${copper}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`;
  };
  const lockup = (inks) => `<g transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)}) scale(${k.toFixed(4)})">${letter(inks)}</g><path d="${d}" fill="${inks.main}"/>`;
  // The same drawing as data, for the places that draw the logo with the page's own colours (the app, the design system).
  const sx = 43 - w / 2, top = 6.5 + w / 2, bendAt = top + 8;
  out("logo-parts.json", JSON.stringify({ width, height: 64, transform: `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) scale(${k.toFixed(4)})`, stroke: +w.toFixed(2),
    bowl: { cx: 25, cy: 40, r: +(18 - w / 2).toFixed(2) }, stem: `M${sx.toFixed(2)} 58V${bendAt.toFixed(2)}`,
    bend: `M${sx.toFixed(2)} ${bendAt.toFixed(2)}Q${sx.toFixed(2)} ${top.toFixed(2)} ${(59.5 - w / 2).toFixed(2)} ${top.toFixed(2)}`, word: d }) + "\n");
  // The app draws the logo from the same data, and uses the themed symbol as its icon.
  const app = join(here, "../apps/web");
  writeFileSync(join(app, "lib/logo-parts.json"), readFileSync(join(here, "logo-parts.json")));
  out("ductila-logo.svg", svg(width, 64, lockup(LIGHT), "Ductila"));
  out("ductila-logo-dark.svg", svg(width, 64, lockup(DARK), "Ductila"));
  out("ductila-logo-on-petrol.svg", svg(width, 64, lockup(ON_PETROL), "Ductila"));
  out("ductila-mark.svg", svg(64, 64, MARKS.b(LIGHT), "Ductila"));
  out("ductila-mark-dark.svg", svg(64, 64, MARKS.b(DARK), "Ductila"));
  out("ductila-icon.svg", svg(64, 64, `<rect width="64" height="64" rx="14" fill="${PETROL}"/><g transform="translate(12.8 12.8) scale(0.6)">${MARKS.b(ON_PETROL)}</g>`, "Ductila"));
  // The favicon follows the browser's theme, so the petrol symbol does not vanish on a dark tab.
  const themed = MARKS.b({ main: "M", copper: "C" }).replaceAll('stroke="M"', 'class="m"').replaceAll('stroke="C"', 'class="c"');
  out("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>.m{stroke:${LIGHT.main}}.c{stroke:${LIGHT.copper}}@media(prefers-color-scheme:dark){.m{stroke:${DARK.main}}.c{stroke:${DARK.copper}}}</style>${themed}</svg>\n`);
  writeFileSync(join(app, "app/icon.svg"), readFileSync(join(here, "favicon.svg")));
  console.log(`lockup: scale ${k.toFixed(3)}, x-height ${xHeight.toFixed(1)}, stroke ${(7 * k).toFixed(2)} (the l is ${em(box("l").x2 - box("l").x1).toFixed(2)} wide), stem top ${(BASE - (dy + 6.5 * k)).toFixed(1)} above the baseline (the l is ${em(box("l").y2).toFixed(1)})`);
}
console.log("brand files written to", here);
