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

/** After its own work, the node calls every sync edge in order. */
export const ROUTE_ALL = 0;
/** The node forwards each call to exactly one sync edge (load balancer). */
export const ROUTE_ONE = 1;
/** The node buffers messages and hands them to whichever consumer has a free slot (queue). */
export const ROUTE_QUEUE = 2;

export const LB_ROUND_ROBIN = 0;
export const LB_LEAST_CONNECTIONS = 1;
export const LB_RANDOM = 2;

export interface CompiledPolicy {
  timeoutUs: number;
  maxRetries: number;
  backoffBaseUs: number;
  jitter: boolean;
  budgetRatio: number;
  /** 0 means no circuit breaker. */
  breakerThreshold: number;
  breakerOpenUs: number;
  /** 0 means no bulkhead. */
  maxConcurrent: number;
}

export interface CompiledEdge {
  id: string;
  /** Position in the global, id-sorted edge list. Keys retry draws, budgets and breakers. */
  index: number;
  to: number;
  weight: number;
  /** Share of requests that make this call. */
  probability: number;
  policy: CompiledPolicy;
  /** The caller goes on without this call when it fails. Only for sync calls of a component after its own work. */
  optional: boolean;
  /** The call carries an idempotency key. */
  key: boolean;
  /** Network time each way: the edge's own plus the time between the groups of its ends. 0 for a queue's deliveries. */
  latencyUs: number;
}

export interface CompiledAutoscale {
  concurrency: number;
  minServers: number;
  maxServers: number;
  target: number;
  provisionUs: number;
}

export interface CompiledNode {
  id: string;
  index: number;
  kind: Node["kind"];
  isSource: boolean;
  route: number;
  lbAlgorithm: number;
  /** Concurrent requests the node serves at the start. Infinity for nodes without a capacity limit. */
  servers: number;
  queueLimit: number;
  dist: number;
  meanUs: number;
  mu: number;
  sigma: number;
  /** Probability that a request fails after being served (external dependencies). */
  errorRate: number;
  /** -1 when the node is not a cache. Otherwise the share of calls answered without going downstream. */
  hitRatio: number;
  /** Time a cache needs to reach its hit ratio after starting empty. */
  warmupUs: number;
  /** 0 means no rate limit. */
  rateLimitRps: number;
  /** How much each request in progress slows the others (databases). 0 means none. */
  contention: number;
  /** How much each pair of requests in progress slows a request down (databases). 0 means none. */
  coherency: number;
  /** Servers of the replica pool of a database: reads go there, writes stay on the primary. 0 means no replicas. */
  replicaServers: number;
  /** Copies in the replica pool. */
  replicas: number;
  readRatio: number;
  /** The most requests a database holds at once, served or waiting. 0 means no limit. */
  connectionLimit: number;
  /** Queues: deliveries a message gets before it is given up. 1 means a failed message is lost. */
  maxDeliveries: number;
  /** Queues: share of messages that fail on every delivery. */
  poisonRatio: number;
  /** Time between the pauses of an instance. 0 means no pauses. */
  pauseEveryUs: number;
  pauseForUs: number;
  /** Requests one instance serves at a time: tells how many instances the servers make. */
  perInstance: number;
  /** Position of the node's group in the id-sorted group list, or -1. */
  group: number;
  /** Each request it completes changes something that must happen once. */
  sideEffect: boolean;
  /** Balancers: time between health checks of the targets. 0 means none. */
  healthCheckUs: number;
  autoscale: CompiledAutoscale | null;
  /** Sync calls. For a queue: its consumers. */
  out: CompiledEdge[];
  /** Fire-and-forget calls made when the node finishes successfully. */
  asyncOut: CompiledEdge[];
  /** Queues that deliver to this node. */
  feeders: number[];
  phases: { fromUs: number; rps: number }[];
}

export interface Compiled {
  nodes: CompiledNode[];
  sources: number[];
  edgeCount: number;
  indexOf: Map<string, number>;
  /** Position of each group, by id. */
  groupIndexOf: Map<string, number>;
}

