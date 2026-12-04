import type { TrackKind } from "@/lib/site-text";

/** One run of level 1, as the landing page shows it: totals, and one value per second. */
export interface Run {
  requests: number; ok: number; failed: number;
  /** Served, as a percentage of what arrived, to two decimals. */
  success: number;
  p50ms: number; p99ms: number;
  okPerSec: number[]; failPerSec: number[];
  /** Requests waiting in the API's queue, sampled once a second. */
  queued: number[];
  /** Share of the API's slots in use, 0 to 1, sampled once a second. */
  busy: number[];
}

/** Every figure on the landing page, computed from its source (lib/landing-figures.ts). */
export interface LandingFigures {
  engine: string;
  level1: {
    /** The scenario's own numbers: traffic, slots, service time, queue limit, goal and the fix. */
    rps: number; concurrency: number; serviceMs: number; queueLimit: number; goalPct: number; goalP99ms: number; instancesAfter: number;
    seed: number; seconds: number;
    before: Run; after: Run;
  };
  saturation: { knee: { real: number; engine: number }; breaking: { real: number; engine: number }; rows: { rps: number; real: number; engine: number }[] };
  retry: { real: string[][]; engine: string[][]; recovers: Record<string, { real: boolean; engine: boolean }>; agrees: boolean };
  usl: { tolerancePct: number; rows: { n: number; real: number; engine: number; fitted: boolean; errorPct: number }[] };
  /** Titles of what there is to play, by track, in the page's language. */
  tracks: Record<TrackKind, { title: string; source?: string }[]>;
}
