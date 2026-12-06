"use client";
import { useEffect, useRef, useState } from "react";

/** Milliseconds of screen time per sample: 8x real time at 100 ms per sample. */
const PLAY_MS = 12.5;
/** The replay of the break goes at 2x real time, so the collapse can be followed. */
const ENCORE_MS = 50;

/**
 * Time cursor over the samples of a run: restarts and plays whenever a new result arrives. With `encore`, a
 * segment of ticks around where the run broke, the first play of a result ends with a short replay of that
 * segment, slower (06, section 5); `replaying` says it is on, and `skip` ends it. Any seek or pause ends it too.
 * With reduced motion the cursor goes straight to the end, and there is no replay.
 */
export function useTimeline(resultKey: unknown, sampleCount: number, encore: { from: number; to: number } | null = null) {
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const lastTick = Math.max(0, sampleCount - 1);
  const at = useRef(0);
  const wanted = useRef(encore);
  const pending = useRef(false);
  useEffect(() => { at.current = tick; }, [tick]);
  useEffect(() => { wanted.current = encore; });

  useEffect(() => { setTick(0); setPlaying(sampleCount > 0); setReplaying(false); pending.current = true; }, [resultKey, sampleCount]);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { pending.current = false; setReplaying(false); setTick(lastTick); setPlaying(false); return; }
    const perTick = replaying ? ENCORE_MS : PLAY_MS;
    const end = replaying ? Math.min(lastTick, wanted.current?.to ?? lastTick) : lastTick;
    let cur = at.current, raf = 0, prev = 0, acc = 0;
    const finish = () => {
      if (replaying) { setReplaying(false); setPlaying(false); setTick(lastTick); return; }
      const e = wanted.current;
      if (pending.current && e && e.from < e.to) {
        // Back to just before the break, and on at the replay's pace: `replaying` sets this effect up again.
        pending.current = false;
        at.current = e.from;
        setTick(e.from);
        setReplaying(true);
        return;
      }
      pending.current = false;
      setPlaying(false);
    };
    const frame = (ts: number) => {
      acc += prev ? Math.min(100, ts - prev) : 0;
      prev = ts;
      const adv = Math.floor(acc / perTick);
      if (adv > 0) {
        acc -= adv * perTick;
        cur = Math.min(end, cur + adv);
        setTick(cur);
        if (cur >= end) { finish(); return; }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, replaying, lastTick]);

  /** The player takes over: no replay of the break after this. */
  const stopReplay = () => { pending.current = false; setReplaying(false); };
  const toggle = () => { stopReplay(); if (tick >= lastTick) setTick(0); setPlaying((p) => !p); };
  const seek = (k: number) => { stopReplay(); setPlaying(false); setTick(k); };
  const skip = () => { stopReplay(); setPlaying(false); setTick(lastTick); };
  return { tick, playing, lastTick, toggle, seek, replaying, skip };
}
