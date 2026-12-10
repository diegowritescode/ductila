import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import AuthArt from "@/components/art/AuthArt";
import AuthForm from "@/components/AuthForm";
import type { Locale } from "@/lib/i18n";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { safeNext } from "@/lib/next-path";
import { backendEnabled } from "@/lib/server/env";
import { site } from "@/lib/site-text";

/**
 * The page around the form (H100): on a wide screen, what the product is beside it, in the landing page's style,
 * with a maquette of level 1 that moves (`AuthArt`); signing up, its story plays once. On a phone, the maquette
 * in small over the form.
 */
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
  const [plain, accent] = t.panelTitle;
  return (
    <main className={`auth ${accentSerif.variable} ${mono.variable}`}>
      <section className="auth-stage">
        <p className="kicker rise-in" style={{ "--i": 0 } as CSSProperties}>{register ? t.eyebrowRegister : t.eyebrowSignIn}</p>
        <p className="auth-title rise-in" style={{ "--i": 1 } as CSSProperties}>{plain} <span className="serif-accent"><span className="hl">{accent}</span></span></p>
        <div className="auth-art-wrap"><AuthArt mode={mode} labels={t.art} /></div>
        <ol className="auth-points">
          {t.panel.map((line, i) => <li key={line} className="rise-in" style={{ "--i": i + 3 } as CSSProperties}><span className="num">{String(i + 1).padStart(2, "0")}</span>{line}</li>)}
        </ol>
      </section>
      <section className="auth-side">
        <div className="auth-card rise-in" style={{ "--i": 1 } as CSSProperties}>
          <h1>{register ? t.registerTitle : t.signInTitle}</h1>
          <p className="lede">{register ? t.registerLede : t.signInLede}</p>
          <AuthForm mode={mode} locale={locale} next={to} minPassword={minPassword} />
        </div>
      </section>
    </main>
  );
}
