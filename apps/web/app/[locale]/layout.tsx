import { Outfit } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, LOCALES } from "@/lib/i18n";

const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "600"], display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={outfit.className}>
      <body>
        <nav className="top">
          <Link href={`/${locale}`} className="brand">ductila</Link>
          <span className="langs">{LOCALES.map((l) => <Link key={l} href={`/${l}`} aria-current={l === locale ? "true" : undefined}>{l.toUpperCase()}</Link>)}</span>
        </nav>
        {children}
      </body>
    </html>
  );
}
