import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { pool } from "./db.ts";
import { emailEnabled, emailSignInEnabled, env, githubEnabled } from "./env.ts";

async function sendSignInEmail(email: string, url: string): Promise<void> {
  if (!emailSignInEnabled) throw new Error("sign-in by email is not configured");
  if (!emailEnabled) {
    // Development only: no email provider configured, so the link goes to the server log.
    console.log(`[auth] sign-in link for ${email}: ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: email, subject: "Your sign-in link · Tu link para entrar", text: `Open this link to sign in / Abre este link para entrar:\n\n${url}\n\nIt expires in 10 minutes. If you did not ask for it, ignore this email.\nVence en 10 minutos. Si no lo pediste, ignora este correo.` }),
  });
  if (!res.ok) throw new Error(`email provider answered ${res.status}`);
}

export const auth = betterAuth({
  database: pool(),
  secret: env.authSecret,
  baseURL: env.baseUrl,
  socialProviders: githubEnabled ? { github: { clientId: env.githubId, clientSecret: env.githubSecret } } : {},
  plugins: [
    magicLink({ expiresIn: 600, sendMagicLink: async ({ email, url }) => { await sendSignInEmail(email, url); } }),
    nextCookies(),
  ],
});
