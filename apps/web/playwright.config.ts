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
  // Every test creates an account from the same address: the count of sign-in attempts is off.
  DUCTILA_AUTH_RATE_LIMIT: "off",
  GITHUB_CLIENT_ID: "", GITHUB_CLIENT_SECRET: "", RESEND_API_KEY: "", EMAIL_FROM: "",
  // Who the privacy page names: made-up values.
  PRIVACY_CONTACT: "privacidad@example.com", PRIVACY_OWNER: "Persona de prueba", PRIVACY_CITY: "Medellín, Colombia",
  PRIVACY_ADDRESS: "Calle 1 # 2-3", PRIVACY_PHONE: "+57 300 000 0000",
  // One embed licence, for the pages the tests serve as "client.example" (ADR-017).
  DUCTILA_EMBED_LICENCES: JSON.stringify([{ key: "e2e-licence-key", domains: ["client.example"] }]),
  // The scenario audit page is closed on a production server unless asked for: the tests open it.
  DUCTILA_INTERNAL_TOOLS: "1",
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
  // The site draws designs as the isometric maquette by default (lib/view-pref). Most tests read the 2D diagram's
  // boxes, so their browser starts with 2D chosen; the tests of the default clear it (`storageState` with no origins).
  use: {
    baseURL: BASE, locale: "es-CO", trace: "retain-on-failure",
    storageState: { cookies: [], origins: [{ origin: BASE, localStorage: [{ name: "ductila.view.v1", value: "2d" }] }] },
  },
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
    // WebKit runs every test in one browser process. After some 190 tests it has slowed down: opening a page
    // took 28 s and each click about 7 s, for steps that take 4 s in Chromium and Firefox. Its tests get three
    // times the time for the whole test, setup included. A test.slow in a beforeEach hook came too late: the
    // time ran out while the page for the next test was still being made.
    timeout: 270_000,
    use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 1000 } },
  }],
  webServer: {
    // Creates the tables, then serves the production build. Its output goes to a file, to read when a test fails.
    command: `node scripts/migrate.mjs && pnpm exec next start -p ${PORT} > ${SERVER_LOG} 2>&1`,
    url: `${BASE}/api/health`,
    env: serverEnv,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
