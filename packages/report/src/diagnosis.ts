/*
 * Why the first component gave way, in figures from the run (10, idea 1): what reached it each second and what it
 * served, its copies and how long each call held a slot, how much of that was its own work and what it waited on,
 * and how many of the calls were retries. Read from the same samples as the break point; nothing is simulated
 * again. It points at the knob that matters without saying what to set it to. Codes and numbers, never prose
 * (ADR-012).
 *
 * Each figure is said only when it can be read from the run without guessing: a caller that retries towards
 * several components does not say how many of its retries went to this one, so its retries are not counted.
 */
import type { NodeSample, RunResult } from "@strukt/engine";
import type { Edge, Model } from "@strukt/model";
import type { BreakPoint } from "./breakpoint.ts";
import { fullMeanUs, hasCapacity, policyOf, waits } from "./findings.ts";

export interface Diagnosis {
  /** The component that gave way first: the break point's origin. */
  node: string;
  /** What it handles: calls, or messages when it is a queue or takes its work from one. */
  unit: "calls" | "messages";
  /** The queue its work comes from, when every call reaches it through queues: the first of them by id. */
  queue?: string;
  /** Calls or messages that reached it per second while it gave way, retries included. Behind queues: what reached them. */
  inPerS: number;
  /** What it finished per second. */
  servedPerS: number;
  /** What it, or the queues in front of it, turned away per second. */
  rejectedPerS: number;
  /** Its copies and the calls each one serves at once. Absent where nothing limits them, as in a queue. A database's are its main copy's. */
  instances?: number;
  concurrency?: number;
  /** How long each call held its slot, in milliseconds: its own work and any wait on what it calls. */
  holdMs?: number;
  /** Its own work per call, in milliseconds, when the calls held their slots clearly longer than that. */
  ownMs?: number;
  /** The component it called and waited on, when that wait took most of each call's time. */
  waitsOn?: string;
  /** Retries per second among what reached it, from callers that retry only towards it, and the one that sent most. */
  retriesPerS?: number;
  retriedBy?: string;
  /**
   * Behind queues: messages per second the queues handed out again because a consumer failed on them, when they were a
   * clear share of what reached them. They are part of `inPerS`, as retries are. Engines before 0.9.2 do not count them.
   */
  redeliveredPerS?: number;
  /**
   * A database's read replicas, each as big as its main copy, and the reads per second among what reached it, which
   * go to them: the share of reads the model gives, of what arrived. Writes stay on the main copy.
   */
  replicas?: number;
  readsPerS?: number;
  /** A gateway's rate limit, when it turned calls away with more arriving than the limit. */
  limitPerS?: number;
}

const SEC = 1_000_000;
/** The longest stretch read, from the moment it gave way: the first seconds say why. */
const WINDOW_US = 5 * SEC;
/** The shortest stretch read, so a moment's noise does not make the figures. */
const MIN_WINDOW_US = SEC;
/** Calls that held their slot this many times longer than its own work: the component was slow, or waited. */
const SLOWER = 1.5;
/** ... and this many times longer: something it called is the likely reason. */
const WAITED = 2;
/** Retries are said when they are at least this share of what arrived. */
const RETRY_SHARE = 0.1;

const round = (x: number, digits = 0): number => Math.round(x * 10 ** digits) / 10 ** digits;
const retries = (model: Model, e: Edge): boolean => (policyOf(model, e)?.maxRetries ?? 0) > 0;

