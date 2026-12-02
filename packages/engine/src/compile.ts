/*
 * Turns a validated model into the flat structures the event loop uses.
 *
 * Node and edge order comes from sorted ids, never from JSON key order, so two
 * documents that describe the same model always produce the same run.
 */
import { lognormalParams } from "@strukt/detmath";
import type { CallPolicy, Model, Node } from "@strukt/model";

export const DIST_CONST = 0;
export const DIST_EXP = 1;
export const DIST_LOGNORMAL = 2;

export interface CompiledPolicy {
  timeoutUs: number;
  maxRetries: number;
  backoffBaseUs: number;
  jitter: boolean;
  budgetRatio: number;
}

export interface CompiledEdge {
  id: string;
  /** Position in the global, id-sorted edge list. Keys retry draws and budgets. */
  index: number;
  to: number;
  policy: CompiledPolicy;
}

export interface CompiledNode {
  id: string;
  index: number;
  kind: Node["kind"];
  isSource: boolean;
  /** Concurrent requests the node serves. Infinity for nodes without a capacity limit. */
  servers: number;
  queueLimit: number;
  dist: number;
  meanUs: number;
  mu: number;
  sigma: number;
  /** Probability that a request fails after being served (external dependencies). */
  errorRate: number;
  /** Synchronous calls this node makes, in edge-id order, one after another. */
  out: CompiledEdge[];
  phases: { fromUs: number; rps: number }[];
}

export interface Compiled {
  nodes: CompiledNode[];
  sources: number[];
  edgeCount: number;
}

export type CompileErrorCode = "unsupportedKind" | "unsupportedAsync" | "missingPolicy";

export class CompileError extends Error {
  readonly code: CompileErrorCode;
  readonly path: string;
  constructor(code: CompileErrorCode, path: string) {
    super(`${code} at ${path}`);
    this.code = code;
    this.path = path;
  }
}

function policyOf(p: CallPolicy): CompiledPolicy {
  return { timeoutUs: p.timeoutUs, maxRetries: p.maxRetries, backoffBaseUs: p.backoffBaseUs, jitter: p.jitter, budgetRatio: p.budgetRatio };
}

export function compile(model: Model): Compiled {
  const ids = Object.keys(model.nodes).sort();
  const indexOf = new Map<string, number>();
  ids.forEach((id, i) => indexOf.set(id, i));

  const nodes: CompiledNode[] = ids.map((id, index) => {
    const n = model.nodes[id]!;
    const base: CompiledNode = { id, index, kind: n.kind, isSource: n.kind === "source", servers: Infinity, queueLimit: 0, dist: DIST_CONST, meanUs: 0, mu: 0, sigma: 0, errorRate: 0, out: [], phases: [] };
    switch (n.kind) {
      case "source":
        base.phases = [...n.phases].sort((x, y) => x.fromUs - y.fromUs);
        return base;
      case "external":
        base.errorRate = n.errorRate;
        break;
      case "gateway":
      case "service":
      case "worker":
      case "database":
        base.servers = n.instances * n.concurrency;
        base.queueLimit = n.queueLimit;
        break;
      default:
        // cdn, loadBalancer, cache and queue arrive with their behaviours in a later engine version.
        throw new CompileError("unsupportedKind", `nodes.${id}`);
    }
    const service = n.service;
    base.dist = service.dist === "const" ? DIST_CONST : service.dist === "exp" ? DIST_EXP : DIST_LOGNORMAL;
    base.meanUs = service.meanUs;
    if (base.dist === DIST_LOGNORMAL) {
      const p = lognormalParams(service.meanUs, service.cv);
      base.mu = p.mu;
      base.sigma = p.sigma;
    }
    return base;
  });

  const edgeIds = Object.keys(model.edges).sort();
  edgeIds.forEach((id, index) => {
    const e = model.edges[id]!;
    if (e.mode !== "sync") throw new CompileError("unsupportedAsync", `edges.${id}`);
    const from = nodes[indexOf.get(e.from)!]!;
    const fromNode = model.nodes[e.from]!;
    const policy = e.policy ?? (fromNode.kind === "source" ? fromNode.policy : undefined);
    if (!policy) throw new CompileError("missingPolicy", `edges.${id}`);
    from.out.push({ id, index, to: indexOf.get(e.to)!, policy: policyOf(policy) });
  });

  return { nodes, sources: nodes.filter((n) => n.isSource).map((n) => n.index), edgeCount: edgeIds.length };
}
