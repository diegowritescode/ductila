/* Server configuration from environment variables. Nothing here reaches the browser. */
export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  authSecret: process.env.BETTER_AUTH_SECRET ?? "",
  baseUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  githubId: process.env.GITHUB_CLIENT_ID ?? "",
  githubSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "",
};

/** Accounts, saved progress and short links need a database and a secret. Without them the app still runs. */
export const backendEnabled = env.databaseUrl !== "" && env.authSecret !== "";
export const githubEnabled = env.githubId !== "" && env.githubSecret !== "";
/** Without an email provider, sign-in links are printed to the server log (development only). */
export const emailEnabled = env.resendKey !== "" && env.emailFrom !== "";