export function diagnose(model: Model, run: RunResult, bp: BreakPoint | null): Diagnosis | null {
  const o = bp?.origin;
  // A component that was down or cut off gave way because of the fault, which the break note already says. One whose
  // calls timed out did not fill up: its figures are the timeouts, which the note gives.
  if (!o || o.cause === "timingOut" || o.fault === "down" || o.fault === "partition") return null;
  const node = model.nodes[o.node];
  const index = new Map(run.nodes.map((n, i) => [n.id, i]));
  const i = index.get(o.node);
  if (!node || i === undefined || run.sampleUs <= 0 || run.samples.length === 0) return null;
  const samples = run.samples;

  const edges = Object.values(model.edges);
  const inbound = edges.filter((e) => e.to === o.node);
  const fedByQueues = inbound.length > 0 && inbound.every((e) => model.nodes[e.from]?.kind === "queue");
  const queueIds = fedByQueues ? [...new Set(inbound.map((e) => e.from))].sort() : [];
  const queues = queueIds.flatMap((q) => { const j = index.get(q); return j === undefined ? [] : [j]; });
  const backlog = (k: number): number => samples[k]![i]!.queued + queues.reduce((s, q) => s + samples[k]![q]!.queued, 0);

  // From the sample it gave way in, at least a second, and on while it stays full, turns calls away or keeps a backlog.
  const k0 = Math.max(0, Math.round(o.atUs / run.sampleUs) - 1);
  const most = Math.min(samples.length, k0 + Math.round(WINDOW_US / run.sampleUs));
  let k1 = Math.min(most, k0 + Math.round(MIN_WINDOW_US / run.sampleUs));
  while (k1 < most) {
    const s = samples[k1]![i]!;
    const full = Number.isFinite(s.servers) && s.servers > 0 && s.busy >= s.servers;
    if (!full && s.rejected === 0 && backlog(k1) === 0) break;
    k1++;
  }
  const ticks = k1 - k0;
  const secs = (ticks * run.sampleUs) / SEC;
  if (ticks <= 0) return null;
  const sum = (j: number, f: (s: NodeSample) => number): number => samples.slice(k0, k1).reduce((t, row) => t + (f(row[j]!) || 0), 0);

  // What it finished: what came in and was not turned away, less what is still waiting or in progress at the end.
  const before = k0 > 0 ? samples[k0 - 1]![i]! : { busy: 0, queued: 0 };
  const last = samples[k1 - 1]![i]!;
  const received = sum(i, (s) => s.received), rejected = sum(i, (s) => s.rejected);
  const served = (received - rejected - (last.queued - before.queued) - (last.busy - before.busy)) / secs;
  if (!(served > 0)) return null;
  // Behind queues, what reached them: new messages, and the ones handed out again after a consumer failed on them.
  const again = queues.reduce((t, q) => t + sum(q, (s) => s.redelivered ?? 0), 0) / secs;
  const inPerS = (queues.length ? queues.reduce((t, q) => t + sum(q, (s) => s.received), 0) : received) / secs + again;
  const rejectedPerS = (rejected + queues.reduce((t, q) => t + sum(q, (s) => s.rejected), 0)) / secs;

  const out: Diagnosis = {
    node: o.node,
    unit: node.kind === "queue" || queues.length > 0 ? "messages" : "calls",
    ...(queues.length ? { queue: queueIds.find((q) => index.has(q))! } : {}),
    inPerS: round(inPerS),
    servedPerS: round(served),
    rejectedPerS: round(rejectedPerS),
  };

  if (hasCapacity(node) && Number.isFinite(last.servers) && last.servers > 0) {
    // A database's samples count its replicas' slots with its own: each replica is as big as the main copy.
    const replicas = node.kind === "database" ? node.readReplicas : 0;
    out.instances = Math.max(1, Math.round(last.servers / (1 + replicas) / node.concurrency));
    out.concurrency = node.concurrency;
    // Little's law: calls in progress over calls finished per second is how long each one stayed.
    const holdUs = (sum(i, (s) => s.busy) / ticks / served) * SEC;
    out.holdMs = round(holdUs / 1000, 1);
    const own = fullMeanUs(node);
    if (holdUs > SLOWER * own) {
      out.ownMs = round(own / 1000, 1);
      if (holdUs > WAITED * own) {
        // Of the components it calls and waits for, the one whose calls stayed longest, the same way.
        let best: { id: string; us: number } | undefined;
        for (const e of edges) {
          const j = index.get(e.to);
          if (e.from !== o.node || !waits(model, e) || j === undefined) continue;
          const arrived = sum(j, (s) => s.received) / secs;
          if (arrived <= 0) continue;
          const us = (sum(j, (s) => s.busy + s.queued) / ticks / arrived) * SEC;
          if (!best || us > best.us || (us === best.us && e.to < best.id)) best = { id: e.to, us };
        }
        if (best && best.us >= 0.5 * (holdUs - own)) out.waitsOn = best.id;
      }
    }
  }

  // Retries, counted by the callers whose every connection that retries leads here.
  let total = 0;
  let top: { id: string; n: number } | undefined;
  for (const caller of [...new Set(inbound.map((e) => e.from))].sort()) {
    const j = index.get(caller);
    const retrying = edges.filter((e) => e.from === caller && retries(model, e));
    if (j === undefined || retrying.length === 0 || retrying.some((e) => e.to !== o.node)) continue;
    const n = sum(j, (s) => s.retries ?? 0);
    total += n;
    if (n > 0 && (!top || n > top.n)) top = { id: caller, n };
  }
  if (top && total / secs >= RETRY_SHARE * inPerS) { out.retriesPerS = round(total / secs); out.retriedBy = top.id; }
  if (again > 0 && again >= RETRY_SHARE * inPerS) out.redeliveredPerS = round(again);

  if (node.kind === "database" && node.readReplicas > 0) { out.replicas = node.readReplicas; out.readsPerS = round(inPerS * node.readRatio); }
  if (node.kind === "gateway" && node.rateLimitRps !== undefined && rejectedPerS > 0 && inPerS > node.rateLimitRps) out.limitPerS = node.rateLimitRps;
  return out;
}
