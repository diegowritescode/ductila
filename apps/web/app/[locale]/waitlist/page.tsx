import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Waitlist from "@/components/Waitlist";
import { isLocale } from "@/lib/i18n";
import { waitlistEnabled } from "@/lib/server/env";
import { pageMetadata } from "@/lib/site";
import { VARIANTS, isRef, isVariant } from "@/lib/waitlist";
import { waitlistText } from "@/lib/waitlist-text";

export const dynamic = "force-dynamic";

// Reachable only by the links Diego shares: out of search engines, the sitemap and the site's links (07, section 5).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = waitlistText[locale].meta;
  return pageMetadata({ locale, path: "/waitlist", title: t.title, description: t.description, index: false });
}

/**
 * The waitlist experiment (ADR-026): each visit gets one of four messages at random, drawn here so the first
 * HTML already shows it. Nothing is kept in the browser, so a reload can draw another one.
 * `?m=judge` shows one message on purpose (a preview, not counted); `?ref=name` says where the link was shared.
 */
export default async function WaitlistPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string; ref?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { m, ref } = await searchParams;
  const named = isVariant(m);
  const variant = named ? m : VARIANTS[randomInt(VARIANTS.length)]!;
  return <Waitlist locale={locale} variant={variant} assigned={named ? "link" : "random"} from={isRef(ref) ? ref : null} enabled={waitlistEnabled} />;
}
