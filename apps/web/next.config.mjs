/** @type {import('next').NextConfig} */
const nextConfig = {
  // The core packages ship TypeScript source; Next compiles them with the app.
  transpilePackages: ["@strukt/detmath", "@strukt/model", "@strukt/engine", "@strukt/engine-archive", "@strukt/report", "@strukt/scenarios", "@strukt/replay", "@strukt/lab"],
  // Linting runs from the repo root (`pnpm lint`); the app gets its own rules in a later change.
  eslint: { ignoreDuringBuilds: true },
  // No "X-Powered-By: Next.js" on every response: it tells a stranger what to look up, and helps nobody.
  poweredByHeader: false,
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    // Search engines stay out until the public launch. Set ALLOW_INDEXING=1 to let them in.
    const robots = process.env.ALLOW_INDEXING !== "1" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : [];
    return [
      // The app itself is never framed. The embeddable player (ADR-017) is the one page made to be.
      { source: "/((?!embed(?:/|$)).*)", headers: [...common, ...robots, { key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
      // A player is never indexed: the page it opens is.
      { source: "/embed/:path*", headers: [...common, { key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      { source: "/player.js", headers: [{ key: "Cache-Control", value: "public, max-age=3600" }] },
    ];
  },
  webpack: (config) => {
    // Core packages import their own files with explicit ".ts" extensions.
    config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"] };
    return config;
  },
};
export default nextConfig;
