"use client";
import Link from "next/link";
import LockIcon from "@/components/LockIcon";
import { useBackend } from "@/lib/backend";
import type { Locale } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { site } from "@/lib/site-text";

/**
 * In the side column of a list, for a visitor without an account (09, amendment of 2026-12-10): how many open
 * without one, and the way in. Nothing for someone signed in, nor where accounts are off.
 */
export default function VisitorCard({ locale, open, total, path }: { locale: Locale; open: number; total: number; path: string }) {
  const { enabled } = useBackend();
  const { email } = useSession();
  if (!enabled || email !== null) return null;
  const t = site[locale].locked;
  const next = encodeURIComponent(path);
  return (
    <section className="card visitor-card" aria-labelledby="visitor-title">
      <p className="lock-tag"><LockIcon size={12} />{t.tag}</p>
      <h2 id="visitor-title">{t.side.title}</h2>
      <p>{t.side.text(open, total)}</p>
      <div className="gate-links">
        <Link className="pill primary" href={`/${locale}/register?next=${next}`}>{t.register}</Link>
        <Link className="pill ghost" href={`/${locale}/login?next=${next}`}>{t.signIn}</Link>
      </div>
    </section>
  );
}
