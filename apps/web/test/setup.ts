/*
 * The API tests call the route handlers directly, against a real Postgres database.
 * TEST_DATABASE_URL must point to a database whose name ends in "_test": the tests empty its tables.
 */
import { beforeAll, vi } from "vitest";
import { state } from "./helpers.ts";

const url = process.env.TEST_DATABASE_URL ?? "";
if (url === "") throw new Error("Set TEST_DATABASE_URL to run the API tests (a database whose name ends in _test).");
if (!/_test(\?|$)/.test(new URL(url).pathname + new URL(url).search)) throw new Error("TEST_DATABASE_URL must name a database that ends in _test.");

process.env.DATABASE_URL = url;
process.env.BETTER_AUTH_SECRET = "test-secret-0123456789abcdef0123456789abcdef";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
// The tests create many accounts from one address: the count of sign-in attempts is off, as in the end-to-end tests.
process.env.DUCTILA_AUTH_RATE_LIMIT = "off";
delete process.env.GITHUB_CLIENT_ID;
delete process.env.RESEND_API_KEY;

// Route handlers read the request's cookies through next/headers. Here they come from the test.
vi.mock("next/headers", () => ({
  headers: async () => new Headers(state.cookie ? { cookie: state.cookie } : {}),
  cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => undefined, delete: () => undefined, has: () => false }),
}));

beforeAll(async () => {
  if (state.backendOff) return;
  const { getMigrations } = await import("better-auth/db/migration");
  const { auth } = await import("@/lib/server/auth");
  const { pool, APP_SCHEMA } = await import("@/lib/server/db");
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  await pool().query(APP_SCHEMA);
  await pool().query('truncate study_session, event, replay, progress, org_member, org, session, account, verification, "rateLimit", "user" cascade');
});
