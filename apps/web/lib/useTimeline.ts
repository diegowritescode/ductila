"use client";
import { useEffect, useState } from "react";

/** Time cursor over the samples of a run: restarts and plays whenever a new result arrives. */
export function useTimeline(resultKey: unknown, sampleCount: number) {
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const lastTick = Math.max(0, sampleCount - 1);

  useEffect(() => { setTick(0); setPlaying(sampleCount > 0); }, [resultKey, sampleCount]);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTick(lastTick); setPlaying(false); return; }
    let raf = 0, prev = 0, acc = 0;
    const frame = (ts: number) => {
      acc += prev ? Math.min(100, ts - prev) : 0;
      prev = ts;
      const adv = Math.floor(acc / 12.5); // 8x real time at 100 ms per sample
      if (adv > 0) {
        acc -= adv * 12.5;
        setTick((k) => { const n = Math.min(lastTick, k + adv); if (n >= lastTick) setPlaying(false); return n; });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, lastTick]);

  const toggle = () => { if (tick >= lastTick) setTick(0); setPlaying((p) => !p); };
  const seek = (k: number) => { setPlaying(false); setTick(k); };
  return { tick, playing, lastTick, toggle, seek };
}
