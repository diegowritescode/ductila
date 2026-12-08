"use client";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { clearLocalProgress } from "@/lib/progress";
import { site } from "@/lib/site-text";

/** Deleting the account: what goes with it, and the account's email typed again so a slip deletes nothing. */
export default function AccountDelete({ locale, email }: { locale: Locale; email: string }) {
  const t = site[locale].accountPage;
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<"idle" | "working" | "failed" | "mismatch" | "done">("idle");
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  const remove = async () => {
    setState("working");
    try {
      const res = await fetch("/api/account", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: typed.trim() }) });
      if (res.status === 400) { setState("mismatch"); return; }
      if (!res.ok) { setState("failed"); return; }
      // The answer already ended the session and cleared its cookie.
      clearLocalProgress();
      setState("done");
    } catch {
      setState("failed");
    }
  };

  if (state === "done") {
    return (
      <section className="card account-delete" aria-live="polite">
        <p className="ok">{t.done}</p>
        <p><a href={`/${locale}`}>{t.home}</a></p>
      </section>
    );
  }
  return (
    <section className="card account-delete" aria-labelledby="delete-title">
      <h2 id="delete-title">{t.deleteTitle}</h2>
      <ul>{t.deleteWhat.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="muted">{t.deleteKeeps} <Link href={`/${locale}/privacy`}>{site[locale].auth.privacy}</Link></p>
      <label htmlFor="delete-email">{t.confirm}</label>
      <input id="delete-email" type="email" autoComplete="off" value={typed} onChange={(e) => { setTyped(e.target.value); if (state === "mismatch") setState("idle"); }} />
      <button type="button" className="danger" disabled={!matches || state === "working"} onClick={() => void remove()}>{state === "working" ? t.working : t.button}</button>
      {state === "mismatch" && <p className="bad" role="alert">{t.mismatch}</p>}
      {state === "failed" && <p className="bad" role="alert">{t.failed}</p>}
    </section>
  );
}
