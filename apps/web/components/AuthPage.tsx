import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import Logo from "@/components/Logo";
import type { Locale } from "@/lib/i18n";
import { safeNext } from "@/lib/next-path";
import { backendEnabled } from "@/lib/server/env";
import { site } from "@/lib/site-text";

/** The page around the form: what the product is on one side, the form on the other. */
export default async function AuthPage({ mode, locale, next }: { mode: "login" | "register"; locale: Locale; next: string | undefined }) {
  const t = site[locale].auth;
  const to = safeNext(next, `/${locale}`);
  let minPassword = 8;
  if (backendEnabled) {
    // Someone already signed in has nothing to do here.
    if ((await (await import("@/lib/server/session")).sessionEmail()) !== null) redirect(to);
    minPassword = (await import("@/lib/server/auth")).MIN_PASSWORD;
  }
  const register = mode === "register";
  return (
    <main className="auth">
      <aside className="auth-panel">
        <Logo height={30} />
        <p className="auth-panel-title">{t.panelTitle}</p>
        <ul>{t.panel.map((line) => <li key={line}>{line}</li>)}</ul>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <h1>{register ? t.registerTitle : t.signInTitle}</h1>
          <p className="lede">{register ? t.registerLede : t.signInLede}</p>
          <AuthForm mode={mode} locale={locale} next={to} minPassword={minPassword} />
        </div>
      </section>
    </main>
  );
}
