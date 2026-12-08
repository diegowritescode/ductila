/* Engine 0.10.0, frozen by tools/archive/freeze.mjs (ADR-008). Never edit: replays made with 0.10.0 run on this file. */
// packages/detmath/src/math.ts
var dv = new DataView(new ArrayBuffer(8));
var hiWord = () => dv.getUint32(4, true);
var loWord = () => dv.getUint32(0, true);
var setHi = (v) => dv.setUint32(4, v >>> 0, true);
var put = (x) => dv.setFloat64(0, x, true);
var get = () => dv.getFloat64(0, true);
var ln2HI = 0.6931471803691238;
var ln2LO = 19082149292705877e-26;
var invln2 = 1.4426950408889634;
var twom1000 = 9332636185032189e-317;
var o_threshold = 709.782712893384;
var u_threshold = -745.1332191019411;
var P1 = 0.16666666666666602;
var P2 = -0.0027777777777015593;
var P3 = 6613756321437934e-20;
var P4 = -16533902205465252e-22;
var P5 = 41381367970572385e-24;
function exp(x) {
  put(x);
  let hx = hiWord();
  const lx = loWord();
  const xsb = hx >>> 31;
  hx &= 2147483647;
  if (hx >= 1082535490) {
    if (hx >= 2146435072) {
      if ((hx & 1048575 | lx) !== 0) return x + x;
      return xsb === 0 ? x : 0;
    }
    if (x > o_threshold) return Infinity;
    if (x < u_threshold) return 0;
  }
  let hi = 0;
  let lo = 0;
  let k = 0;
  if (hx > 1071001154) {
    if (hx < 1072734898) {
      if (xsb === 0) {
        hi = x - ln2HI;
        lo = ln2LO;
        k = 1;
      } else {
        hi = x + ln2HI;
        lo = -ln2LO;
        k = -1;
      }
    } else {
      k = invln2 * x + (xsb === 0 ? 0.5 : -0.5) | 0;
      const t2 = k;
      hi = x - t2 * ln2HI;
      lo = t2 * ln2LO;
    }
    x = hi - lo;
  } else if (hx < 1043333120) {
    return 1 + x;
  }
  const t = x * x;
  const c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - (x * c / (c - 2) - x);
  const y = 1 - (lo - x * c / (2 - c) - hi);
  put(y);
  if (k >= -1021) {
    setHi(hiWord() + (k << 20));
    return get();
  }
  setHi(hiWord() + (k + 1e3 << 20));
  return get() * twom1000;
}
var two54 = 18014398509481984;
var Lg1 = 0.6666666666666735;
var Lg2 = 0.3999999999940942;
var Lg3 = 0.2857142874366239;
var Lg4 = 0.22222198432149784;
var Lg5 = 0.1818357216161805;
var Lg6 = 0.15313837699209373;
var Lg7 = 0.14798198605116586;
function log(x) {
  put(x);
  let hx = hiWord() | 0;
  const lx = loWord();
  let k = 0;
  if (hx < 1048576) {
    if ((hx & 2147483647 | lx) === 0) return -Infinity;
    if (hx < 0) return NaN;
    k -= 54;
    x *= two54;
    put(x);
    hx = hiWord() | 0;
  }
  if (hx >= 2146435072) return x + x;
  k += (hx >> 20) - 1023;
  hx &= 1048575;
  const i0 = hx + 614244 & 1048576;
  put(x);
  setHi(hx | i0 ^ 1072693248);
  x = get();
  k += i0 >> 20;
  const f = x - 1;
  if ((1048575 & 2 + hx) < 3) {
    if (f === 0) {
      if (k === 0) return 0;
      return k * ln2HI + k * ln2LO;
    }
    const R0 = f * f * (0.5 - 0.3333333333333333 * f);
    if (k === 0) return f - R0;
    return k * ln2HI - (R0 - k * ln2LO - f);
  }
  const s = f / (2 + f);
  const dk = k;
  const z = s * s;
  let i = hx - 398458;
  const w = z * z;
  const j = 440401 - hx;
  const t1 = w * (Lg2 + w * (Lg4 + w * Lg6));
  const t2 = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7)));
  i |= j;
  const R = t2 + t1;
  if (i > 0) {
    const hfsq = 0.5 * f * f;
    if (k === 0) return f - (hfsq - s * (hfsq + R));
    return dk * ln2HI - (hfsq - (s * (hfsq + R) + dk * ln2LO) - f);
  }
  if (k === 0) return f - s * (f - R);
  return dk * ln2HI - (s * (f - R) - dk * ln2LO - f);
}
function invNorm(p) {
  const a1 = -39.69683028665376, a2 = 220.9460984245205, a3 = -275.9285104469687;
  const a4 = 138.357751867269, a5 = -30.66479806614716, a6 = 2.506628277459239;
  const b1 = -54.47609879822406, b2 = 161.5858368580409, b3 = -155.6989798598866;
  const b4 = 66.80131188771972, b5 = -13.28068155288572;
  const c1 = -0.007784894002430293, c2 = -0.3223964580411365, c3 = -2.400758277161838;
  const c4 = -2.549732539343734, c5 = 4.374664141464968, c6 = 2.938163982698783;
  const d1 = 0.007784695709041462, d2 = 0.3224671290700398, d3 = 2.445134137142996;
  const d4 = 3.754408661907416;
  const plow = 0.02425;
  if (p < plow) {
    const q2 = Math.sqrt(-2 * log(p));
    return (((((c1 * q2 + c2) * q2 + c3) * q2 + c4) * q2 + c5) * q2 + c6) / ((((d1 * q2 + d2) * q2 + d3) * q2 + d4) * q2 + 1);
  }
  if (p > 1 - plow) {
    const q2 = Math.sqrt(-2 * log(1 - p));
    return -(((((c1 * q2 + c2) * q2 + c3) * q2 + c4) * q2 + c5) * q2 + c6) / ((((d1 * q2 + d2) * q2 + d3) * q2 + d4) * q2 + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q / (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
}

// packages/detmath/src/random.ts
var Stream = {
  Arrival: 1,
  Service: 2,
  Retry: 3,
  Fault: 4,
  Cache: 5,
  Routing: 6,
  Variation: 7,
  Read: 8,
  Poison: 9,
  Pause: 10
};
function fmix32(h) {
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}
function u32At(seed, stream, entity, counter, lane = 0) {
  let h = fmix32((seed | 0) ^ Math.imul(stream + 1, 2654435761));
  h = fmix32(h ^ Math.imul(entity + 1, 2246822519));
  h = fmix32(h ^ Math.imul(counter + 1, 3266489917));
  h = fmix32(h ^ Math.imul(lane + 1, 668265263));
  return h;
}
function uniform(seed, stream, entity, counter) {
  const a = u32At(seed, stream, entity, counter, 0) >>> 5;
  const b = u32At(seed, stream, entity, counter, 1) >>> 6;
  return (a * 67108864 + b + 0.5) / 9007199254740992;
}

// packages/detmath/src/distributions.ts
function exponential(u, mean) {
  return -log(u) * mean;
}
function lognormalParams(mean, cv) {
  const sigma2 = log(1 + cv * cv);
  return { mu: log(mean) - sigma2 / 2, sigma: Math.sqrt(sigma2) };
}
function lognormal(u, mu, sigma) {
  return exp(mu + sigma * invNorm(u));
}

// packages/detmath/src/fingerprint.ts
var Fingerprint = class {
  a = 2166136261;
  b = 16777619 ^ 1540483477;
  addU32(v) {
    v >>>= 0;
    for (let i = 0; i < 4; i++) {
      const byte = v >>> i * 8 & 255;
      this.a = Math.imul(this.a ^ byte, 16777619) >>> 0;
      this.b = Math.imul(this.b ^ byte, 1540483477) >>> 0;
      this.b ^= this.b >>> 15;
    }
  }
  /** Adds a non-negative integer below 2^53 exactly. */
  addInt(v) {
    this.addU32(v % 4294967296);
    this.addU32(Math.floor(v / 4294967296));
  }
  hex() {
    const h = (n) => (n >>> 0).toString(16).padStart(8, "0");
    return h(this.a) + h(this.b);
  }
};

// packages/engine/src/compile.ts
var DIST_CONST = 0;
var DIST_EXP = 1;
var DIST_LOGNORMAL = 2;
var ROUTE_ALL = 0;
var ROUTE_ONE = 1;
var ROUTE_QUEUE = 2;
var LB_ROUND_ROBIN = 0;
var LB_LEAST_CONNECTIONS = 1;
var LB_RANDOM = 2;
var CompileError = class extends Error {
  code;
  path;
  constructor(code, path) {
    super(`${code} at ${path}`);
    this.code = code;
    this.path = path;
  }
};
var NO_POLICY = { timeoutUs: 0, maxRetries: 0, backoffBaseUs: 0, jitter: false, budgetRatio: 0, breakerThreshold: 0, breakerOpenUs: 0, maxConcurrent: 0 };
function policyOf(p) {
  return {
    timeoutUs: p.timeoutUs,
    maxRetries: p.maxRetries,
    backoffBaseUs: p.backoffBaseUs,
    jitter: p.jitter,
    budgetRatio: p.budgetRatio,
    breakerThreshold: p.breaker ? p.breaker.failureThreshold : 0,
    breakerOpenUs: p.breaker ? p.breaker.openUs : 0,
    maxConcurrent: p.maxConcurrent ?? 0
  };
}
function compile(model) {
  const ids = Object.keys(model.nodes).sort();
  const indexOf = /* @__PURE__ */ new Map();
  ids.forEach((id, i) => indexOf.set(id, i));
  const groupIndexOf = /* @__PURE__ */ new Map();
  Object.keys(model.groups).sort().forEach((id, i) => groupIndexOf.set(id, i));
  const nodes = ids.map((id, index) => {
    const n = model.nodes[id];
    const c = {
      id,
      index,
      kind: n.kind,
      isSource: n.kind === "source",
      route: ROUTE_ALL,
      lbAlgorithm: LB_ROUND_ROBIN,
      servers: Infinity,
      queueLimit: 0,
      dist: DIST_CONST,
      meanUs: 0,
      mu: 0,
      sigma: 0,
      errorRate: 0,
      hitRatio: -1,
      warmupUs: 0,
      rateLimitRps: 0,
      contention: 0,
      coherency: 0,
      replicaServers: 0,
      replicas: 0,
      readRatio: 0,
      connectionLimit: 0,
      maxDeliveries: 1,
      poisonRatio: 0,
      pauseEveryUs: 0,
      pauseForUs: 0,
      perInstance: 1,
      group: -1,
      sideEffect: false,
      healthCheckUs: 0,
      autoscale: null,
      out: [],
      asyncOut: [],
      feeders: [],
      phases: []
    };
    if (n.group !== void 0) c.group = groupIndexOf.get(n.group) ?? -1;
    if ("sideEffect" in n) c.sideEffect = n.sideEffect;
    const setService = (service) => {
      c.dist = service.dist === "const" ? DIST_CONST : service.dist === "exp" ? DIST_EXP : DIST_LOGNORMAL;
      c.meanUs = service.meanUs;
      if (c.dist === DIST_LOGNORMAL) {
        const p = lognormalParams(service.meanUs, service.cv);
        c.mu = p.mu;
        c.sigma = p.sigma;
      }
    };
    const setCapacity = (x) => {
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
        if (n.pause) {
          c.pauseEveryUs = n.pause.everyUs;
          c.pauseForUs = n.pause.forUs;
        }
        if (n.autoscale) {
          c.autoscale = { concurrency: n.concurrency, minServers: n.autoscale.min * n.concurrency, maxServers: n.autoscale.max * n.concurrency, target: n.autoscale.targetUtilization, provisionUs: n.autoscale.provisionUs };
        }
        break;
      case "worker":
        if (n.pause) {
          c.pauseEveryUs = n.pause.everyUs;
          c.pauseForUs = n.pause.forUs;
        }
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
  const across = (a, b) => {
    if (a === void 0 || b === void 0 || a === b || !model.network) return 0;
    const ka = model.groups[a]?.kind, kb = model.groups[b]?.kind;
    if (ka === "region" || kb === "region") return model.network.acrossRegionsUs;
    if (ka === "zone" && kb === "zone") return model.network.acrossZonesUs;
    return 0;
  };
  const edgeIds = Object.keys(model.edges).sort();
  edgeIds.forEach((id, index) => {
    const e = model.edges[id];
    const from = nodes[indexOf.get(e.from)];
    const to = indexOf.get(e.to);
    const fromNode = model.nodes[e.from];
    const shared = { id, index, to, weight: e.weight, probability: e.probability, key: e.idempotencyKey };
    if (from.route === ROUTE_QUEUE) {
      from.out.push({ ...shared, policy: NO_POLICY, optional: false, latencyUs: 0 });
      nodes[to].feeders.push(from.index);
      return;
    }
    const latencyUs = e.latencyUs + across(fromNode.group, model.nodes[e.to].group);
    if (e.mode === "async") {
      from.asyncOut.push({ ...shared, policy: NO_POLICY, optional: false, latencyUs });
      return;
    }
    const policy = e.policy ?? (fromNode.kind === "source" ? fromNode.policy : void 0);
    if (!policy) throw new CompileError("missingPolicy", `edges.${id}`);
    const optional = e.optional && !from.isSource && from.route === ROUTE_ALL;
    from.out.push({ ...shared, policy: policyOf(policy), optional, latencyUs });
  });
  for (const n of nodes) {
    if (n.route === ROUTE_ONE && n.out.length === 0) throw new CompileError("balancerNeedsTarget", `nodes.${n.id}`);
    if (n.route === ROUTE_QUEUE && n.out.length === 0) throw new CompileError("queueNeedsConsumer", `nodes.${n.id}`);
  }
  return { nodes, sources: nodes.filter((n) => n.isSource).map((n) => n.index), edgeCount: edgeIds.length, indexOf, groupIndexOf };
}

// packages/engine/src/heap.ts
function before(x, y) {
  return x.t < y.t || x.t === y.t && x.seq < y.seq;
}
var EventHeap = class {
  items = [];
  get size() {
    return this.items.length;
  }
  push(ev) {
    const a = this.items;
    let i = a.length;
    a.push(ev);
    while (i > 0) {
      const p = i - 1 >> 1;
      const parent = a[p];
      if (before(parent, ev)) break;
      a[i] = parent;
      i = p;
    }
    a[i] = ev;
  }
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    const n = a.length;
    if (n > 0) {
      let i = 0;
      for (; ; ) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && before(a[c + 1], a[c])) c++;
        const child = a[c];
        if (before(last, child)) break;
        a[i] = child;
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
};

// packages/engine/src/engine.ts
var ENGINE_VERSION = "0.10.0";
var EV_ARRIVAL = 0;
var EV_SERVICE_DONE = 1;
var EV_TIMEOUT = 2;
var EV_RETRY = 3;
var EV_FAULT_ON = 4;
var EV_FAULT_OFF = 5;
var EV_AUTOSCALE = 6;
var EV_SCALE_UP = 7;
var EV_DELIVER = 8;
var EV_REPLY = 9;
var EV_HEALTH = 10;
var BUDGET_CAP = 20;
var MAX_ORDINAL = 65535;
var AUTOSCALE_PERIOD_US = 1e6;
function run(model, opts) {
  const seed = opts.seed | 0;
  const endUs = opts.endUs;
  const windowUs = opts.windowUs ?? 1e6;
  const sampleUs = opts.sampleUs ?? 0;
  const maxEvents = opts.maxEvents ?? 5e7;
  const nodes = model.nodes;
  const nNodes = nodes.length;
  const faults = [];
  for (const f of opts.faults ?? []) {
    const rest = { atUs: f.atUs, untilUs: f.untilUs, factor: f.factor ?? 1 };
    if (f.group !== void 0) {
      const group = model.groupIndexOf.get(f.group);
      if (group === void 0) throw new Error(`fault refers to unknown group "${f.group}"`);
      if (f.kind === "partition") faults.push({ node: -1, group, down: false, ...rest });
      else for (const n of nodes) if (n.group === group && !n.isSource) faults.push({ node: n.index, group: -1, down: f.kind === "down", ...rest });
      continue;
    }
    if (f.kind === "partition") throw new Error("a partition needs a group");
    const node = f.node === void 0 ? void 0 : model.indexOf.get(f.node);
    if (node === void 0) throw new Error(`fault refers to unknown node "${f.node}"`);
    faults.push({ node, group: -1, down: f.kind === "down", ...rest });
  }
  const isolated = new Int32Array(model.groupIndexOf.size);
  const cut = (from, to) => {
    const a = nodes[from].group;
    const b = nodes[to].group;
    return a !== b && (a >= 0 && isolated[a] > 0 || b >= 0 && isolated[b] > 0);
  };
  const nWindows = Math.max(1, Math.ceil(endUs / windowUs));
  const windows = [];
  for (let i = 0; i < nWindows; i++) windows.push({ arrivals: 0, ok: 0, failed: 0, degraded: 0 });
  const windowAt = (t) => windows[Math.min(nWindows - 1, Math.floor(t / windowUs))];
  const cap = new Float64Array(nNodes);
  for (let i = 0; i < nNodes; i++) {
    const as = nodes[i].autoscale;
    cap[i] = as ? Math.max(as.minServers, Math.min(nodes[i].servers, as.maxServers)) : nodes[i].servers;
  }
  const busy = new Float64Array(nNodes);
  const queues = nodes.map(() => []);
  const qHead = new Int32Array(nNodes);
  const rBusy = new Float64Array(nNodes);
  const rQueues = nodes.map(() => []);
  const rHead = new Int32Array(nNodes);
  const messages = nodes.map(() => []);
  const mHead = new Int32Array(nNodes);
  const mTries = nodes.map(() => []);
  const epoch = new Int32Array(nNodes);
  const down = new Uint8Array(nNodes);
  const slow = new Float64Array(nNodes).fill(1);
  const coldSince = new Float64Array(nNodes);
  const rrNext = new Int32Array(nNodes);
  const lbCounter = new Float64Array(nNodes);
  const rlTokens = new Float64Array(nNodes);
  const rlLast = new Float64Array(nNodes);
  const pendingServers = new Float64Array(nNodes);
  for (let i = 0; i < nNodes; i++) rlTokens[i] = Math.max(1, nodes[i].rateLimitRps);
  const totals = nodes.map((n) => ({ id: n.id, received: 0, rejected: 0, completed: 0, orphaned: 0, callTimeouts: 0, retries: 0, shortCircuited: 0, bulkheadRejected: 0, cacheHits: 0, redelivered: 0, deadLettered: 0, lost: 0, fallbacks: 0, duplicates: 0, deduplicated: 0 }));
  const effectsDone = nodes.map((n) => n.sideEffect ? /* @__PURE__ */ new Set() : null);
  const tickReceived = new Float64Array(nNodes);
  const tickRejected = new Float64Array(nNodes);
  const tickTimeouts = new Float64Array(nNodes);
  const tickRetries = new Float64Array(nNodes);
  const tickRedelivered = new Float64Array(nNodes);
  const tokens = new Float64Array(model.edgeCount).fill(BUDGET_CAP);
  const brFails = new Int32Array(model.edgeCount);
  const brOpenUntil = new Float64Array(model.edgeCount);
  const brTrial = new Uint8Array(model.edgeCount);
  const inFlight = new Int32Array(model.edgeCount);
  const lostPending = new Int32Array(model.edgeCount);
  const healthy = new Uint8Array(model.edgeCount).fill(1);
  const release = (a) => {
    if (!a.held) return;
    a.held = false;
    inFlight[a.edge.index] = inFlight[a.edge.index] - 1;
  };
  const heap = new EventHeap();
  let seq = 0;
  let now = 0;
  let events = 0;
  const push = (t, type, a, n = 0, e = 0) => {
    heap.push({ t, seq: seq++, type, a, n, e });
  };
  const fp = new Fingerprint();
  let latencies = new Float64Array(1 << 14);
  let nLat = 0;
  let sumLat = 0;
  let requests = 0;
  let ok = 0;
  let failed = 0;
  let degraded = 0;
  const queuedAt = (i) => nodes[i].route === ROUTE_QUEUE ? messages[i].length - mHead[i] : queues[i].length - qHead[i] + rQueues[i].length - rHead[i];
  const samples = [];
  let nextSample = sampleUs > 0 ? sampleUs : Infinity;
  const takeSample = () => {
    const row = [];
    for (let i = 0; i < nNodes; i++) row.push({ busy: busy[i] + rBusy[i], queued: queuedAt(i), servers: cap[i] + nodes[i].replicaServers, received: tickReceived[i], rejected: tickRejected[i], timeouts: tickTimeouts[i], retries: tickRetries[i], redelivered: tickRedelivered[i] });
    samples.push(row);
    tickReceived.fill(0);
    tickRejected.fill(0);
    tickTimeouts.fill(0);
    tickRetries.fill(0);
    tickRedelivered.fill(0);
  };
  const arrivalCounter = new Float64Array(nNodes);
  const phaseIdx = new Int32Array(nNodes);
  const scheduleArrival = (src, from) => {
    const phases = src.phases;
    let t = from;
    let pi = phaseIdx[src.index];
    for (; ; ) {
      if (t >= endUs) break;
      if (phases[0].fromUs > t) {
        t = phases[0].fromUs;
        continue;
      }
      while (pi + 1 < phases.length && phases[pi + 1].fromUs <= t) pi++;
      const rate = phases[pi].rps;
      const boundary = pi + 1 < phases.length ? Math.min(phases[pi + 1].fromUs, endUs) : endUs;
      if (rate <= 0) {
        t = boundary;
        continue;
      }
      const counter = arrivalCounter[src.index];
      arrivalCounter[src.index] = counter + 1;
      const gap = Math.max(1, Math.round(exponential(uniform(seed, Stream.Arrival, src.index, counter), 1e6 / rate)));
      if (t + gap >= boundary) {
        t = boundary;
        continue;
      }
      push(t + gap, EV_ARRIVAL, null, src.index);
      break;
    }
    phaseIdx[src.index] = pi;
  };
  const visitKey = (node, req) => node.index * 65536 + Math.min(req.ordinal[node.index], MAX_ORDINAL);
  const serviceUs = (node, a) => {
    if (node.meanUs === 0) return 0;
    let x;
    if (node.dist === DIST_CONST) x = node.meanUs;
    else {
      const u = uniform(seed, Stream.Service, visitKey(node, a.req), a.req.id);
      x = node.dist === DIST_EXP ? exponential(u, node.meanUs) : lognormal(u, node.mu, node.sigma);
    }
    const f = slow[node.index];
    if (f !== 1) x *= f;
    if (node.contention > 0 || node.coherency > 0) {
      const n = a.replica ? 1 + (rBusy[node.index] - 1) / node.replicas : busy[node.index];
      x *= 1 + node.contention * (n - 1) + node.coherency * n * (n - 1);
    }
    return Math.max(1, Math.round(x));
  };
  const finishRequest = (req, success) => {
    if (req.done) return;
    req.done = true;
    const w = windowAt(now);
    fp.addInt(req.id);
    fp.addInt(now);
    fp.addU32(success ? 1 : 0);
    if (success) {
      ok++;
      w.ok++;
      if (req.degraded) {
        degraded++;
        w.degraded = w.degraded + 1;
      }
      const lat = now - req.startUs;
      if (nLat === latencies.length) {
        const grown = new Float64Array(nLat * 2);
        grown.set(latencies);
        latencies = grown;
      }
      latencies[nLat++] = lat;
      sumLat += lat;
    } else {
      failed++;
      w.failed++;
    }
  };
  const newAttempt = (req, node, parent, edge, outIdx, attemptNo, detached) => ({
    req,
    node,
    parent,
    edge,
    outIdx,
    attemptNo,
    nextEdge: 0,
    epoch: epoch[node],
    finished: false,
    replied: detached,
    detached,
    trial: false,
    held: false,
    replica: false,
    queue: -1,
    lost: false,
    inTransit: false
  });
  const countReject = (i) => {
    totals[i].rejected++;
    tickRejected[i] = tickRejected[i] + 1;
  };
  const dispatchQueue = (qi) => {
    if (down[qi]) return;
    const q = nodes[qi];
    const msgs = messages[qi];
    while (mHead[qi] < msgs.length) {
      let target = null;
      for (const e of q.out) {
        if (!down[e.to] && busy[e.to] < cap[e.to] && !cut(qi, e.to)) {
          target = e;
          break;
        }
      }
      if (target === null) break;
      const req = msgs[mHead[qi]];
      const tries = mTries[qi][mHead[qi]];
      mHead[qi] = mHead[qi] + 1;
      totals[qi].completed++;
      const consumer = nodes[target.to];
      if (req.ordinal[consumer.index] < MAX_ORDINAL) req.ordinal[consumer.index] = req.ordinal[consumer.index] + 1;
      totals[consumer.index].received++;
      tickReceived[consumer.index] = tickReceived[consumer.index] + 1;
      const a = newAttempt(req, consumer.index, null, target, 0, tries, true);
      a.queue = qi;
      start(consumer, a);
    }
    if (mHead[qi] > 1024 && mHead[qi] * 2 > msgs.length) {
      messages[qi] = msgs.slice(mHead[qi]);
      mTries[qi] = mTries[qi].slice(mHead[qi]);
      mHead[qi] = 0;
    }
  };
  const redeliver = (a) => {
    const qi = a.queue;
    if (down[qi]) {
      totals[qi].lost++;
      return;
    }
    if (a.attemptNo + 1 >= nodes[qi].maxDeliveries) {
      if (nodes[qi].maxDeliveries > 1) totals[qi].deadLettered++;
      else totals[qi].lost++;
      return;
    }
    totals[qi].redelivered++;
    tickRedelivered[qi] = tickRedelivered[qi] + 1;
    messages[qi].push(a.req);
    mTries[qi].push(a.attemptNo + 1);
  };
  const drain = (node) => {
    const i = node.index;
    while (busy[i] < cap[i] && qHead[i] < queues[i].length) {
      const next = queues[i][qHead[i]];
      qHead[i] = qHead[i] + 1;
      start(node, next);
    }
    if (qHead[i] > 1024 && qHead[i] * 2 > queues[i].length) {
      queues[i] = queues[i].slice(qHead[i]);
      qHead[i] = 0;
    }
    if (node.replicaServers > 0) {
      while (rBusy[i] < node.replicaServers && rHead[i] < rQueues[i].length) {
        const next = rQueues[i][rHead[i]];
        rHead[i] = rHead[i] + 1;
        start(node, next);
      }
      if (rHead[i] > 1024 && rHead[i] * 2 > rQueues[i].length) {
        rQueues[i] = rQueues[i].slice(rHead[i]);
        rHead[i] = 0;
      }
    }
    for (const f of node.feeders) dispatchQueue(f);
  };
  const deliver = (node, a) => {
    const i = node.index;
    if (a.req.ordinal[i] < MAX_ORDINAL) a.req.ordinal[i] = a.req.ordinal[i] + 1;
    totals[i].received++;
    tickReceived[i] = tickReceived[i] + 1;
    if (down[i]) {
      countReject(i);
      a.finished = true;
      reply(a, false);
      return;
    }
    if (node.rateLimitRps > 0) {
      const burst = Math.max(1, node.rateLimitRps);
      rlTokens[i] = Math.min(burst, rlTokens[i] + (now - rlLast[i]) * node.rateLimitRps / 1e6);
      rlLast[i] = now;
      if (rlTokens[i] < 1) {
        countReject(i);
        a.finished = true;
        reply(a, false);
        return;
      }
      rlTokens[i] = rlTokens[i] - 1;
    }
    if (a.edge !== null && a.edge.key && effectsDone[i]?.has(a.req.id)) {
      totals[i].deduplicated++;
      a.finished = true;
      reply(a, true);
      return;
    }
    if (node.route === ROUTE_QUEUE) {
      a.finished = true;
      if (messages[i].length - mHead[i] >= node.queueLimit) {
        countReject(i);
        reply(a, false);
        return;
      }
      messages[i].push(a.req);
      mTries[i].push(0);
      reply(a, true);
      dispatchQueue(i);
      return;
    }
    if (node.connectionLimit > 0 && busy[i] + rBusy[i] + queuedAt(i) >= node.connectionLimit) {
      countReject(i);
      a.finished = true;
      reply(a, false);
      return;
    }
    if (node.replicaServers > 0 && uniform(seed, Stream.Read, node.index * 65536, a.req.id) < node.readRatio) {
      a.replica = true;
      if (rBusy[i] < node.replicaServers) start(node, a);
      else if (rQueues[i].length - rHead[i] < node.queueLimit * node.replicas) rQueues[i].push(a);
      else {
        countReject(i);
        a.finished = true;
        reply(a, false);
      }
      return;
    }
    if (busy[i] < cap[i]) start(node, a);
    else if (queues[i].length - qHead[i] < node.queueLimit) queues[i].push(a);
    else {
      countReject(i);
      a.finished = true;
      reply(a, false);
    }
  };
  const pausedUs = (node, a, workUs) => {
    const every = node.pauseEveryUs;
    const stop = node.pauseForUs;
    const instances = Math.max(1, Math.round(cap[node.index] / node.perInstance));
    const k = Math.min(instances - 1, Math.floor(uniform(seed, Stream.Pause, visitKey(node, a.req), a.req.id) * instances));
    const offset = Math.floor(uniform(seed, Stream.Pause, node.index * 65536 + Math.min(k, MAX_ORDINAL), -1) * every);
    let pos = (now - offset) % every;
    if (pos < 0) pos += every;
    let added = 0;
    if (pos < stop) {
      added = stop - pos;
      pos = stop;
    }
    const first = every - pos;
    if (workUs > first) added += Math.ceil((workUs - first) / (every - stop)) * stop;
    return added;
  };
  const start = (node, a) => {
    if (a.replica) rBusy[node.index] = rBusy[node.index] + 1;
    else busy[node.index] = busy[node.index] + 1;
    a.epoch = epoch[node.index];
    let work = serviceUs(node, a);
    if (node.pauseEveryUs > 0 && work > 0) work += pausedUs(node, a, work);
    push(now + work, EV_SERVICE_DONE, a);
  };
  const issue = (req, edge, outIdx, parent, attemptNo) => {
    const a = newAttempt(req, edge.to, parent, edge, outIdx, attemptNo, false);
    const pol = edge.policy;
    if (pol.maxConcurrent > 0 && inFlight[edge.index] >= pol.maxConcurrent) {
      totals[parent.node].bulkheadRejected++;
      a.finished = true;
      a.replied = true;
      callerSawFailure(a);
      return;
    }
    if (pol.breakerThreshold > 0 && brOpenUntil[edge.index] > 0) {
      if (now < brOpenUntil[edge.index] || brTrial[edge.index]) {
        totals[parent.node].shortCircuited++;
        a.finished = true;
        a.replied = true;
        callerSawFailure(a);
        return;
      }
      brTrial[edge.index] = 1;
      a.trial = true;
    }
    if (pol.maxConcurrent > 0) {
      a.held = true;
      inFlight[edge.index] = inFlight[edge.index] + 1;
    }
    push(now + pol.timeoutUs, EV_TIMEOUT, a);
    if (cut(parent.node, edge.to)) {
      a.finished = true;
      a.lost = true;
      lostPending[edge.index] = lostPending[edge.index] + 1;
      return;
    }
    if (edge.latencyUs > 0) push(now + edge.latencyUs, EV_DELIVER, a);
    else deliver(nodes[edge.to], a);
  };
  const pickTarget = (node) => {
    const out = node.out;
    const i = node.index;
    if (out.length === 1) return 0;
    const checked = node.healthCheckUs > 0 && out.some((e) => healthy[e.index]) && out.some((e) => !healthy[e.index]);
    const inRotation = (k) => !checked || healthy[out[k].index] === 1;
    if (node.lbAlgorithm === LB_ROUND_ROBIN) {
      for (; ; ) {
        const k = rrNext[i];
        rrNext[i] = (k + 1) % out.length;
        if (inRotation(k)) return k;
      }
    }
    if (node.lbAlgorithm === LB_LEAST_CONNECTIONS) {
      let best = 0;
      let bestLoad = Infinity;
      for (let k = 0; k < out.length; k++) {
        const t = out[k].to;
        const load = down[t] || !inRotation(k) ? Infinity : busy[t] + rBusy[t] + queuedAt(t) + lostPending[out[k].index];
        if (load < bestLoad) {
          bestLoad = load;
          best = k;
        }
      }
      return best;
    }
    let total = 0;
    for (let k = 0; k < out.length; k++) if (inRotation(k)) total += out[k].weight;
    const c = lbCounter[i];
    lbCounter[i] = c + 1;
    let x = uniform(seed, Stream.Routing, i, c) * total;
    let last = 0;
    for (let k = 0; k < out.length; k++) {
      if (!inRotation(k)) continue;
      last = k;
      x -= out[k].weight;
      if (x < 0) return k;
    }
    return last;
  };
  const proceed = (a) => {
    const node = nodes[a.node];
    if (a.epoch !== epoch[a.node]) {
      complete(a, false);
      return;
    }
    let k = a.nextEdge;
    if (node.route === ROUTE_ONE) {
      if (k > 0) {
        complete(a, true);
        return;
      }
      k = pickTarget(node);
    } else {
      while (k < node.out.length && node.out[k].probability < 1 && uniform(seed, Stream.Routing, node.out[k].index * 65536 + Math.min(a.req.ordinal[a.node], MAX_ORDINAL), a.req.id) >= node.out[k].probability) k++;
      a.nextEdge = k;
      if (k >= node.out.length) {
        complete(a, true);
        return;
      }
    }
    const edge = node.out[k];
    if (edge.policy.budgetRatio > 0) tokens[edge.index] = Math.min(BUDGET_CAP, tokens[edge.index] + edge.policy.budgetRatio);
    issue(a.req, edge, k, a, 0);
  };
  const complete = (a, success) => {
    const node = nodes[a.node];
    const i = node.index;
    a.finished = true;
    const stale = a.epoch !== epoch[i];
    if (stale) success = false;
    if (success) {
      for (const e of node.asyncOut) {
        if (e.probability < 1 && uniform(seed, Stream.Routing, e.index * 65536 + Math.min(a.req.ordinal[i], MAX_ORDINAL), a.req.id) >= e.probability) continue;
        if (cut(i, e.to)) continue;
        const sent = newAttempt(a.req, e.to, null, e, 0, 0, true);
        if (e.latencyUs > 0) push(now + e.latencyUs, EV_DELIVER, sent);
        else deliver(nodes[e.to], sent);
      }
    }
    if (node.isSource) {
      finishRequest(a.req, success);
      return;
    }
    totals[i].completed++;
    if (a.replied && !a.detached) totals[i].orphaned++;
    const done = effectsDone[i];
    if (done && success) {
      if (!done.has(a.req.id)) done.add(a.req.id);
      else if (a.edge === null || !a.edge.key) totals[i].duplicates++;
    }
    if (a.queue >= 0 && !success) redeliver(a);
    if (stale && a.queue >= 0) dispatchQueue(a.queue);
    if (!stale) {
      if (a.replica) rBusy[i] = rBusy[i] - 1;
      else busy[i] = busy[i] - 1;
      drain(node);
    }
    reply(a, success);
  };
  const reply = (a, success) => {
    if (a.replied) return;
    if (a.edge.latencyUs > 0 && !a.inTransit) {
      a.inTransit = true;
      push(now + a.edge.latencyUs, EV_REPLY, a, success ? 1 : 0);
      return;
    }
    a.replied = true;
    release(a);
    noteBreaker(a, success);
    const parent = a.parent;
    if (success) {
      parent.nextEdge++;
      proceed(parent);
    } else callerSawFailure(a);
  };
  const noteBreaker = (a, success) => {
    const edge = a.edge;
    const pol = edge.policy;
    if (pol.breakerThreshold === 0) return;
    const e = edge.index;
    if (a.trial) brTrial[e] = 0;
    if (success) {
      brFails[e] = 0;
      brOpenUntil[e] = 0;
    } else {
      brFails[e] = brFails[e] + 1;
      if (a.trial || brFails[e] >= pol.breakerThreshold) brOpenUntil[e] = now + pol.breakerOpenUs;
    }
  };
  const callerSawFailure = (a) => {
    const edge = a.edge;
    const pol = edge.policy;
    const parent = a.parent;
    if (a.attemptNo < pol.maxRetries && parent.epoch === epoch[parent.node]) {
      let allowed = true;
      if (pol.budgetRatio > 0) {
        if (tokens[edge.index] >= 1) tokens[edge.index] = tokens[edge.index] - 1;
        else allowed = false;
      }
      if (allowed) {
        let backoff = pol.backoffBaseUs;
        for (let i = 0; i < a.attemptNo; i++) backoff *= 2;
        if (pol.jitter && backoff > 0) {
          backoff = Math.round(backoff * uniform(seed, Stream.Retry, edge.index * 65536 + a.attemptNo, a.req.id));
        }
        totals[parent.node].retries++;
        tickRetries[parent.node] = tickRetries[parent.node] + 1;
        push(now + backoff, EV_RETRY, parent, a.attemptNo + 1, a.outIdx);
        return;
      }
    }
    if (edge.optional && parent.epoch === epoch[parent.node]) {
      totals[parent.node].fallbacks++;
      parent.req.degraded = true;
      parent.nextEdge++;
      proceed(parent);
      return;
    }
    complete(parent, false);
  };
  const setDown = (i) => {
    const node = nodes[i];
    down[i] = 1;
    epoch[i] = epoch[i] + 1;
    busy[i] = 0;
    pendingServers[i] = 0;
    const q = queues[i];
    const waiting = q.slice(qHead[i]).concat(rQueues[i].slice(rHead[i]));
    queues[i] = [];
    qHead[i] = 0;
    rBusy[i] = 0;
    rQueues[i] = [];
    rHead[i] = 0;
    if (node.route === ROUTE_QUEUE) {
      totals[i].rejected += messages[i].length - mHead[i];
      messages[i] = [];
      mTries[i] = [];
      mHead[i] = 0;
    }
    for (const a of waiting) {
      a.finished = true;
      countReject(i);
      reply(a, false);
    }
  };
  const setUp = (i) => {
    const node = nodes[i];
    down[i] = 0;
    coldSince[i] = now;
    if (node.autoscale) cap[i] = Math.max(node.autoscale.minServers, Math.min(cap[i], node.autoscale.maxServers));
    if (node.route === ROUTE_QUEUE) dispatchQueue(i);
    else drain(node);
  };
  const cacheHit = (node, a) => {
    let ratio = node.hitRatio;
    if (node.warmupUs > 0) {
      const warm = (now - coldSince[node.index]) / node.warmupUs;
      if (warm < 1) ratio *= warm;
    }
    return uniform(seed, Stream.Cache, node.index * 65536, a.req.id) < ratio;
  };
  for (const s of model.sources) scheduleArrival(nodes[s], 0);
  faults.forEach((f, k) => {
    if (f.atUs <= endUs) push(f.atUs, EV_FAULT_ON, null, k);
    if (f.untilUs <= endUs) push(f.untilUs, EV_FAULT_OFF, null, k);
  });
  for (const n of nodes) if (n.autoscale) push(AUTOSCALE_PERIOD_US, EV_AUTOSCALE, null, n.index);
  for (const n of nodes) if (n.healthCheckUs > 0 && n.healthCheckUs <= endUs) push(n.healthCheckUs, EV_HEALTH, null, n.index);
  let truncated = false;
  let lastT = 0;
  while (heap.size > 0) {
    const ev = heap.pop();
    if (ev.t > endUs) break;
    if (events >= maxEvents) {
      truncated = true;
      break;
    }
    while (nextSample <= ev.t) {
      takeSample();
      nextSample += sampleUs;
    }
    now = ev.t;
    lastT = now;
    events++;
    switch (ev.type) {
      case EV_ARRIVAL: {
        const src = nodes[ev.n];
        const req = { id: requests, startUs: now, ordinal: new Uint16Array(nNodes), done: false, degraded: false };
        requests++;
        windowAt(now).arrivals++;
        totals[src.index].received++;
        tickReceived[src.index] = tickReceived[src.index] + 1;
        proceed(newAttempt(req, src.index, null, null, 0, 0, false));
        scheduleArrival(src, now);
        break;
      }
      case EV_SERVICE_DONE: {
        const a = ev.a;
        const node = nodes[a.node];
        if (a.epoch !== epoch[a.node]) {
          complete(a, false);
          break;
        }
        if (node.errorRate > 0 && uniform(seed, Stream.Fault, visitKey(node, a.req), a.req.id) < node.errorRate) {
          complete(a, false);
          break;
        }
        if (a.queue >= 0 && nodes[a.queue].poisonRatio > 0 && uniform(seed, Stream.Poison, a.queue * 65536, a.req.id) < nodes[a.queue].poisonRatio) {
          complete(a, false);
          break;
        }
        if (node.hitRatio >= 0 && cacheHit(node, a)) {
          totals[node.index].cacheHits++;
          complete(a, true);
          break;
        }
        proceed(a);
        break;
      }
      case EV_TIMEOUT: {
        const a = ev.a;
        if (a.replied) break;
        if (a.lost) lostPending[a.edge.index] = lostPending[a.edge.index] - 1;
        a.replied = true;
        release(a);
        totals[a.parent.node].callTimeouts++;
        tickTimeouts[a.parent.node] = tickTimeouts[a.parent.node] + 1;
        noteBreaker(a, false);
        callerSawFailure(a);
        break;
      }
      case EV_RETRY: {
        const parent = ev.a;
        if (parent.finished) break;
        if (parent.epoch !== epoch[parent.node]) {
          complete(parent, false);
          break;
        }
        issue(parent.req, nodes[parent.node].out[ev.e], ev.e, parent, ev.n);
        break;
      }
      case EV_FAULT_ON: {
        const f = faults[ev.n];
        if (f.group >= 0) isolated[f.group] = isolated[f.group] + 1;
        else if (f.down) setDown(f.node);
        else slow[f.node] = f.factor;
        break;
      }
      case EV_FAULT_OFF: {
        const f = faults[ev.n];
        if (f.group >= 0) {
          isolated[f.group] = isolated[f.group] - 1;
          if (isolated[f.group] === 0) {
            for (const n of nodes) if (n.route === ROUTE_QUEUE) dispatchQueue(n.index);
          }
        } else if (f.down) setUp(f.node);
        else slow[f.node] = 1;
        break;
      }
      case EV_AUTOSCALE: {
        const i = ev.n;
        const node = nodes[i];
        const as = node.autoscale;
        if (!down[i]) {
          const load = (busy[i] + queuedAt(i)) / cap[i];
          const planned = cap[i] + pendingServers[i];
          if (load > as.target) {
            const desired = Math.min(as.maxServers, Math.ceil(cap[i] * load / as.target / as.concurrency) * as.concurrency);
            const add = desired - planned;
            if (add > 0) {
              pendingServers[i] = pendingServers[i] + add;
              push(now + as.provisionUs, EV_SCALE_UP, null, i, add);
            }
          } else if (load < as.target / 2 && pendingServers[i] === 0 && cap[i] - as.concurrency >= as.minServers) {
            cap[i] = cap[i] - as.concurrency;
          }
        }
        if (now + AUTOSCALE_PERIOD_US <= endUs) push(now + AUTOSCALE_PERIOD_US, EV_AUTOSCALE, null, i);
        break;
      }
      case EV_DELIVER: {
        const a = ev.a;
        deliver(nodes[a.node], a);
        break;
      }
      case EV_REPLY: {
        reply(ev.a, ev.n === 1);
        break;
      }
      case EV_HEALTH: {
        const lb = nodes[ev.n];
        for (const e of lb.out) healthy[e.index] = down[e.to] || cut(lb.index, e.to) ? 0 : 1;
        if (now + lb.healthCheckUs <= endUs) push(now + lb.healthCheckUs, EV_HEALTH, null, ev.n);
        break;
      }
      case EV_SCALE_UP: {
        const i = ev.n;
        if (down[i] || pendingServers[i] < ev.e) break;
        pendingServers[i] = pendingServers[i] - ev.e;
        cap[i] = cap[i] + ev.e;
        drain(nodes[i]);
        break;
      }
    }
  }
  if (!truncated) {
    while (nextSample <= endUs) {
      takeSample();
      nextSample += sampleUs;
    }
  }
  const sorted = latencies.slice(0, nLat).sort();
  const pct = (p) => nLat === 0 ? 0 : sorted[Math.min(nLat - 1, Math.floor(p * nLat))];
  fp.addInt(events);
  fp.addInt(ok);
  fp.addInt(failed);
  return {
    engineVersion: ENGINE_VERSION,
    fingerprint: fp.hex(),
    events,
    truncated,
    endUs: truncated ? lastT : endUs,
    requests,
    ok,
    failed,
    degraded,
    latency: { meanUs: nLat ? sumLat / nLat : 0, p50Us: pct(0.5), p95Us: pct(0.95), p99Us: pct(0.99) },
    windowUs,
    windows,
    nodes: totals,
    sampleUs,
    samples
  };
}

// packages/engine/src/index.ts
function simulate(model, opts) {
  return run(compile(model), opts);
}
export {
  ENGINE_VERSION,
  simulate
};
