"use client";
// The landing page: a 3D story of level 1 (the traffic arrives, the queue fills, a second instance rises,
// the same load holds) that moves with the scroll, then scenes on the curve, what is inside, the Lab and the
// way in. Words in text.ts; figures from lib/landing-figures.ts. The 3D scene loads on this page only.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Logo from "@/components/Logo";
import { LOCALES, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site-text";
import { LandingContext } from "./context";
import { Sections } from "./sections/Sections";
import { ease, onStory, startStory, story } from "./story";
import { formatter, landingText, type LandingText } from "./text";
import type { LandingFigures } from "./types";
import { Words } from "./ui/Words";
import "./landing.css";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function HeroTitle({ t }: { t: LandingText }) {
  const [a, b] = t.hero.title;
  return (
    <h1 className="hero-title" aria-label={`${a} ${b}`}>
      <span className="line" style={{ "--i": 0 } as CSSProperties} aria-hidden="true"><span>{a}</span></span>{" "}
      <span className="line" style={{ "--i": 1 } as CSSProperties} aria-hidden="true"><span className="accent"><span className="hl">{b}</span></span></span>
    </h1>
  );
}

function CompareCard({ t, f, fmt }: { t: LandingText; f: LandingFigures; fmt: (n: number, d?: number) => string }) {
  const c = t.compare;
  const row = (label: string, r: { success: number; p99ms: number }, held: boolean) => (
    <div className={`cmp-row ${held ? "held" : "broke"}`}>
      <span className="cmp-label">{label}</span>
      <span className="cmp-n num">{fmt(r.success, 2)}&nbsp;%<small>{c.served}</small></span>
      <span className="cmp-n num">{fmt(r.p99ms, r.p99ms % 1 ? 1 : 0)} ms<small>{c.p99}</small></span>
      <span className="cmp-verdict">{held ? c.held : c.notHeld}</span>
    </div>
  );
  const goal = (r: { success: number; p99ms: number }) => r.success >= f.level1.goalPct && r.p99ms < f.level1.goalP99ms;
  return (
    <div className="cmp">
      {row(c.before, f.level1.before, goal(f.level1.before))}
      {row(c.after, f.level1.after, goal(f.level1.after))}
    </div>
  );
}

export default function Landing({ locale, figures, fontClass }: { locale: Locale; figures: LandingFigures; fontClass: string }) {
  const t = useMemo(() => landingText(locale, figures), [locale, figures]);
  const fmt = useMemo(() => formatter(locale), [locale]);
  const ctx = useMemo(() => ({ locale, t, f: figures, fmt }), [locale, t, figures, fmt]);
  const storyRef = useRef<HTMLElement>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const other = LOCALES.find((l) => l !== locale) ?? locale;
  const app = `/${locale}`;
  // The same pages as the site's bar: the landing stands in for the path until there is an account.
  const n = site[locale].nav;
  const pages = [
    { href: `${app}/learn`, label: n.lessons },
    { href: `${app}/exercises`, label: n.levels },
    { href: `${app}/lab`, label: n.lab },
    { href: `${app}/model`, label: n.model },
  ];
  const [menu, setMenu] = useState(false);
  const header = useRef<HTMLElement>(null);

  useEffect(() => setWebgl(hasWebGL()), []);
  useEffect(() => startStory(storyRef.current!), []);
  useEffect(() => {
    // Each caption's heading assembles as its moment arrives.
    const caps = Array.from(document.querySelectorAll<HTMLElement>("[data-caption]"));
    return onStory((time) => {
      caps.forEach((el, k) => {
        const p = story.reduced ? 1 : ease(time, k + 1 - 0.32, k + 1 + 0.08);
        el.style.setProperty("--p", p.toFixed(3));
      });
    });
  }, []);
  useEffect(() => {
    // On a narrow screen the pages fold into a menu, which closes on Escape and on a press outside the bar.
    if (!menu) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    const press = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", press); };
  }, [menu]);
  useEffect(() => {
    // The bar draws how far the reader is, and turns dark over the dark close.
    const nav = document.querySelector<HTMLElement>(".landing .nav");
    const check = () => {
      if (!nav) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.style.setProperty("--read", String(max > 0 ? window.scrollY / max : 0));
      const dark = Array.from(document.querySelectorAll<HTMLElement>('.landing [data-tone="dark"]')).some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= window.innerHeight * 0.45 && r.bottom > 40;
      });
      nav.dataset.over = dark ? "dark" : "light";
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);

  const L = t.labels;
  const { before, after } = figures.level1;
  return (
    <LandingContext.Provider value={ctx}>
      <div className={`landing ${fontClass}`}>
        <div className={`scene-wrap${webgl === false ? " no-webgl" : ""}`} aria-hidden="true">
          {webgl ? <Scene text={t} figures={figures} fmt={fmt} /> : null}
        </div>

        <header className="nav" ref={header}>
          <div className="nav-pill">
            <a className="brand" href="#inicio"><Logo height={24} /></a>
            <nav aria-label={t.sections}>
              {pages.map((p) => <Link key={p.href} href={p.href}>{p.label}</Link>)}
            </nav>
            <Link className="nav-lang" href={`/${other}`} hrefLang={other} lang={other}>{other.toUpperCase()}</Link>
            <Link className="nav-enter" href={`${app}/login`}>{t.signIn}</Link>
            <Link className="nav-cta" href={`${app}/register`}>{t.register}</Link>
            <button type="button" className="nav-burger" aria-label={n.menu} aria-expanded={menu} aria-controls="landing-menu" onClick={() => setMenu((v) => !v)}>
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d={menu ? "M5 5l10 10M15 5L5 15" : "M3 6h14M3 10h14M3 14h14"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <span className="nav-progress" aria-hidden="true" />
          </div>
          {menu && (
            <div className="nav-menu" id="landing-menu">
              {pages.map((p) => <Link key={p.href} href={p.href}>{p.label}</Link>)}
              <Link href={`${app}/login`}>{t.signIn}</Link>
            </div>
          )}
        </header>

        <main>
          <section className="story" ref={storyRef} aria-label={t.hero.eyebrow}>
            <div className="block hero" data-block id="inicio">
              <div className="wrap">
                <div className="hero-copy">
                  <p className="eyebrow">{t.hero.eyebrow}</p>
                  <HeroTitle t={t} />
                  <p className="hero-sub">{t.hero.body}</p>
                  <div className="actions">
                    {/* The path starts with a lesson, open to anyone (08); the account is asked for at the first level. */}
                    <Link className="btn primary" href={`${app}/learn/why-apis-fall`}>{t.hero.primary}</Link>
                    <a className="btn ghost" href="#momento-1">{t.hero.secondary}</a>
                  </div>
                  <ul className="hero-meta">{t.hero.chips.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              </div>
              <div className="cue" aria-hidden="true"><span>{t.hero.cue}</span><i /></div>
            </div>

            {t.moments.map((m, i) => (
              <div key={m.n} className={`block step step-${i + 1}`} data-block id={`momento-${i + 1}`}>
                <div className="wrap">
                  <article className="caption" data-caption={i + 1}>
                    <div className="cap-top">
                      <span className="cap-num">{m.n}</span>
                      <span className="kicker">{m.kicker}</span>
                      <span className="cap-dots" aria-hidden="true">
                        {t.moments.map((_, d) => <i key={d} className={d === i ? "on" : d < i ? "done" : undefined} />)}
                      </span>
                    </div>
                    <Words text={m.title} />
                    <p>{m.text}</p>
                    {i === 3 ? <CompareCard t={t} f={figures} fmt={fmt} /> : null}
                    {"fine" in m && m.fine ? <p className="fine">{m.fine}</p> : null}
                  </article>
                </div>
              </div>
            ))}
          </section>

          {/* Labels that ride on the maquette, placed by the scene */}
          <div className="labels" aria-hidden="true">
            <div className="label" data-label="clients"><span>{L.clients}</span><b className="num" data-v /></div>
            <div className="label dark" data-label="api"><span>{L.api}</span><b className="num" data-v /></div>
            <div className="label copper" data-label="queue"><span>{L.queue}</span><b className="num" data-v /></div>
            <div className="label bad" data-label="rejected"><span>{L.rejected}</span><b className="num" data-v /></div>
            <div className="label ok" data-label="served"><span>{L.served}</span><b className="num" data-v /></div>
            <div className="label dark" data-label="api2"><span>{L.api2}</span><b className="num" data-v /></div>
            <div className="verdict broke" data-label="verdict-before"><b>{t.compare.notHeld}</b><span className="num">{fmt(before.success, 2)}&nbsp;% · p99 {fmt(before.p99ms)} ms</span></div>
            <div className="verdict held" data-label="verdict-after"><b>{t.compare.held}</b><span className="num">{fmt(after.success, 2)}&nbsp;% · p99 {fmt(after.p99ms, after.p99ms % 1 ? 1 : 0)} ms</span></div>
          </div>

          <div className="solid">
            <Sections />
            <footer className="foot" data-tone="dark">
              <div className="wrap foot-row">
                <Logo height={20} />
                <Link href={`${app}/model`}>{t.foot.model}</Link>
                <Link href={`${app}/lab`}>{t.foot.lab}</Link>
                <Link href={`${app}/privacy`}>{t.foot.privacy}</Link>
                <Link href={`${app}/learn`}>{n.lessons}</Link>
                <Link href={`${app}/exercises`}>{n.levels}</Link>
                <Link href={`/${other}`} hrefLang={other} lang={other}>{other === "en" ? "English" : "Español"}</Link>
                <span className="foot-fine">{t.foot.note}</span>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </LandingContext.Provider>
  );
}
