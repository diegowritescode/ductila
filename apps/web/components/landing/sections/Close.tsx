// The dark close. The logo's d is drawn as the section arrives, and its copper bend comes last:
// the one part of the mark that gives.
"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRef } from "react";
import parts from "@/lib/logo-parts.json";
import { useLanding } from "../context";
import { DONE } from "./hooks";
import { ProvideScene, Title } from "./kit";
import { useReducedMotion } from "../ui/scroll";

export function Close() {
  const { t, locale } = useLanding();
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 0.55"] });
  const p = useTransform(scrollYProgress, (v) => v);
  const prog = reduced ? DONE : p;
  const bowl = useTransform(prog, [0.25, 0.6], [0, 1]);
  const stem = useTransform(prog, [0.45, 0.72], [0, 1]);
  const bend = useTransform(prog, [0.72, 0.98], [0, 1]);
  const glow = useTransform(prog, [0.9, 1], [0, 1]);
  const c = t.close;
  return (
    <ProvideScene progress={prog} enter={prog} reduced={reduced}>
      <section className="rs-band close" id="empieza" ref={ref} data-tone="dark" aria-label={c.title.replace(/\*/g, "")}>
        <div className="wrap close-grid">
          <div>
            <Title text={c.title} />
            <p className="close-text">{c.text}</p>
            <div className="actions">
              <Link className="btn primary" href={`/${locale}/register`}>{c.primary}</Link>
              <Link className="btn ghost" href={`/${locale}/login`}>{c.secondary}</Link>
            </div>
          </div>
          <div className="close-art" aria-hidden="true">
            <svg viewBox="4 2 60 62" className="close-mark">
              <motion.circle cx={parts.bowl.cx} cy={parts.bowl.cy} r={parts.bowl.r} className="m-stem" strokeWidth={parts.stroke} strokeLinecap="round" style={{ pathLength: bowl, rotate: -90 }} />
              <motion.path d={parts.stem} className="m-stem" strokeWidth={parts.stroke} style={{ pathLength: stem }} />
              <motion.path d={parts.bend} className="m-glow" strokeWidth={parts.stroke * 2.2} style={{ opacity: glow }} />
              <motion.path d={parts.bend} className="m-bend" strokeWidth={parts.stroke} strokeLinecap="round" style={{ pathLength: bend }} />
            </svg>
          </div>
        </div>
      </section>
    </ProvideScene>
  );
}
