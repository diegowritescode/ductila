"use client";
import Link from "next/link";
import { useBackend } from "@/lib/backend";
import type { Locale } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { site } from "@/lib/site-text";

/**
 * The way back from a page. Signed in it is the path, the home page. For a visitor without an account the home page is
 * the landing, so it is the list of exercises instead (H106), as the bar and the footer already leave the path out.
 */
export default function BackLink({ locale, label }: { locale: Locale; label: string }) {
  const { enabled } = useBackend();
  const { email } = useSession();
  return enabled && email === null
    ? <Link href={`/${locale}/exercises`} className="back">← {site[locale].nav.levels}</Link>
    : <Link href={`/${locale}`} className="back">← {label}</Link>;
}
