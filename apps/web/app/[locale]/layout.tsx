import { notFound } from "next/navigation";
import ConsentBanner from "@/components/ConsentBanner";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import { BackendProvider } from "@/lib/backend";
import { outfit } from "@/lib/font";
import { isLocale } from "@/lib/i18n";
import { backendEnabled, githubEnabled, telemetryEnabled } from "@/lib/server/env";
import { SessionProvider } from "@/lib/session";

// Rendered per request: the layout reads server configuration (whether accounts are turned on).
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Who is signed in is read here, so the first HTML already shows the right navigation.
  const email = backendEnabled ? await (await import("@/lib/server/session")).sessionEmail() : null;
  return (
    <html lang={locale} className={`${outfit.className} ${outfit.variable}`}>
      <body>
        <BackendProvider value={{ enabled: backendEnabled, github: backendEnabled && githubEnabled, telemetry: telemetryEnabled }}>
          <SessionProvider initialEmail={email}>
            <SiteNav locale={locale} />
            <ConsentBanner locale={locale} />
            {children}
            <SiteFooter locale={locale} path={!backendEnabled || email !== null} />
          </SessionProvider>
        </BackendProvider>
      </body>
    </html>
  );
}
