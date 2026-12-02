/** @type {import('next').NextConfig} */
const nextConfig = {
  // The core packages ship TypeScript source; Next compiles them with the app.
  transpilePackages: ["@strukt/detmath", "@strukt/model", "@strukt/engine", "@strukt/report", "@strukt/scenarios", "@strukt/replay"],
  // Linting runs from the repo root (`pnpm lint`); the app gets its own rules in a later change.
  eslint: { ignoreDuringBuilds: true },
  webpack: (config) => {
    // Core packages import their own files with explicit ".ts" extensions.
    config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"] };
    return config;
  },
};
export default nextConfig;
