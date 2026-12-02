/** Minimal model for the E-4 prototypes: a client and a chain of services. */

export interface CallPolicy {
  /** How long the caller waits for a reply before giving up. */
  timeoutUs: number;
  maxRetries: number;
  /** First backoff; doubles on each retry. 0 = retry immediately. */
  backoffBaseUs: number;
  /** Full jitter: wait a uniform fraction of the backoff. */
  jitter: boolean;
  /** Retry budget as a fraction of first attempts. 0 = no budget (unlimited). */
  budgetRatio: number;
}

export interface NodeSpec {
  id: string;
  servers: number;
  queueLimit: number;
  serviceMeanUs: number;
  dist: "exp" | "lognormal" | "const";
  /** Coefficient of variation, used by lognormal. */
  serviceCv: number;
  /** Index of the node this one calls synchronously, or -1. */
  downstream: number;
  /** Policy for calls to the downstream node. */
  call: CallPolicy | null;
}

export interface Phase { fromUs: number; rps: number }

export interface Model {
  nodes: NodeSpec[];
  entry: number;
  client: CallPolicy;
  phases: Phase[];
  endUs: number;
}

export interface WindowStats { arrivals: number; ok: number; failed: number }

export interface RunResult {
  hash: string;
  events: number;
  requests: number;
  ok: number;
  failed: number;
  meanLatencyUs: number;
  p50Us: number;
  p99Us: number;
  /** Mean time waiting in the entry node's queue (first attempts). */
  meanWaitUs: number;
  windows: WindowStats[];
  windowUs: number;
}

export const SEC = 1_000_000;
export const MS = 1_000;

export const NO_RETRY: CallPolicy = { timeoutUs: 1 * SEC, maxRetries: 0, backoffBaseUs: 0, jitter: false, budgetRatio: 0 };
