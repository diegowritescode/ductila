"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

/**
 * The way in from something that opens with an account. A design opened from a shared link travels in the address
 * fragment (#d=...), which the server never sees, so the links add it here: after signing in, the same design opens.
 * The place a shared link names (`path` ends in ?ref=..., ADR-027) goes along too.
 */
export default function GateLinks({ locale, path, register, signIn }: { locale: Locale; path: string; register: string; signIn: string }) {
  const [next, setNext] = useState(encodeURIComponent(path));
  useEffect(() => { setNext(encodeURIComponent(path + window.location.hash)); }, [path]);
  return (
    <div className="gate-links">
      <Link className="pill primary" href={`/${locale}/register?next=${next}`}>{register}</Link>
      <Link className="pill ghost" href={`/${locale}/login?next=${next}`}>{signIn}</Link>
    </div>
  );
}
