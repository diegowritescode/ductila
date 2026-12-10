"use client";
import LockIcon from "@/components/LockIcon";
import { useBackend } from "@/lib/backend";
import type { Locale } from "@/lib/i18n";
import { isOpen, type Opening } from "@/lib/open";
import { useSession } from "@/lib/session";
import { site } from "@/lib/site-text";

/**
 * Beside a lesson or an exercise in a list, for a visitor without an account (09, amendment of 2026-12-10): open to
 * anyone, or with a padlock. Nothing for someone signed in, nor where accounts are off.
 */
export default function AccessTag({ kind, id, locale }: Opening & { locale: Locale }) {
  const { enabled } = useBackend();
  const { email } = useSession();
  if (!enabled || email !== null) return null;
  const t = site[locale].locked;
  return isOpen(kind, id)
    ? <span className="access open">{t.openTag}</span>
    : <span className="access shut"><LockIcon size={12} />{t.tag}</span>;
}
