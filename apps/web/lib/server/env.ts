/* Server configuration from environment variables. Nothing here reaches the browser. */
/** The public address: production's compose file builds BETTER_AUTH_URL from SITE_HOST. */
function publicUrl(): string {
  return process.env.BETTER_AUTH_URL || "http://localhost:3000";
}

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
  /**
   * Who is responsible for the personal data (Ley 1581 of 2012), as the privacy page names them: kept on the
   * server, not in the public repository. Empty, the page names no one.
   */
  privacyOwner: {
    name: process.env.PRIVACY_OWNER ?? "",
    city: process.env.PRIVACY_CITY ?? "",
    address: process.env.PRIVACY_ADDRESS ?? "",
    phone: process.env.PRIVACY_PHONE ?? "",
  },
};

/** Accounts, saved progress and short links need a database and a secret. Without them the app still runs. */
export const backendEnabled = env.databaseUrl !== "" && env.authSecret !== "";
/** Analytics events need only the database. They are stored only for visitors who consent (ADR-016). */
export const telemetryEnabled = env.databaseUrl !== "";
/** The E-12 study needs only the database: its participants have no account (ADR-025). */
export const studyEnabled = env.databaseUrl !== "";
/** The waitlist needs only the database: whoever signs up has no account (ADR-026). */
export const waitlistEnabled = env.databaseUrl !== "";
/** Counting where exercise links were shared needs only the database: a count has no identifier (ADR-027). */
export const refsEnabled = env.databaseUrl !== "";
export const githubEnabled = env.githubId !== "" && env.githubSecret !== "";
/** Whether an email provider is configured. Nothing sends email yet: password reset and address checks wait for it. */
export const emailEnabled = env.resendKey !== "" && env.emailFrom !== "";
/** Sign-in attempts are counted per address of the visitor. Only the end-to-end tests turn the count off: they create an account per test. */
export const authRateLimit = process.env.DUCTILA_AUTH_RATE_LIMIT !== "off";
/**
 * Internal tools (the scenario audit page, 10 idea 15) open in development, and elsewhere only with
 * DUCTILA_INTERNAL_TOOLS=1. A production server leaves them closed: they are for whoever writes the exercises.
 */
export const internalTools = (e: Record<string, string | undefined> = process.env): boolean => e.NODE_ENV !== "production" || e.DUCTILA_INTERNAL_TOOLS === "1";
