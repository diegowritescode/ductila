/* Server configuration from environment variables. Nothing here reaches the browser. */
/** On Vercel the public address comes from the platform, so BETTER_AUTH_URL is only needed for a custom domain. */
function publicUrl(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const production = process.env.NODE_ENV === "production" && process.env.DUCTILA_LOG_SIGN_IN_LINKS !== "1";

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  authSecret: process.env.BETTER_AUTH_SECRET ?? "",
  baseUrl: publicUrl(),
  githubId: process.env.GITHUB_CLIENT_ID ?? "",
  githubSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "",
  /** Where a visitor writes about their data. Shown on the privacy page. */
  privacyContact: process.env.PRIVACY_CONTACT ?? "",
};

/** Accounts, saved progress and short links need a database and a secret. Without them the app still runs. */
export const backendEnabled = env.databaseUrl !== "" && env.authSecret !== "";
/** Analytics events need only the database. They are stored only for visitors who consent (ADR-016). */
export const telemetryEnabled = env.databaseUrl !== "";
export const githubEnabled = env.githubId !== "" && env.githubSecret !== "";
/** Whether an email provider is configured. */
export const emailEnabled = env.resendKey !== "" && env.emailFrom !== "";
/**
 * Sign-in by email link is offered when an email provider is configured. Without one, links are printed to the
 * server log, which is only acceptable in development (or with DUCTILA_LOG_SIGN_IN_LINKS=1 for a local production build).
 */
export const emailSignInEnabled = emailEnabled || !production;
