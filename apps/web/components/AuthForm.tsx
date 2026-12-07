"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useBackend } from "@/lib/backend";
import type { Locale } from "@/lib/i18n";
import { refTarget, sendRefStep } from "@/lib/refs";
import { site } from "@/lib/site-text";

/** Signing in and creating an account: the same form, with a name asked only for a new account. */
export default function AuthForm({ mode, locale, next, minPassword }: { mode: "login" | "register"; locale: Locale; next: string; minPassword: number }) {
  const t = site[locale].auth;
  const { enabled, github } = useBackend();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!enabled) return <p className="muted">{t.off}</p>;
  const register = mode === "register";
  const other = `/${locale}/${register ? "login" : "register"}${next === `/${locale}` ? "" : `?next=${encodeURIComponent(next)}`}`;

  const explain = (e: { code?: string | undefined; status?: number | undefined }): string => {
    if (e.status === 429) return t.errors.tooMany;
    switch (e.code) {
      case "INVALID_EMAIL_OR_PASSWORD": return t.errors.credentials;
      case "USER_ALREADY_EXISTS": case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL": return t.errors.exists;
      case "PASSWORD_TOO_SHORT": return t.errors.short(minPassword);
      case "PASSWORD_TOO_LONG": return t.errors.long;
      case "INVALID_EMAIL": return t.errors.email;
      default: return t.errors.other;
    }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const address = email.trim();
    const { error: failed } = register
      ? await authClient.signUp.email({ email: address, password, name: name.trim() || address.split("@")[0] || address })
      : await authClient.signIn.email({ email: address, password });
    if (failed) { setError(explain(failed)); setBusy(false); return; }
    // An account made on the way in from a shared exercise link (ADR-027).
    const shared = register ? refTarget(next) : null;
    if (shared) sendRefStep("account", shared.ref, shared.scenario, locale);
    // A full page load: every part of the page is drawn again for the signed-in visitor.
    window.location.assign(next);
  };

  return (
    <div className="auth-form">
      <form onSubmit={send} noValidate={false}>
        {register && (
          <div className="input">
            <label htmlFor="auth-name">{t.name} <span className="hint">{t.nameHint}</span></label>
            <input id="auth-name" type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div className="input">
          <label htmlFor="auth-email">{t.email}</label>
          <input id="auth-email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="input">
          <label htmlFor="auth-password">{t.password}</label>
          <span className="with-button">
            <input id="auth-password" type={shown ? "text" : "password"} required minLength={register ? minPassword : undefined} maxLength={128} autoComplete={register ? "new-password" : "current-password"} aria-describedby={register ? "auth-password-hint" : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" aria-pressed={shown} onClick={() => setShown((v) => !v)}>{shown ? t.hide : t.show}</button>
          </span>
          {register && <span className="hint" id="auth-password-hint">{t.passwordHint(minPassword)}</span>}
        </div>
        {error && <p className="bad" role="alert">{error}</p>}
        <button type="submit" className="primary big" disabled={busy}>{busy ? t.working : register ? t.register : t.signIn}</button>
      </form>
      {github && (
        <>
          <p className="or"><span>{t.or}</span></p>
          <button type="button" className="big github" onClick={() => { void authClient.signIn.social({ provider: "github", callbackURL: next }); }}>
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.4c-2.23.48-2.7-.95-2.7-.95-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
            {t.github}
          </button>
        </>
      )}
      <p className="switch">{register ? t.toSignIn : t.toRegister} <Link href={other}>{register ? t.toSignInLink : t.toRegisterLink}</Link></p>
      {register && <p className="muted small">{t.terms} <Link href={`/${locale}/privacy`}>{t.privacy}</Link></p>}
    </div>
  );
}
