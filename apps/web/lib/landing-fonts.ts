import localFont from "next/font/local";

/**
 * The two typefaces only the landing page uses, beside Outfit: an italic serif for the one accented phrase of
 * each heading, and a monospace for figures and labels. Latin subset, in the repository (fonts/, SIL Open Font
 * License). Imported by the landing page and by the pages drawn in its style (signing in, signing up, the missing
 * page, H100), so no other page loads or preloads them.
 */
export const accentSerif = localFont({
  src: [{ path: "../fonts/instrument-serif-400-italic.woff2", weight: "400", style: "italic" }],
  display: "swap",
  variable: "--font-accent",
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

export const mono = localFont({
  src: [{ path: "../fonts/jetbrains-mono-variable.woff2", weight: "100 800", style: "normal" }],
  display: "swap",
  variable: "--font-mono",
  fallback: ["ui-monospace", "Menlo", "monospace"],
});
