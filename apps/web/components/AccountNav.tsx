"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useBackend } from "@/lib/backend";
import { messages, type Locale } from "@/lib/i18n";
import { useSession } from "@/lib/session";

export default function AccountNav({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const { enabled } = useBackend();
  const { email, pending } = useSession();
  if (!enabled || pending) return null;
  if (!email) return <Link className="account" href={`/${locale}/login`}>{t.signIn}</Link>;
  return (
    <span className="account">
      <span className="who" title={email}>{email}</span>
      <button type="button" onClick={() => { void authClient.signOut().then(() => window.location.reload()); }}>{t.signOut}</button>
    </span>
  );
}
