"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import type { Variant } from "@/lib/waitlist";
import { waitlistText } from "@/lib/waitlist-text";

type State = "idle" | "sending" | "done";

/**
 * The waitlist page (ADR-026): the message the server drew, and the form. The visit is counted once the page
 * runs in a browser, so link previews and crawlers that run no script are not counted. A message named by
 * the link (`?m=`) is a preview and is not counted.
 */
export default function Waitlist({ locale, variant, assigned, from, enabled }: { locale: Locale; variant: Variant; assigned: "random" | "link"; from: string | null; enabled: boolean }) {
  const t = waitlistText[locale];
  const m = t.messages[variant];
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || assigned !== "random") return;
    void fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "visit", variant, locale, ref: from }), keepalive: true }).catch(() => {});
  }, [enabled, assigned, variant, locale, from]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t.form.errors.email);
    if (!consent) return setError(t.form.errors.consent);
    setError(null);
    setState("sending");
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "signup", variant, locale, ref: from, assigned, email: email.trim(), consent, website }),
      });
      if (r.status === 204) return setState("done");
      setError(r.status === 429 ? t.form.errors.busy : r.status === 400 ? t.form.errors.email : t.form.errors.other);
    } catch {
      setError(t.form.errors.other);
    }
    setState("idle");
  }

  return (
    <main className="wait" data-variant={variant}>
      <section className="wait-pitch">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title}</h1>
        <p className="lede">{m.lede}</p>
        <ul>{m.points.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
      <section className="wait-card" aria-labelledby="wait-form-title">
        {state === "done" ? (
          <div className="wait-done" role="status">
            <h2 id="wait-form-title">{t.form.doneTitle}</h2>
            <p>{t.form.done}</p>
            <Link className="next-up" href={`/${locale}/play/square-2017`}>{t.form.tryNow} →</Link>
          </div>
        ) : (
          <>
            <h2 id="wait-form-title">{t.form.title}</h2>
            <p className="muted">{t.form.text}</p>
            {enabled ? (
              <form onSubmit={submit} noValidate>
                <div className="input">
                  <label htmlFor="wait-email">{t.form.email}</label>
                  <input id="wait-email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                {/* Left empty by people, who never see it; a program filling every field fills this one too. */}
                <div className="wait-trap" aria-hidden="true">
                  <label htmlFor="wait-website">Website</label>
                  <input id="wait-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <label className="wait-consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>{t.form.consent} <Link href={`/${locale}/privacy#waitlist`}>{t.form.privacy}</Link></span>
                </label>
                {error && <p className="bad" role="alert">{error}</p>}
                <button type="submit" className="primary big" disabled={state === "sending"}>{state === "sending" ? t.form.sending : t.form.submit}</button>
              </form>
            ) : <p>{t.form.unavailable}</p>}
          </>
        )}
      </section>
    </main>
  );
}
