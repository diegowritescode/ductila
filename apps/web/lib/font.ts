import localFont from "next/font/local";

/**
 * Outfit, the one typeface of the interface, in the two weights it uses. The files are in the repository
 * (fonts/, Latin subset, SIL Open Font License), so a build does not depend on downloading them.
 */
export const outfit = localFont({
  src: [
    { path: "../fonts/outfit-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/outfit-600.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  // Also as a CSS variable, for the landing page's own type scale.
  variable: "--font-outfit",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});
