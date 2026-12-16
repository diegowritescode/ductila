import Link from "next/link";
import type { CSSProperties } from "react";
import LockedArt from "@/components/art/LockedArt";
import GateLinks from "@/components/GateLinks";
import LockIcon from "@/components/LockIcon";
import RefVisit from "@/components/RefVisit";
import { messages, type Locale } from "@/lib/i18n";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { LESSONS, lessonById } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { SHOWCASE } from "@/lib/open";
import { site } from "@/lib/site-text";

/**
 * What a visitor without an account sees in place of a lesson or an exercise that opens with one (09, amendment of
 * 2026-12-10), in the style of the sign-in page: what it is, a maquette of a fenced block behind a closed gate
 * (`LockedArt`) and what an account opens; beside it, the way in and what opens without an account. `path` is where
 * signing in comes back to. `from` is the place a shared link names (ADR-027): the visit is counted here, and the
 * account made from here counts for it.
 */
export default function Locked({ locale, kind, eyebrow, title, brief, path, from = null, scenario }: {
  locale: Locale; kind: "lesson" | "exercise"; eyebrow: string; title: string; brief: string; path: string; from?: string | null; scenario?: string;
}) {
  const t = site[locale].locked;
  const m = messages[locale];
  const scenarios = allScenarios();
  const count = (k: string) => scenarios.filter((s) => s.kind === k).length;
  const points = t.points({ levels: count("level"), incidents: count("incident"), challenges: count("challenge"), proposals: count("proposal"), lessons: LESSONS.length });
  const open = SHOWCASE.flatMap((o) => {
    if (o.kind === "lesson") {
      const l = lessonById(o.id);
      return l ? [{ href: `/${locale}/learn/${l.id}`, label: m.lessonPlayer.eyebrow(l.order), title: l.title[locale] }] : [];
    }
    const s = scenarios.find((x) => x.id === o.id);
    return s ? [{ href: `/${locale}/play/${s.id}`, label: `${m.trackLabel(s.kind)} ${s.order}`, title: s.text[locale].title }] : [];
  });
  return (
    <main className={`auth locked ${accentSerif.variable} ${mono.variable}`}>
      <section className="auth-stage">
        <p className="kicker rise-in" style={{ "--i": 0 } as CSSProperties}>{eyebrow}</p>
        <h1 className="locked-title rise-in" style={{ "--i": 1 } as CSSProperties}>{title}</h1>
        <p className="lede rise-in" style={{ "--i": 2 } as CSSProperties}>{brief}</p>
        <div className="auth-art-wrap"><LockedArt labels={t.art} /></div>
        <ol className="auth-points">
          {points.map((line, i) => <li key={line} className="rise-in" style={{ "--i": i + 4 } as CSSProperties}><span className="num">{String(i + 1).padStart(2, "0")}</span>{line}</li>)}
        </ol>
      </section>
      <section className="auth-side">
        <div className="auth-card locked-card rise-in" style={{ "--i": 1 } as CSSProperties}>
          <p className="lock-tag"><LockIcon size={12} />{t.tag}</p>
          <h2>{t.title[kind]}</h2>
          <p className="lede">{t.lede[kind]}</p>
          <GateLinks locale={locale} path={path} register={t.register} signIn={t.signIn} />
          <p className="or">{t.tryTitle}</p>
          <ul className="open-list">
            {open.map((o) => (
              <li key={o.href}>
                <Link href={o.href}><span className="eyebrow">{o.label}</span><strong>{o.title}</strong><span className="go" aria-hidden="true">→</span></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {from && scenario && <RefVisit from={from} scenario={scenario} locale={locale} />}
    </main>
  );
}
