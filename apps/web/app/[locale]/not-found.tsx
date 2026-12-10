"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site-text";

/**
 * An address that leads nowhere (H99), in the site's frame and language: what happened, and the ways on, in the
 * wide frame's head and a card.
 */
export default function NotFound() {
  const param = useParams<{ locale?: string }>().locale;
  const locale: Locale = param && isLocale(param) ? param : "es";
  const t = site[locale].missing;
  const nav = site[locale].nav;
  return (
    <main className="wide prose missing">
      <header className="wide-head">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>
      <section className="card go-links">
        <h2>{t.go}</h2>
        <ul>
          <li><Link href={`/${locale}`}>{nav.path} →</Link></li>
          <li><Link href={`/${locale}/exercises`}>{nav.levels} →</Link></li>
          <li><Link href={`/${locale}/learn`}>{nav.lessons} →</Link></li>
        </ul>
      </section>
    </main>
  );
}
