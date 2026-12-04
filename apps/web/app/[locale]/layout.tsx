import Logo from "@/components/Logo";
import { Outfit } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import AccountNav from "@/components/AccountNav";
import ConsentBanner from "@/components/ConsentBanner";
import { BackendProvider } from "@/lib/backend";
import { isLocale, LOCALES } from "@/lib/i18n";
import { lab } from "@/lib/lab";
import { pages } from "@/lib/pages";
import { backendEnabled, emailSignInEnabled, githubEnabled, telemetryEnabled } from "@/lib/server/env";
import { SessionProvider } from "@/lib/session";

const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "600"], display: "swap" });

// Rendered per request: the layout reads server configuration (whether accounts are turned on).
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Accounts are offered only when the database is set and at least one way to sign in works.
  const github = backendEnabled && githubEnabled;
  const email = backendEnabled && emailSignInEnabled;
  return (
    <html lang={locale} className={outfit.className}>
      <body>
        <BackendProvider value={{ enabled: github || email, github, email, telemetry: telemetryEnabled }}>
          <SessionProvider>
            <nav className="top">
              <Link href={`/${locale}`} className="brand"><Logo /></Link>
              <span className="nav-right">
                <AccountNav locale={locale} />
                <span className="langs">{LOCALES.map((l) => <Link key={l} href={`/${l}`} aria-current={l === locale ? "true" : undefined}>{l.toUpperCase()}</Link>)}</span>
              </span>
            </nav>
            <ConsentBanner locale={locale} />
            {children}
            <footer className="site-foot"><Link href={`/${locale}/model`}>{pages[locale].footer.model}</Link><Link href={`/${locale}/lab`}>{lab[locale].footer}</Link><Link href={`/${locale}/privacy`}>{pages[locale].footer.privacy}</Link><span>{pages[locale].footer.note}</span></footer>
          </SessionProvider>
        </BackendProvider>
      </body>
    </html>
  );
}
