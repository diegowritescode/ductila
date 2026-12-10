"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { CSSProperties } from "react";
import MissingArt from "@/components/art/MissingArt";
import { isLocale, type Locale } from "@/lib/i18n";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { site } from "@/lib/site-text";

/**
 * An address that leads nowhere (H99, drawn in H100), in the site's frame and language: what happened and the ways
 * on, beside a maquette of a road that ends at a barrier before an empty plot (`MissingArt`).
 */
export default function NotFound() {
  const param = useParams<{ locale?: string }>().locale;
  const locale: Locale = param && isLocale(param) ? param : "es";
  const t = site[locale].missing;
  const nav = site[locale].nav;
  return (
    <main className={`missing ${accentSerif.variable} ${mono.variable}`}>
      <div className="missing-copy">
        <p className="kicker rise-in" style={{ "--i": 0 } as CSSProperties}>{t.eyebrow}</p>
        <h1 className="missing-title rise-in" style={{ "--i": 1 } as CSSProperties}>{t.title[0]} <span className="serif-accent"><span className="hl">{t.title[1]}</span></span></h1>
        <p className="lede rise-in" style={{ "--i": 2 } as CSSProperties}>{t.lede}</p>
        <div className="missing-go rise-in" style={{ "--i": 3 } as CSSProperties}>
          <Link className="pill primary" href={`/${locale}`}>{t.home}</Link>
          <Link className="pill ghost" href={`/${locale}/exercises`}>{nav.levels}</Link>
          <Link className="pill ghost" href={`/${locale}/learn`}>{nav.lessons}</Link>
        </div>
      </div>
      <div className="missing-art-wrap"><MissingArt label={t.art} /></div>
    </main>
  );
}
