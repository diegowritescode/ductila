import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db.ts";
import { authRateLimit, env, githubEnabled } from "./env.ts";

export const MIN_PASSWORD = 8;

/*
 * Two ways in: an email with a password, and GitHub when its keys are set.
 * An address is not checked by email yet (no email provider), so an account made with a password is never
 * joined to a GitHub sign-in with the same address: the library refuses that for an unchecked address.
 */
export const auth = betterAuth({
  database: pool(),
  secret: env.authSecret,
  baseURL: env.baseUrl,
  emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD, maxPasswordLength: 128, autoSignIn: true },
  socialProviders: githubEnabled ? { github: { clientId: env.githubId, clientSecret: env.githubSecret } } : {},
  // Counted in the database: the app runs as many short-lived processes, and a count in memory would start over in each.
  rateLimit: { enabled: authRateLimit, storage: "database", window: 60, max: 100 },
  plugins: [nextCookies()],
});
