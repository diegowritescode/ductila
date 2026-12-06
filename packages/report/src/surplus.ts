/*
 * What is spare in a design (06, section 3, third layer of the verdict): components no request went
 * through, and capacity the run never used. Measured on the run, not read from the design: a component
 * holds a slot while it waits for the ones it calls, so a reading of its own work alone would call almost
 * every front service idle.
 */
import type { RunResult } from "@strukt/engine";
import type { Model, NodeKind } from "@strukt/model";
import type { Finding } from "./findings.ts";

/** A component whose busiest moment used less than this share of its slots has capacity to spare. */
export const SPARE_SHARE = 0.1;

/** Kinds the player sizes and pays for by capacity (as in the cost). Outside services are not the player's. */
const SIZED = new Set<NodeKind>(["service", "worker", "database", "gateway", "cache"]);

export interface SurplusOptions {
  /** Components the player may not change, such as a level's locked ones: nothing is said about them. */
  skip?: readonly string[];
}

/**
 * The spare parts of a run, in node id order: `noTraffic` for a component nothing reached, and
 * `idleAtPeak` for one whose busiest sample used less than SPARE_SHARE of its slots. The second needs a
 * sampled run; without samples only the first is said.
 */
export function surplus(model: Model, run: RunResult, opts: SurplusOptions = {}): Finding[] {
  const skip = new Set(opts.skip ?? []);
  const out: Finding[] = [];
  run.nodes.forEach((t, i) => {
    const n = model.nodes[t.id];
    if (!n || n.kind === "source" || skip.has(t.id)) return;
    if (t.received === 0) { out.push({ code: "noTraffic", severity: "note", node: t.id, values: {} }); return; }
    if (!SIZED.has(n.kind) || run.samples.length === 0) return;
    let busy = 0, slots = 0, share = 0;
    for (const row of run.samples) {
      const s = row[i]!;
      if (s.servers > 0 && s.busy / s.servers > share) { share = s.busy / s.servers; busy = s.busy; slots = s.servers; }
    }
    if (share < SPARE_SHARE) {
      if (slots === 0) slots = run.samples.find((row) => row[i]!.servers > 0)?.[i]!.servers ?? 0;
      out.push({ code: "idleAtPeak", severity: "note", node: t.id, values: { usedPct: Math.round(share * 1000) / 10, busy, slots } });
    }
  });
  return out.sort((a, b) => (a.node! < b.node! ? -1 : a.node! > b.node! ? 1 : 0));
}
