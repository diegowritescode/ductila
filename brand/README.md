# Ductila brand

**The logo: the d that gives.** The word in lowercase, with its first letter drawn as a d whose stem is bent over at the top. A brittle stem would have snapped; this one gave. The bend is copper, the ductile metal. Diego chose it on 3 December 2026 among three proposals (they are in `options/`), with one condition: next to the word, the symbol is the first letter. It takes the place of the d, and "uctila" follows.

## Files

| File | What for |
|---|---|
| `ductila-logo.svg`, `ductila-logo-dark.svg`, `ductila-logo-on-petrol.svg` | The logo, on a light ground, a dark ground and on petrol. The letters are curves of Outfit 600, so no font is needed. |
| `ductila-mark.svg`, `ductila-mark-dark.svg` | The symbol alone, 64 × 64. Thinner than inside the word and with round ends, so it reads at 16 px. |
| `ductila-icon.svg` | The symbol at 60 % on a petrol square with round corners. |
| `favicon.svg` | The symbol, with inks that follow the browser's theme. Copied to `apps/web/app/icon.svg`. |
| `logo-parts.json` | The logo as data. Copied to `apps/web/lib/logo-parts.json`, which the app's `Logo` component and the link preview pictures draw from. |
| `options/` | The three proposals as presented: A (the beam), B (the d, with the symbol before the word) and C (the yield curve). |
| `sistema/project/` | The files of the design system published as a Claude artifact ("Sistema de diseño Ductila"): brand book, tokens, components. |

## Colour

- Petrol `#0F3B46` and copper `#B8632B` on a light ground.
- Aqua `#7FD1C0` and light copper `#E39A63` on a dark ground.
- On petrol: `#F6F8F6` and light copper.

## Rules

- Never write "ductila" in a font next to the symbol: that repeats the d.
- The two inks are not swapped. No shadow, no gradient, no slant.
- Smallest sizes: logo 20 px tall, symbol 16 px.

## Rebuild

```bash
# <tools>: a folder where `npm i opentype.js @fontsource/outfit` was run
node brand/build-brand.mjs <tools>
```

The drawings are in `build-brand.mjs`. Running it rewrites every file here and the two copies in `apps/web`.

## Social preview

`docs/assets/readme/social-preview.png` (1280 × 640) is composed from real screens of the app in
`docs/assets/readme`: the landing's 3D scene of level 1 breaking, the verdict of that run and the
comparison that proves the fix.

```bash
node brand/social-preview.mjs        # uses the repository's Playwright
```

GitHub does not read it from the repository: upload it by hand in Settings, General, Social preview.
