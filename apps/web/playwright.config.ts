import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests of the built app, in Chromium, Firefox and WebKit, with accounts on.
 * One browser only: `pnpm --filter @strukt/web exec playwright test --project=firefox` after a build.
 * They need TEST_DATABASE_URL (a Postgres database for tests) and a production build: run `pnpm test:e2e` from the repo root.
 */
const PORT = 4311;
const BASE = `http://localhost:${PORT}`;
const db = process.env.TEST_DATABASE_URL ?? "";
if (db === "") throw new Error("Set TEST_DATABASE_URL to run the end-to-end tests.");

const serverEnv = {
  DATABASE_URL: db,
  BETTER_AUTH_SECRET: "e2e-secret-0123456789abcdef0123456789abcdef",
  BETTER_AUTH_URL: BASE,
  // No email provider in tests: the sign-in link goes to the server log, where the test reads it.
  DUCTILA_LOG_SIGN_IN_LINKS: "1",
  GITHUB_CLIENT_ID: "", GITHUB_CLIENT_SECRET: "", RESEND_API_KEY: "", EMAIL_FROM: "",
  // One embed licence, for the pages the tests serve as "client.example" (ADR-017).
  DUCTILA_EMBED_LICENCES: JSON.stringify([{ key: "e2e-licence-key", domains: ["client.example"] }]),
};

export const SERVER_LOG = "e2e/.server.log";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: "e2e/.report" }]] : "list",
  outputDir: "e2e/.results",
  use: { baseURL: BASE, locale: "es-CO", trace: "retain-on-failure" },
  projects: [{
    name: "chromium",
    use: {
      ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 },
      // The embed tests serve pages of made-up public sites that load the player from localhost.
      // Chromium refuses a public page that reaches into the local network; that rule is about this test setup, not about the player.
      launchOptions: { args: ["--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights"] },
    },
  }, {
    name: "firefox",
    // The isometric view needs WebGL. On Linux without a graphics card, headless Firefox does not give it, whatever
    // the settings; Firefox with a window does, drawing in software. So on Linux it runs with a window, and CI
    // gives it a virtual screen (xvfb-run).
    use: {
      ...devices["Desktop Firefox"],
      viewport: { width: 1440, height: 1000 },
      headless: process.platform !== "linux",
      launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true, "webgl.disabled": false } },
    },
  }, {
    name: "webkit",
    use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 1000 } },
  }],
  webServer: {
    // Creates the tables, then serves the production build. Output goes to a file so a test can read the sign-in link.
    command: `node scripts/migrate.mjs && pnpm exec next start -p ${PORT} > ${SERVER_LOG} 2>&1`,
    url: `${BASE}/api/health`,
    env: serverEnv,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
