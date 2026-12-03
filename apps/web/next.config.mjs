/** @type {import('next').NextConfig} */
const nextConfig = {
  // The core packages ship TypeScript source; Next compiles them with the app.
  transpilePackages: ["@strukt/detmath", "@strukt/model", "@strukt/engine", "@strukt/engine-archive", "@strukt/report", "@strukt/scenarios", "@strukt/replay"],
  // Linting runs from the repo root (`pnpm lint`); the app gets its own rules in a later change.
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    // Search engines stay out until the public launch. Set ALLOW_INDEXING=1 to let them in.
    if (process.env.ALLOW_INDEXING !== "1") headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    return [{ source: "/:path*", headers }];
  },
  webpack: (config) => {
    // Core packages import their own files with explicit ".ts" extensions.
    config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"] };
    return config;
  },
};
export default nextConfig;
