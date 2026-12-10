"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import { authClient } from "@/lib/auth-client";
import { useBackend } from "@/lib/backend";
import { LOCALES, type Locale } from "@/lib/i18n";
import { clearLocalProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { site } from "@/lib/site-text";

/** The bar at the top of every page. On a narrow screen its links fold into a menu. */
export default function SiteNav({ locale }: { locale: Locale }) {
  const t = site[locale].nav;
  const { enabled } = useBackend();
  const { email } = useSession();
  const pathname = usePathname() ?? `/${locale}`;
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const bar = useRef<HTMLElement>(null);

  // Both menus close when the page changes, on Escape, and on a press outside the bar.
  useEffect(() => { setMenu(false); setAccount(false); }, [pathname]);
  useEffect(() => {
    if (!menu && !account) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setAccount(false); } };
    const press = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) { setMenu(false); setAccount(false); } };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", press); };
  }, [menu, account]);

  const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  const under = (path: string) => rest === path || rest.startsWith(`${path}/`);
  // Every page a visitor can open on its own is a link here: the path first (08), then its lessons and exercises, then
  // how the engine is checked and what it simulates. Signed out, the home page is the landing, not the path, so the
  // path is not offered (H104); the logo still leads home.
  const visitor = enabled && !email;
  const links = [
    ...(visitor ? [] : [{ href: `/${locale}`, label: t.path, current: rest === "" }]),
    { href: `/${locale}/learn`, label: t.lessons, current: under("/learn") },
    { href: `/${locale}/exercises`, label: t.levels, current: under("/exercises") || under("/play") },
    { href: `/${locale}/lab`, label: t.lab, current: under("/lab") },
    { href: `/${locale}/model`, label: t.model, current: under("/model") },
  ];
  // The account's progress stays in the account: whoever uses this browser next starts from nothing.
  const signOut = () => { void authClient.signOut().then(() => { clearLocalProgress(); window.location.assign(`/${locale}`); }); };

  return (
    <nav className="top" ref={bar} aria-label="Ductila">
      <div className="top-in">
        <Link href={`/${locale}`} className="brand"><Logo /></Link>
        <div className={`top-links${menu ? " open" : ""}`} id="top-links">
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={l.current ? "page" : undefined}>{l.label}</Link>)}
          {enabled && !email && (
            <span className="top-auth">
              <Link className="button" href={`/${locale}/login`}>{t.signIn}</Link>
              <Link className="button primary" href={`/${locale}/register`}>{t.register}</Link>
            </span>
          )}
        </div>
        <div className="top-right">
          {/* The other language opens the same page, not the home page. */}
          <span className="langs" role="group" aria-label={t.language}>
            {LOCALES.map((l) => <Link key={l} href={`/${l}${rest}`} hrefLang={l} aria-current={l === locale ? "true" : undefined}>{l.toUpperCase()}</Link>)}
          </span>
          {enabled && email && (
            <span className="account">
              <button type="button" className="avatar" aria-label={t.account} aria-expanded={account} aria-controls="account-menu" onClick={() => { setAccount((v) => !v); setMenu(false); }}>{email.slice(0, 1).toUpperCase()}</button>
              {account && (
                <span className="account-menu" id="account-menu">
                  <span className="who" title={email}>{email}</span>
                  <Link href={`/${locale}/account`}>{t.accountPage}</Link>
                  <button type="button" onClick={signOut}>{t.signOut}</button>
                </span>
              )}
            </span>
          )}
          <button type="button" className="burger" aria-label={t.menu} aria-expanded={menu} aria-controls="top-links" onClick={() => { setMenu((v) => !v); setAccount(false); }}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d={menu ? "M5 5l10 10M15 5L5 15" : "M3 6h14M3 10h14M3 14h14"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
    </nav>
  );
}
