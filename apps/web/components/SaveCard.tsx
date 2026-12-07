import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { site } from "@/lib/site-text";

/**
 * After a level solved without an account (09): the offer to keep the progress and the stars. Creating the
 * account, or signing in, comes back to the same level, and what this browser holds goes to the account then; the
 * level opens on the design that was saved. The place a shared link names (`path` ends in ?ref=..., ADR-027) goes
 * along, so the account counts for it.
 */
export default function SaveCard({ locale, path }: { locale: Locale; path: string }) {
  const t = site[locale].save;
  const next = encodeURIComponent(path);
  return (
    <section className="card save-card" aria-labelledby="save-title">
      <h2 id="save-title">{t.title}</h2>
      <p>{t.text}</p>
      <div className="cta">
        <Link className="button primary" href={`/${locale}/register?next=${next}`}>{t.register}</Link>
        <Link className="button" href={`/${locale}/login?next=${next}`}>{t.signIn}</Link>
      </div>
    </section>
  );
}
