"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useBackend } from "@/lib/backend";
import { messages, type Locale } from "@/lib/i18n";

export default function LoginForm({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const { enabled, github, email: byEmail } = useBackend();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (!enabled || (!byEmail && !github)) return <p className="muted">{t.accountsOff}</p>;
  const callbackURL = `/${locale}`;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const { error } = await authClient.signIn.magicLink({ email, callbackURL });
    setState(error ? "error" : "sent");
  };
  return (
    <div className="login">
      {!byEmail ? null : state === "sent" ? <p className="notice">{t.linkSent(email)}</p> : (
        <form onSubmit={send}>
          <label htmlFor="login-email">{t.email}</label>
          <input id="login-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
          <button type="submit" className="primary" disabled={state === "sending"}>{t.sendLink}</button>
          {state === "error" && <p className="bad">{t.linkError}</p>}
        </form>
      )}
      {github && <button type="button" onClick={() => { void authClient.signIn.social({ provider: "github", callbackURL }); }}>{t.withGithub}</button>}
      <p className="muted">{t.loginNote}</p>
    </div>
  );
}