export type CompileErrorCode = "missingPolicy" | "balancerNeedsTarget" | "queueNeedsConsumer" | "asyncFromQueue";

export class CompileError extends Error {
  readonly code: CompileErrorCode;
  readonly path: string;
  constructor(code: CompileErrorCode, path: string) {
    super(`${code} at ${path}`);
    this.code = code;
    this.path = path;
  }
}

const NO_POLICY: CompiledPolicy = { timeoutUs: 0, maxRetries: 0, backoffBaseUs: 0, jitter: false, budgetRatio: 0, breakerThreshold: 0, breakerOpenUs: 0, maxConcurrent: 0 };

function policyOf(p: CallPolicy): CompiledPolicy {
  return {
    timeoutUs: p.timeoutUs, maxRetries: p.maxRetries, backoffBaseUs: p.backoffBaseUs, jitter: p.jitter, budgetRatio: p.budgetRatio,
    breakerThreshold: p.breaker ? p.breaker.failureThreshold : 0, breakerOpenUs: p.breaker ? p.breaker.openUs : 0, maxConcurrent: p.maxConcurrent ?? 0,
  };
}

export function compile(model: Model): Compiled {
  const ids = Object.keys(model.nodes).sort();
  const indexOf = new Map<string, number>();
  ids.forEach((id, i) => indexOf.set(id, i));

  const groupIndexOf = new Map<string, number>();
  Object.keys(model.groups).sort().forEach((id, i) => groupIndexOf.set(id, i));

  const nodes: CompiledNode[] = ids.map((id, index) => {
    const n = model.nodes[id]!;
    const c: CompiledNode = {
      id, index, kind: n.kind, isSource: n.kind === "source", route: ROUTE_ALL, lbAlgorithm: LB_ROUND_ROBIN,
      servers: Infinity, queueLimit: 0, dist: DIST_CONST, meanUs: 0, mu: 0, sigma: 0, errorRate: 0,
      hitRatio: -1, warmupUs: 0, rateLimitRps: 0, contention: 0, coherency: 0, replicaServers: 0, replicas: 0, readRatio: 0, connectionLimit: 0, maxDeliveries: 1, poisonRatio: 0, pauseEveryUs: 0, pauseForUs: 0, perInstance: 1, group: -1, sideEffect: false, healthCheckUs: 0, autoscale: null, out: [], asyncOut: [], feeders: [], phases: [],
    };
    if (n.group !== undefined) c.group = groupIndexOf.get(n.group) ?? -1;
    if ("sideEffect" in n) c.sideEffect = n.sideEffect;
    const setService = (service: { dist: "const" | "exp" | "lognormal"; meanUs: number; cv: number }): void => {
      c.dist = service.dist === "const" ? DIST_CONST : service.dist === "exp" ? DIST_EXP : DIST_LOGNORMAL;
      c.meanUs = service.meanUs;
      if (c.dist === DIST_LOGNORMAL) {
        const p = lognormalParams(service.meanUs, service.cv);
        c.mu = p.mu;
        c.sigma = p.sigma;
      }
    };
    const setCapacity = (x: { instances: number; concurrency: number; queueLimit: number }): void => {
      c.servers = x.instances * x.concurrency;
      c.perInstance = x.concurrency;
      c.queueLimit = x.queueLimit;
    };
    switch (n.kind) {
      case "source":
        c.phases = [...n.phases].sort((x, y) => x.fromUs - y.fromUs);
        break;
      case "external":
        setService(n.service);
        c.errorRate = n.errorRate;
        break;
      case "cdn":
        setService(n.service);
        c.hitRatio = n.hitRatio;
        break;
      case "cache":
        setService(n.service);
        setCapacity(n);
        c.hitRatio = n.steadyHitRatio;
        c.warmupUs = n.warmupUs;
        break;
      case "loadBalancer":
        c.route = ROUTE_ONE;
        c.lbAlgorithm = n.algorithm === "roundRobin" ? LB_ROUND_ROBIN : n.algorithm === "leastConnections" ? LB_LEAST_CONNECTIONS : LB_RANDOM;
        c.healthCheckUs = n.healthCheckUs ?? 0;
        break;
      case "queue":
        c.route = ROUTE_QUEUE;
        c.queueLimit = n.capacityMessages;
        c.maxDeliveries = n.maxDeliveries;
        c.poisonRatio = n.poisonRatio;
        break;
      case "gateway":
        setService(n.service);
        setCapacity(n);
        c.rateLimitRps = n.rateLimitRps ?? 0;
        break;
      case "service":
        setService(n.service);
        setCapacity(n);
        if (n.pause) { c.pauseEveryUs = n.pause.everyUs; c.pauseForUs = n.pause.forUs; }
        if (n.autoscale) {
          c.autoscale = { concurrency: n.concurrency, minServers: n.autoscale.min * n.concurrency, maxServers: n.autoscale.max * n.concurrency, target: n.autoscale.targetUtilization, provisionUs: n.autoscale.provisionUs };
        }
        break;
      case "worker":
        if (n.pause) { c.pauseEveryUs = n.pause.everyUs; c.pauseForUs = n.pause.forUs; }
        setService(n.service);
        setCapacity(n);
        break;
      case "database":
        setService(n.service);
        setCapacity(n);
        c.contention = n.contention;
        c.coherency = n.coherency;
        c.replicas = n.readReplicas;
        c.replicaServers = n.readReplicas * c.servers;
        c.readRatio = n.readRatio;
        c.connectionLimit = n.connectionLimit ?? 0;
        break;
    }
    return c;
  });

  // Network time between groups: between regions when either end is in one, between zones otherwise. A domain is
  // not a place, and a component without a group adds none.
  const across = (a: string | undefined, b: string | undefined): number => {
    if (a === undefined || b === undefined || a === b || !model.network) return 0;
    const ka = model.groups[a]?.kind, kb = model.groups[b]?.kind;
    if (ka === "region" || kb === "region") return model.network.acrossRegionsUs;
    if (ka === "zone" && kb === "zone") return model.network.acrossZonesUs;
    return 0;
  };
  const edgeIds = Object.keys(model.edges).sort();
  edgeIds.forEach((id, index) => {
    const e = model.edges[id]!;
    const from = nodes[indexOf.get(e.from)!]!;
    const to = indexOf.get(e.to)!;
    const fromNode = model.nodes[e.from]!;
    const shared = { id, index, to, weight: e.weight, probability: e.probability, key: e.idempotencyKey };
    if (from.route === ROUTE_QUEUE) {
      // Every edge out of a queue is a delivery to a consumer, whatever its mode.
      from.out.push({ ...shared, policy: NO_POLICY, optional: false, latencyUs: 0 });
      nodes[to]!.feeders.push(from.index);
      return;
    }
    const latencyUs = e.latencyUs + across(fromNode.group, model.nodes[e.to]!.group);
    if (e.mode === "async") {
      from.asyncOut.push({ ...shared, policy: NO_POLICY, optional: false, latencyUs });
      return;
    }
    const policy = e.policy ?? (fromNode.kind === "source" ? fromNode.policy : undefined);
    if (!policy) throw new CompileError("missingPolicy", `edges.${id}`);
    // A client has no answer of its own, and a balancer only forwards: neither can go on without the call.
    const optional = e.optional && !from.isSource && from.route === ROUTE_ALL;
    from.out.push({ ...shared, policy: policyOf(policy), optional, latencyUs });
  });

  for (const n of nodes) {
    if (n.route === ROUTE_ONE && n.out.length === 0) throw new CompileError("balancerNeedsTarget", `nodes.${n.id}`);
    if (n.route === ROUTE_QUEUE && n.out.length === 0) throw new CompileError("queueNeedsConsumer", `nodes.${n.id}`);
  }

  return { nodes, sources: nodes.filter((n) => n.isSource).map((n) => n.index), edgeCount: edgeIds.length, indexOf, groupIndexOf };
}
