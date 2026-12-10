"use client";
// Everything below the drawn story. The scenes are transparent and this wrapper paints the
// background, so the one change of light (to the dark close) is a blend, not an edge.
import { motion, transform, useScroll, useTransform } from "framer-motion";
import { useLayoutEffect, useRef } from "react";
import { Close } from "./Close";
import { Curve } from "./Curve";
import { Inside } from "./Inside";
import { Lab } from "./Lab";

const TONES = { light: "#F6F8F6", dark: "#0A2228" } as const;

export function Sections() {
  const ref = useRef<HTMLDivElement>(null);
  const stops = useRef<{ y: number[]; c: string[] }>({ y: [0, 1], c: [TONES.light, TONES.light] });
  const { scrollY } = useScroll();
  const background = useTransform(scrollY, (y) => transform(y, stops.current.y, stops.current.c));

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const vh = window.innerHeight;
      const y: number[] = [];
      const c: string[] = [];
      root.querySelectorAll<HTMLElement>("[data-tone]").forEach((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        const color = el.dataset.tone === "dark" ? TONES.dark : TONES.light;
        const a = top - vh * 0.45;
        const b = Math.max(a + 1, top + el.offsetHeight - vh * 0.55);
        if (y.length && a <= y[y.length - 1]!) y[y.length - 1] = a - 1;
        y.push(a, b);
        c.push(color, color);
      });
      if (y.length) stops.current = { y, c };
      background.set(transform(window.scrollY, stops.current.y, stops.current.c));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [background]);

  return (
    <motion.div className="cycle" ref={ref} style={{ backgroundColor: background }}>
      <Curve />
      <Inside />
      <Lab />
      <Close />
    </motion.div>
  );
}
