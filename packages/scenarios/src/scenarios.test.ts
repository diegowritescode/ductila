import { describe, expect, it } from "vitest";
import { diffModels, loadModel } from "@strukt/model";
import { breakPoint, diagnose, findings, findingsAt, successRatio } from "@strukt/report";
import { COST_NEAR, LIBRARY, SANDBOX_MAX_RPS, TOPICS, applyPatches, checkSubmission, engineFaults, gradeDesign, loadScenario, localizedModel, localizedSolution, solutionDocument, verifyScenario, withFaults, type Patch } from "./index.ts";

const loaded = LIBRARY.map((doc) => {
  const r = loadScenario(doc);
  if (!r.ok) throw new Error(r.detail);
  return r;
});

const get = (id: string) => loaded.find((l) => l.scenario.id === id)!;

describe("library", () => {
  it("has unique ids and consecutive order", () => {
    expect(new Set(loaded.map((l) => l.scenario.id)).size).toBe(loaded.length);
    for (const kind of ["level", "incident", "challenge", "proposal", "sandbox"] as const) {
      const of = loaded.filter((l) => l.scenario.kind === kind);
      expect(of.map((l) => l.scenario.order), kind).toEqual(of.map((_, i) => i + 1));
    }
  });

  it("has the seventeen levels, five incidents, three challenges and two AI proposals, and five sandbox templates", () => {
    const count = (kind: string) => loaded.filter((l) => l.scenario.kind === kind).length;
    expect([count("level"), count("incident"), count("challenge"), count("proposal"), count("sandbox")]).toEqual([17, 5, 3, 2, 5]);
  });

  it("asks every challenge and proposal to hold under variations: an answer is argued, not lucky", () => {
    for (const l of loaded.filter((x) => x.scenario.kind === "challenge" || x.scenario.kind === "proposal")) expect(l.scenario.robustness?.minPasses, l.scenario.id).toBeGreaterThanOrEqual(8);
  });

  it("cites a public source for every incident, and for nothing else", () => {
    for (const l of loaded) {
      if (l.scenario.kind === "incident") expect(l.scenario.source?.url, l.scenario.id).toMatch(/^https:\/\//);
      else expect(l.scenario.source, l.scenario.id).toBeUndefined();
    }
  });

  it("has complete text in English and Spanish", () => {
    for (const { scenario } of loaded) {
      for (const locale of ["en", "es"] as const) {
        const t = scenario.text[locale];
        expect(t.title.length).toBeGreaterThan(3);
        expect(t.hints.length).toBe(scenario.text.en.hints.length);
      }
      expect(scenario.text.es.title).not.toBe(scenario.text.en.title);
    }
  });

  // The fairness proof: every scenario fails as given and passes with its reference solution.
  for (const { scenario, model } of loaded) {
    if (scenario.kind === "sandbox") continue;
    it(`${scenario.id}: the starting design fails and the reference solution passes`, () => {
      const f = verifyScenario(scenario, model);
      expect(f.start.modelIssues).toEqual([]);
      expect(f.startFails).toBe(true);
      expect(f.solution.modelIssues).toEqual([]);
      expect(f.solution.violations).toEqual([]);
      expect(f.solutionPasses).toBe(true);
    });
  }

  it("gives every exercise its topics and a difficulty, and a sandbox template its topics only", () => {
    for (const { scenario } of loaded) {
      expect(scenario.topics.length, scenario.id).toBeGreaterThan(0);
      if (scenario.kind === "sandbox") expect(scenario.difficulty, scenario.id).toBeUndefined();
      else expect([1, 2, 3], scenario.id).toContain(scenario.difficulty);
    }
    // Every topic of the filter finds something, and every difficulty too.
    for (const topic of TOPICS) expect(loaded.some((l) => l.scenario.topics.includes(topic)), topic).toBe(true);
    for (const d of [1, 2, 3]) expect(loaded.some((l) => l.scenario.difficulty === d), `difficulty ${d}`).toBe(true);
  });

  // The library takes only verified exercises (07, section 4, point 6): they fail when what they teach is ignored.
  // The plainest way to ignore it is to buy capacity: every component the player may change gets four times its
  // instances, or as many as its limit allows. That must fail or be refused, except where capacity is the lesson.
  const capacityIsTheLesson: Record<string, string> = {
    saturation: "the lesson is to add capacity",
    "endless-backlog": "the workers must drain faster than orders arrive, and the queue is locked",
    "heroku-2013": "more concurrency per dyno was one of the two real fixes; the limit stops at it",
  };
  for (const { scenario, model } of loaded) {
    if (scenario.kind === "sandbox") continue;
    it(`${scenario.id}: buying capacity alone ${scenario.id in capacityIsTheLesson ? "passes, by design" : "does not pass"}`, () => {
      const locked = new Set(scenario.constraints.locked);
      const brute: Patch[] = [];
      for (const [id, n] of Object.entries(model.nodes)) {
        if (locked.has(id) || !("instances" in n) || typeof n.instances !== "number") continue;
        const limit = scenario.constraints.maxCapacity[id];
        const per = "concurrency" in n && typeof n.concurrency === "number" ? n.concurrency : 1;
        brute.push({ op: "set", path: `nodes.${id}.instances`, value: limit ? Math.max(n.instances, Math.floor(limit / per)) : n.instances * 4 });
      }
      const r = checkSubmission(scenario, model, applyPatches(scenario.model, brute));
      expect(r.pass, capacityIsTheLesson[scenario.id] ?? "buying capacity passed").toBe(scenario.id in capacityIsTheLesson);
    });
  }
});

describe("checkSubmission", () => {
  const storm = loaded.find((l) => l.scenario.id === "retry-storm")!;
  const saturation = loaded.find((l) => l.scenario.id === "saturation")!;

  it("counts an autoscaler's minimum as starting capacity", () => {
    const l = loaded.find((x) => x.scenario.id === "scale-out")!;
    const doc = solutionDocument(l.scenario) as { nodes: { api: { instances: number; autoscale: { min: number } } } };
    doc.nodes.api.instances = 1;
    expect(checkSubmission(l.scenario, l.model, doc).violations).toEqual([]);
    doc.nodes.api.autoscale.min = 5; // five instances from the first second: more than the level allows
    expect(checkSubmission(l.scenario, l.model, doc).violations[0]).toMatchObject({ code: "capacityOverLimit", node: "api", limit: 20, value: 50 });
  });

  it("reports robustness when the scenario asks for it", () => {
    const r = checkSubmission(storm.scenario, storm.model, solutionDocument(storm.scenario));
    expect(r.robustness).toMatchObject({ total: 10, required: 8 });
    expect(r.robustness!.passes).toBeGreaterThanOrEqual(8);
    expect(r.scenarioVersion).toBe(1);
  });

  it("refuses changes to locked nodes without simulating", () => {
    const cheat = applyPatches(storm.scenario.model, [{ op: "set", path: "nodes.db.concurrency", value: 500 }]);
    const r = checkSubmission(storm.scenario, storm.model, cheat);
    expect(r.pass).toBe(false);
    expect(r.violations).toEqual([{ code: "lockedNodeChanged", node: "db" }]);
    expect(r.run).toBeNull();
  });

  it("enforces capacity limits, node limits and allowed kinds", () => {
    const big = applyPatches(saturation.scenario.model, [{ op: "set", path: "nodes.api.instances", value: 50 }]);
    expect(checkSubmission(saturation.scenario, saturation.model, big).violations[0]).toMatchObject({ code: "capacityOverLimit", node: "api", limit: 20, value: 500 });

    const extra = applyPatches(storm.scenario.model, [{ op: "set", path: "nodes.extra", value: { id: "extra", name: "x", kind: "queue", capacityMessages: 5 } }]);
    expect(checkSubmission(storm.scenario, storm.model, extra).violations.map((v) => v.code)).toContain("tooManyNodes");

    const queue = loaded.find((l) => l.scenario.id === "async-queue")!;
    const wrongKind = applyPatches(queue.scenario.model, [{ op: "set", path: "nodes.c", value: { id: "c", name: "c", kind: "cdn", hitRatio: 0.5, service: { dist: "const", meanUs: 1000 } } }]);
    expect(checkSubmission(queue.scenario, queue.model, wrongKind).violations.map((v) => v.code)).toContain("kindNotAllowed");
  });

  it("returns model issues for a broken submission", () => {
    const broken = applyPatches(storm.scenario.model, [{ op: "set", path: "edges.e2.to", value: "ghost" }]);
    const r = checkSubmission(storm.scenario, storm.model, broken);
    expect(r.pass).toBe(false);
    expect(r.modelIssues.map((i) => i.code)).toContain("edgeEndpointMissing");
  });

  it("a partial fix is not enough: backoff without a budget still fails", () => {
    const backoff = { maxRetries: 3, backoffBaseUs: 100_000, jitter: true };
    const doc = applyPatches(storm.scenario.model, [
      { op: "set", path: "nodes.client.policy", value: { timeoutUs: 1_000_000, ...backoff } },
      { op: "set", path: "edges.e2.policy", value: { timeoutUs: 500_000, ...backoff } },
    ]);
    expect(checkSubmission(storm.scenario, storm.model, doc).pass).toBe(false);
  });
});

describe("levels 6 to 10", () => {

  it("slow dependency: a short timeout without a breaker is a valid alternative", () => {
    const l = get("slow-dependency");
    const doc = applyPatches(l.scenario.model, [{ op: "set", path: "edges.e3.policy", value: { timeoutUs: 100_000 } }]);
    expect(checkSubmission(l.scenario, l.model, doc).pass).toBe(true);
  });

  it("scale out: starting with more instances is refused", () => {
    const l = get("scale-out");
    const doc = applyPatches(l.scenario.model, [{ op: "set", path: "nodes.api.instances", value: 6 }]);
    expect(checkSubmission(l.scenario, l.model, doc).violations[0]).toMatchObject({ code: "capacityOverLimit", node: "api" });
  });

  it("endless backlog: a bigger queue is refused, and removing the queue does not pass", () => {
    const l = get("endless-backlog");
    const bigger = applyPatches(l.scenario.model, [{ op: "set", path: "nodes.q.capacityMessages", value: 1_000_000 }]);
    expect(checkSubmission(l.scenario, l.model, bigger).violations[0]).toMatchObject({ code: "lockedNodeChanged", node: "q" });
  });

  it("sale day: fixing only one of the two problems is not enough", () => {
    const l = get("sale-day");
    const budget = { maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 };
    const onlyRetries = applyPatches(l.scenario.model, [
      { op: "set", path: "nodes.client.policy", value: { timeoutUs: 1_500_000, ...budget } },
      { op: "set", path: "edges.e2.policy", value: { timeoutUs: 600_000, ...budget } },
      { op: "set", path: "edges.e3.policy", value: { timeoutUs: 800_000, ...budget } },
    ]);
    expect(checkSubmission(l.scenario, l.model, onlyRetries).pass).toBe(false);
    const onlyQueue = applyPatches(l.scenario.model, [
      { op: "set", path: "nodes.q", value: { id: "q", name: "Emails", kind: "queue", capacityMessages: 20000 } },
      { op: "set", path: "edges.e3", value: { id: "e3", from: "api", to: "q", mode: "async" } },
      { op: "set", path: "edges.e4", value: { id: "e4", from: "q", to: "mailer", mode: "async" } },
    ]);
    expect(checkSubmission(l.scenario, l.model, onlyQueue).pass).toBe(false);
  });
});

describe("names in the player's language", () => {
  it("names every starting component in Spanish, for ids that exist in the start or in the solution", () => {
    for (const l of loaded) {
      const ids = [...Object.keys((l.scenario.model as { nodes: object }).nodes), ...Object.keys((solutionDocument(l.scenario) as { nodes: object }).nodes)];
      for (const id of Object.keys(l.scenario.text.es.names)) expect(ids, `${l.scenario.id}: ${id}`).toContain(id);
      for (const id of Object.keys(l.scenario.text.en.names)) expect(ids, `${l.scenario.id}: ${id}`).toContain(id);
    }
    const doc = localizedModel(get("sale-day").scenario, "es") as { nodes: Record<string, { name: string }> };
    expect(doc.nodes.db!.name).toBe("Base de datos");
    expect(doc.nodes.api!.name).toBe("API");
  });

  it("does not change the result, and a renamed locked node is not a violation", () => {
    for (const l of loaded) {
      const en = checkSubmission(l.scenario, l.model, l.scenario.model);
      const es = checkSubmission(l.scenario, l.model, localizedModel(l.scenario, "es"));
      expect(es.violations, l.scenario.id).toEqual([]);
      expect(es.run?.fingerprint, l.scenario.id).toBe(en.run?.fingerprint);
    }
  });

  it("still refuses any other change to a locked node", () => {
    const l = get("sale-day");
    const doc = localizedModel(l.scenario, "es") as { nodes: Record<string, { concurrency: number }> };
    doc.nodes.db!.concurrency = 200;
    expect(checkSubmission(l.scenario, l.model, doc).violations).toEqual([{ code: "lockedNodeChanged", node: "db" }]);
  });
});

describe("incidents", () => {
  const dynos = (concurrency: number) => [1, 2, 3, 4, 5, 6].map((i) => ({ op: "set" as const, path: `nodes.d${i}.concurrency`, value: concurrency }));

  it("Square 2017: fewer retries alone is not robust enough, and a wait alone does not help", () => {
    const l = get("square-2017");
    const with_ = (patch: object) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, [{ op: "set", path: "edges.e2.policy", value: { timeoutUs: 150_000, maxRetries: 10, ...patch } }]));
    expect(with_({ maxRetries: 3 }).pass).toBe(false);
    expect(with_({ backoffBaseUs: 100_000 }).pass).toBe(false);
    expect(with_({ maxRetries: 0 }).pass).toBe(true);
  });

  it("Heroku 2013: both real fixes pass, and round robin is not enough", () => {
    const l = get("heroku-2013");
    expect(checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, dynos(2))).pass).toBe(true);
    expect(checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, [{ op: "set", path: "nodes.router.algorithm", value: "roundRobin" }])).pass).toBe(false);
    expect(checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, dynos(4))).violations[0]?.code).toBe("capacityOverLimit");
  });

  it("Slack 2021: reacting faster or more eagerly is not enough; capacity must be there before the surge", () => {
    const l = get("slack-2021");
    const as = (patch: object, instances = 1) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, [
      { op: "set", path: "nodes.web.autoscale", value: { min: 1, max: 8, targetUtilization: 0.7, provisionUs: 15_000_000, ...patch } },
      { op: "set", path: "nodes.web.instances", value: instances },
    ]));
    expect(as({ targetUtilization: 0.3 }).pass).toBe(false);
    expect(as({ provisionUs: 1_000_000 }).pass).toBe(false);
    // More servers at the start, with the same minimum: the autoscaler removes them during the quiet period.
    expect(as({}, 6).pass).toBe(false);
    expect(as({ min: 4 }, 4).pass).toBe(true);
  });

  it("GitHub 2026: the sidecar must grow with the load and the clients must retry less; either alone stays caught", () => {
    const l = get("github-2026");
    const grow = { op: "set" as const, path: "nodes.sidecar.autoscale", value: { min: 1, max: 3, targetUtilization: 0.7, provisionUs: 5_000_000 } };
    const retries = (policy: object) => ({ op: "set" as const, path: "nodes.client.policy", value: { timeoutUs: 1_000_000, ...policy } });
    const run = (...patches: Patch[]) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, patches));
    expect(run(grow).pass).toBe(false);
    expect(run(retries({ maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 })).pass).toBe(false);
    // A wait between attempts is not enough while each request can still become ten.
    expect(run(grow, retries({ maxRetries: 9, backoffBaseUs: 100_000, jitter: true })).pass).toBe(false);
    expect(run(grow, retries({ maxRetries: 0 })).pass).toBe(true);
    // The sidecar cannot take more fixed capacity, and a new server cannot be ready sooner than the platform allows.
    expect(run({ op: "set", path: "nodes.sidecar.instances", value: 2 }).violations[0]?.code).toBe("capacityOverLimit");
    expect(run({ ...grow, value: { ...grow.value, provisionUs: 1_000_000 } }).violations[0]).toMatchObject({ code: "provisionTooShort", node: "sidecar" });
  });

  it("GitHub 2018: the primary must sit next to the application and the replicas must grow for the peak; either alone fails", () => {
    const { scenario, model } = get("github-2018");
    const run = (...p: Patch[]) => { const r = checkSubmission(scenario, model, applyPatches(scenario.model, p)); expect(r.violations, JSON.stringify(p)).toEqual([]); return r; };
    const east: Patch = { op: "set", path: "nodes.primary.group", value: "us-east" };
    const replicas: Patch = { op: "set", path: "nodes.replicas.instances", value: 2 };
    // Every write pays a round trip across the country: the application fills, whatever the replicas.
    expect(run(replicas).pass).toBe(false);
    expect(run({ op: "set", path: "nodes.replicas.instances", value: 5 }).pass).toBe(false);
    // A shorter wait for the primary does not bring it closer.
    expect(run(replicas, { op: "set", path: "edges.e3.policy.timeoutUs", value: 200_000 }).pass).toBe(false);
    // The primary back in the East holds the night and the morning, and the peak fills the one replica server.
    const onlyEast = run(east);
    expect(onlyEast.pass).toBe(false);
    expect(successRatio(onlyEast.run!, 0, 45_000_000)).toBeGreaterThan(0.99);
    expect(run(east, replicas).pass).toBe(true);
    // Moving the application to the West instead puts the reads across the country; moving everything there is the same design.
    expect(run(replicas, { op: "set", path: "nodes.app.group", value: "us-west" }).pass).toBe(false);
    expect(run(replicas, { op: "set", path: "nodes.app.group", value: "us-west" }, { op: "set", path: "nodes.replicas.group", value: "us-west" }).pass).toBe(true);
    // The network between the coasts is the world's, and nothing can be added in front of the primary.
    expect(checkSubmission(scenario, model, applyPatches(scenario.model, [{ op: "set", path: "network.acrossRegionsUs", value: 0 }])).violations).toEqual([{ code: "givenChanged" }]);
  });

  it("one zone goes dark: the database needs a way out of zone A and each zone must carry everything; zones cannot be dodged", () => {
    const l = get("zone-loss");
    const run = (...patches: Patch[]) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, patches));
    const db = (group: string | undefined) => ({ op: "set" as const, path: "nodes.dbb", value: { id: "dbb", kind: "database", name: "Database B", ...(group ? { group } : {}), instances: 1, concurrency: 20, queueLimit: 100, service: { dist: "lognormal", meanUs: 15000, cv: 0.5 } } });
    const toB = { op: "set" as const, path: "edges.e5.to", value: "dbb" };
    const room = [{ op: "set" as const, path: "nodes.weba.concurrency", value: 12 }, { op: "set" as const, path: "nodes.webb.concurrency", value: 12 }];
    // Room alone: zone A still takes the only database. A database in zone B alone: zone A cannot carry everything.
    expect(run(...room).pass).toBe(false);
    expect(run(db("zone-b"), toB).pass).toBe(false);
    expect(run(db("zone-b"), toB, ...room).pass).toBe(true);
    // Moving the one database to zone B only moves the problem: zone B goes dark too.
    expect(run(...room, { op: "set", path: "nodes.db.group", value: "zone-b" }).pass).toBe(false);
    // Something that does work outside the level's zones would never be hit: refused, as is a zone taken away.
    expect(run(db(undefined), toB, ...room).violations).toEqual([{ code: "outsideZones", node: "dbb" }]);
    expect(run(db("zone-c"), toB, ...room, { op: "set", path: "groups.zone-c", value: { id: "zone-c", name: "C", kind: "zone" } }).violations).toEqual([{ code: "outsideZones", node: "dbb" }]);
    expect(run(...room, { op: "remove", path: "nodes.db.group" }).violations).toEqual([{ code: "outsideZones", node: "db" }]);
    expect(run({ op: "set", path: "nodes.weba.group", value: "zone-b" }, { op: "set", path: "nodes.db.group", value: "zone-b" }, { op: "remove", path: "groups.zone-a" }).violations).toEqual([{ code: "zoneChanged", group: "zone-a" }]);
    // The balancer is the provider's: it lives in no zone, and that is not refused.
    expect(run(db("zone-b"), toB, ...room).violations).toEqual([]);
    // The faults the engine gets keep their zone: a comparison or a stress run drops nothing (10, idea 15).
    expect(engineFaults(l.scenario.run.faults).map((f) => ("group" in f ? f.group : f.node))).toEqual(l.scenario.run.faults.map((f) => f.group ?? f.node));
    expect(engineFaults(l.scenario.run.faults).some((f) => "group" in f && !("node" in f))).toBe(true);
  });

  it("more connections, fewer answers: the database recovers with fewer queries at once, not with more of anything", () => {
    const l = get("too-many-connections");
    const run = (...patches: Patch[]) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, patches));
    const db = (concurrency: number) => ({ op: "set" as const, path: "nodes.db.concurrency", value: concurrency });
    // Near its best point (22 at once) it holds the peak and comes back; at 40 it still falls behind.
    for (const c of [16, 20, 24, 30]) expect(run(db(c)).pass, `${c} at once`).toBe(true);
    expect(run(db(40)).pass).toBe(false);
    // Fewer at once from the API's side works too: the queries wait in the API instead.
    expect(run({ op: "set", path: "nodes.api.concurrency", value: 8 }).pass).toBe(true);
    // More instances of either do not: the database gets even more queries at once.
    expect(run({ op: "set", path: "nodes.db.instances", value: 4 }).pass).toBe(false);
    expect(run({ op: "set", path: "nodes.api.instances", value: 12 }).pass).toBe(false);
    // Giving up sooner only fails the queries it gives up on.
    expect(run({ op: "set", path: "edges.e2.policy", value: { timeoutUs: 100_000 } }).pass).toBe(false);
    // A cache would take reads away, but there is no room for another component.
    expect(run({ op: "set", path: "nodes.cache", value: { id: "cache", kind: "cache", name: "Cache", instances: 1, concurrency: 200, queueLimit: 100, service: { dist: "const", meanUs: 1000 }, steadyHitRatio: 0.8 } }).violations[0]?.code).toBe("tooManyNodes");
  });

  it("the invoice that never goes through: a few deliveries and the dead letters, neither one nor a hundred", () => {
    const l = get("poison-message");
    const run = (...patches: Patch[]) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, patches));
    const deliveries = (n: number) => ({ op: "set" as const, path: "nodes.q.maxDeliveries", value: n });
    const lostAt = (r: ReturnType<typeof run>) => r.evaluation!.checks.find((c) => c.code === "lostAt")!.value;
    const rejectedAtQueue = (r: ReturnType<typeof run>) => r.evaluation!.checks.find((c) => c.code === "rejectedAt" && c.node === "q")!.value;
    // A hundred deliveries: each bad invoice keeps a sender busy for about 5 s, and the queue fills.
    expect(rejectedAtQueue(run())).toBeGreaterThan(500);
    // A few: the bad ones end in the dead letters, kept, and the good ones get through.
    for (const n of [2, 3, 5, 10, 20]) expect(run(deliveries(n)).pass, `${n} deliveries`).toBe(true);
    expect(run(deliveries(3)).run!.nodes.find((x) => x.id === "q")!.deadLettered).toBeGreaterThan(250);
    // Too many still fill it.
    expect(run(deliveries(50)).pass).toBe(false);
    // One: a passing failure of the DIAN throws a good invoice away, and so does every bad one.
    const once = run(deliveries(1));
    expect(once.pass).toBe(false);
    expect(lostAt(once)).toBeGreaterThan(500);
    // Retrying the DIAN from the sender saves the good ones, but a bad invoice is still thrown away.
    const retried = run(deliveries(1), { op: "set", path: "edges.e4.policy", value: { timeoutUs: 1_000_000, maxRetries: 3 } });
    expect(retried.pass).toBe(false);
    expect(lostAt(retried)).toBeGreaterThan(200);
    // Retrying from the sender with a hundred deliveries changes nothing about the poison.
    expect(run({ op: "set", path: "edges.e4.policy", value: { timeoutUs: 1_000_000, maxRetries: 3 } }).pass).toBe(false);
    // What the world does is part of the problem: refused.
    expect(run({ op: "set", path: "nodes.q.poisonRatio", value: 0 }).violations).toEqual([{ code: "givenChanged", node: "q" }]);
    // A bigger queue only hides the backlog: over the level's limit.
    expect(run({ op: "set", path: "nodes.q.capacityMessages", value: 100_000 }).violations[0]?.code).toBe("capacityOverLimit");
    // Around the queue, straight to the sender: it has no queue of its own, and turns invoices away.
    expect(run({ op: "set", path: "edges.e2.to", value: "worker" }).pass).toBe(false);
  });

  it("everyone looking for a seat: two read replicas take the searches, one is not enough, and the main copy cannot grow", () => {
    const l = get("read-replicas");
    const run = (...patches: Patch[]) => checkSubmission(l.scenario, l.model, applyPatches(l.scenario.model, patches));
    const replicas = (n: number) => ({ op: "set" as const, path: "nodes.db.readReplicas", value: n });
    // One replica takes every read, and the reads alone are more than one copy serves.
    expect(run(replicas(1)).pass).toBe(false);
    for (const n of [2, 3, 4]) expect(run(replicas(n)).pass, `${n} replicas`).toBe(true);
    // A bigger main copy is over the level's limit, in queries at once or in instances.
    expect(run({ op: "set", path: "nodes.db.concurrency", value: 20 }).violations[0]?.code).toBe("capacityOverLimit");
    expect(run({ op: "set", path: "nodes.db.instances", value: 2 }).violations[0]?.code).toBe("capacityOverLimit");
    // A longer queue only makes the queries wait past the API's patience.
    expect(run({ op: "set", path: "nodes.db.queueLimit", value: 2000 }).pass).toBe(false);
    // How many queries only read, and how long a query takes, are the problem's: refused.
    expect(run(replicas(2), { op: "set", path: "nodes.db.readRatio", value: 1 }).violations).toEqual([{ code: "givenChanged", node: "db" }]);
    expect(run({ op: "set", path: "nodes.db.service.meanUs", value: 4000 }).violations).toEqual([{ code: "givenChanged", node: "db" }]);
    // A cache would need a component more.
    expect(run({ op: "set", path: "nodes.cache", value: { id: "cache", kind: "cache", name: "Cache", instances: 1, concurrency: 200, queueLimit: 100, service: { dist: "const", meanUs: 1000 }, steadyHitRatio: 0.8 } }).violations[0]?.code).toBe("tooManyNodes");
  });
});

describe("the case each exercise opens with", () => {
  const incidents = loaded.filter((l) => l.scenario.kind === "incident");

  it("every incident tells its case in both languages, cites its source and says what the model changes", () => {
    expect(incidents.length).toBeGreaterThan(0);
    for (const { scenario } of incidents) {
      expect(scenario.source, scenario.id).toBeDefined();
      const es = scenario.text.es.case, en = scenario.text.en.case;
      expect(es && en, scenario.id).toBeTruthy();
      expect(es!.simplified.length, scenario.id).toBeGreaterThan(0);
      // The same story in both languages: the same parts, the same moments, the same simplifications.
      expect(en!.sections.length, scenario.id).toBe(es!.sections.length);
      expect(en!.timeline.length, scenario.id).toBe(es!.timeline.length);
      expect(en!.simplified.length, scenario.id).toBe(es!.simplified.length);
    }
  });

  // A level, a challenge or an AI proposal tells an invented company's situation (07, section 3): it says so, and names no real one.
  const invented = loaded.filter((l) => ["level", "challenge", "proposal"].includes(l.scenario.kind));

  it("every level, challenge and proposal tells an invented company's case, in both languages with the same parts", () => {
    expect(invented.length).toBe(22);
    for (const { scenario } of invented) {
      const es = scenario.text.es.case, en = scenario.text.en.case;
      expect(es && en, scenario.id).toBeTruthy();
      expect(es!.lead, scenario.id).toMatch(/inventad[oa]/);
      expect(en!.lead, scenario.id).toMatch(/invented/);
      expect(en!.sections.length, scenario.id).toBe(es!.sections.length);
      expect(en!.timeline.length, scenario.id).toBe(es!.timeline.length);
      expect(en!.simplified.length, scenario.id).toBe(es!.simplified.length);
      // It is not based on a public account, so it has no source to cite.
      expect(scenario.source, scenario.id).toBeUndefined();
    }
  });

  it("every AI proposal quotes the assistant, and says its answer was written for the exercise and quotes no product", () => {
    const proposals = loaded.filter((l) => l.scenario.kind === "proposal");
    expect(proposals.length).toBeGreaterThan(0);
    for (const { scenario } of proposals) {
      const es = scenario.text.es.case!, en = scenario.text.en.case!;
      expect(es.sections.find((s) => s.title === "Lo que propuso la IA")?.body, scenario.id).toMatch(/«.+»/s);
      expect(en.sections.find((s) => s.title === "What the AI proposed")?.body, scenario.id).toMatch(/".+"/s);
      expect(es.simplified[0], scenario.id).toMatch(/se escribió para este ejercicio.*No cita a ningún producto/);
      expect(en.simplified[0], scenario.id).toMatch(/was written for this exercise.*quotes no product/);
      // No assistant is named: the exercise is about the design, not about a product.
      expect(JSON.stringify(scenario.text), scenario.id).not.toMatch(/claude|anthropic|chatgpt|openai|gemini|copilot|deepseek/i);
    }
  });

  it("an invented case does not give away its fix", () => {
    const fix: Record<string, RegExp> = {
      saturation: /instancia|instance/i,
      "read-cache": /cach[eé]/i,
      "retry-storm": /backoff|presupuesto|budget|jitter/i,
      "async-queue": /\bcolas?\b|queue/i,
      "load-shedding": /l[ií]mite de (tasa|solicitudes)|rate limit|descart|shed/i,
      "slow-dependency": /breaker|circuito|circuit|timeout más corto|shorter timeout/i,
      "scale-out": /autoescal|autoscal/i,
      "uneven-backends": /menos (solicitudes|conexiones)|least[ -]?(connections|busy|loaded)|fewest/i,
      "endless-backlog": /(más|otro|segundo) worker|(more|another|second) worker/i,
      "sale-day": /\bcolas?\b|queue|presupuesto|budget|backoff/i,
      "zone-loss": /copia|r[eé]plica|replica|\bcop(y|ies)\b|(segunda|otra) base|(second|another) database|N\+1/i,
      "too-many-connections": /menos (consultas|conexiones)|fewer (queries|connections)|\bpool\b|mejor punto|best point|contenci[oó]n|contention|l[ií]mite de conexiones|connection limit/i,
      "poison-message": /fallidos|dead[ -]letter|mensajes muertos|veneno|poison|(pocas|menos) (entregas|veces|intentos)|(few|fewer) (deliveries|times|tries)/i,
      "read-replicas": /r[eé]plica|replica|\bcopias?\b|\bcop(y|ies)\b|solo lectura|read[ -]only/i,
      degradation: /opcional|optional|degradad|degraded|timeout más corto|shorter timeout|seguir sin|go on without/i,
      "double-charge": /clave|\bkey\b|idempoten/i,
      "region-loss": /health[ -]?checks?|revis(a|ar|e|ión|iones)\b|cada segundo|every second/i,
      "url-shortener": /cach[eé]|cdn/i,
      "cold-cache": /breaker|circuito|circuit|presupuesto|budget|backoff|timeout más corto|shorter timeout/i,
      "ticket-sale": /sala de espera|waiting room|l[ií]mite de|rate limit|presupuesto|budget|backoff|puerta de enlace|gateway/i,
      "failure-proof-checkout": /presupuesto|budget|un solo lugar|one place|breaker|circuito|circuit|(menos|quitar|sin) (los )?reintentos|(fewer|without|remove) retries|multiplic|multipl(y|ie)/i,
      "where-is-my-order": /\bcolas?\b|queue|worker|escritor|writer|as[ií]ncron|async|sin esperar|without waiting|9 de cada 10|9 in 10|escritura|write-heavy|mostly writes/i,
    };
    for (const { scenario } of invented) {
      for (const locale of ["es", "en"] as const) {
        const c = scenario.text[locale].case!;
        const told = [c.lead, ...c.sections.map((s) => s.body), ...c.timeline.map((m) => m.text), c.role].join(" ");
        expect(told, `${scenario.id} (${locale})`).not.toMatch(fix[scenario.id]!);
      }
    }
  });

  it("does not give away the fix: the words of the solution stay in the takeaway", () => {
    // Square's fix was fewer retries with a wait; the case stops when the team has found the loop.
    const square = get("square-2017").scenario.text.es.case!;
    const told = [square.lead, ...square.sections.map((s) => s.body), ...square.timeline.map((m) => m.text), square.role].join(" ");
    expect(told).not.toMatch(/11:4|11:5|12:00|reducir los reintentos/);
  });

  it("GitHub 2018's case stops before the primaries went back and the replicas were added: the fixes stay in the takeaway", () => {
    for (const locale of ["es", "en"] as const) {
      const c = get("github-2018").scenario.text[locale].case!;
      const told = [c.lead, ...c.sections.map((s) => s.body), ...c.timeline.map((m) => m.text), c.role].join(" ");
      expect(told, locale).not.toMatch(/11:12|13:15|(m[aá]s|nuevas|adicionales) r[eé]plicas|r[eé]plicas (nuevas|adicionales)|(more|additional|new) (read )?replicas|volvieron al este|back (in|to) the east/i);
    }
  });

  it("GitHub's case stops before the retries were cut: the fixes stay in the takeaway", () => {
    for (const locale of ["es", "en"] as const) {
      const c = get("github-2026").scenario.text[locale].case!;
      const told = [c.lead, ...c.sections.map((s) => s.body), ...c.timeline.map((m) => m.text), c.role].join(" ");
      expect(told, locale).not.toMatch(/19:13|403|presupuesto|budget|backoff|reduc\w* (los |the )?(gateway )?(reintentos|retr)/i);
    }
  });
});

describe("traffic", () => {
  const lessTraffic = (id: string) => {
    const doc = structuredClone(get(id).scenario.model) as { nodes: { client: { phases: { rps: number }[] } } };
    doc.nodes.client.phases[0]!.rps = 100;
    return doc;
  };

  it("is part of the problem in a level: a design that receives less of it is refused", () => {
    const { scenario, model } = get("saturation");
    const r = checkSubmission(scenario, model, lessTraffic("saturation"));
    expect(r.violations).toEqual([{ code: "trafficChanged" }]);
    expect(r.run).toBeNull();
  });

  it("is refused too when a second client is added or the client is replaced", () => {
    const { scenario, model } = get("saturation");
    const doc = structuredClone(scenario.model) as { nodes: Record<string, { id: string }>; edges: Record<string, { from: string }> };
    doc.nodes.other = { ...doc.nodes.client!, id: "other" };
    expect(checkSubmission(scenario, model, doc).violations.map((v) => v.code)).toEqual(["trafficChanged"]);
  });

  it("keeps what the world does in a level: how often an outside service fails is not the design's to choose", () => {
    // The invoice level, with nothing locked: the DIAN failing less, or the invoices being right, is refused all the same.
    const { scenario, model } = get("poison-message");
    const open = { ...scenario, constraints: { ...scenario.constraints, locked: [] } };
    expect(checkSubmission(open, model, applyPatches(scenario.model, [{ op: "set", path: "nodes.dian.errorRate", value: 0 }])).violations).toEqual([{ code: "givenChanged", node: "dian" }]);
    expect(checkSubmission(open, model, applyPatches(scenario.model, [{ op: "set", path: "nodes.q.poisonRatio", value: 0.01 }])).violations).toEqual([{ code: "givenChanged", node: "q" }]);
    // In a sandbox it is the player's, like the traffic.
    const box = get("sandbox-queue-worker");
    const mine = structuredClone(box.scenario.model) as { nodes: Record<string, { kind: string; errorRate?: number; poisonRatio?: number }> };
    for (const n of Object.values(mine.nodes)) { if (n.kind === "external") n.errorRate = 0; if (n.kind === "queue") n.poisonRatio = 0.5; }
    expect(checkSubmission(box.scenario, box.model, mine).violations).toEqual([]);
  });

  it("keeps the work a level starts with: no component taken out, no call taken away", () => {
    const run = (id: string, ...patches: Patch[]) => { const { scenario, model } = get(id); return checkSubmission(scenario, model, applyPatches(scenario.model, patches)); };
    // A client that calls nothing has served no one: level one passed that way.
    expect(run("saturation", { op: "remove", path: "edges.e1" }).violations).toEqual([{ code: "callRemoved", node: "api", edge: "e1" }]);
    expect(run("saturation", { op: "remove", path: "nodes.api" }, { op: "remove", path: "edges.e1" }).violations).toEqual([{ code: "nodeRemoved", node: "api" }]);
    // An API that no longer asks its database, and a payment never asked for.
    expect(run("read-cache", { op: "remove", path: "edges.e2" }).violations).toEqual([{ code: "callRemoved", node: "db", edge: "e2" }]);
    expect(run("slow-dependency", { op: "remove", path: "edges.e3" }).violations).toEqual([{ code: "callRemoved", node: "pay", edge: "e3" }]);
    // The database is still asked by the creations, but a redirect has to look the link up too.
    expect(run("url-shortener", { op: "remove", path: "edges.e3" }).violations).toEqual([{ code: "callRemoved", node: "db", edge: "e3" }]);
    // A backend the balancer no longer sends to is taken out, even with another one like it left.
    expect(run("uneven-backends", { op: "remove", path: "edges.e3" }).violations).toEqual([{ code: "callRemoved", node: "b", edge: "e3" }]);
    // A faster database in place of the one the level gives is a component taken out.
    const { model } = get("too-many-connections");
    const fast = { ...(model.nodes.db as object), id: "db2", service: { dist: "const", meanUs: 100 } };
    expect(run("too-many-connections", { op: "remove", path: "nodes.db" }, { op: "set", path: "nodes.db2", value: fast }, { op: "set", path: "edges.e2.to", value: "db2" }).violations).toEqual([{ code: "nodeRemoved", node: "db" }]);
    // Something new in between is fine: the call still gets where it went (level two's cache, level four's queue).
    expect(run("read-cache", ...(get("read-cache").scenario.solution as Patch[])).violations).toEqual([]);
    expect(run("async-queue", ...(get("async-queue").scenario.solution as Patch[])).violations).toEqual([]);
    // In a sandbox the design is the player's.
    expect(run("sandbox-monolith", { op: "remove", path: "edges.e2" }).violations).toEqual([]);
  });

  it("keeps which requests make a call: a connection keeps its share, and a new one is made by every request", () => {
    const run = (...patches: Patch[]) => { const { scenario, model } = get("slow-dependency"); return checkSubmission(scenario, model, applyPatches(scenario.model, patches)); };
    // 1 payment in 5 calls the provider: one in a hundred would make the problem smaller.
    expect(run({ op: "set", path: "edges.e3.probability", value: 0.01 }).violations).toEqual([{ code: "givenChanged", edge: "e3" }]);
    // The same call made again under another id, for fewer requests, is refused the same way.
    const e3 = get("slow-dependency").model.edges.e3!;
    expect(run({ op: "remove", path: "edges.e3" }, { op: "set", path: "edges.e9", value: { ...e3, id: "e9", probability: 0.01 } }).violations).toEqual([{ code: "givenChanged", edge: "e9" }]);
    expect(run({ op: "remove", path: "edges.e3" }, { op: "set", path: "edges.e9", value: { ...e3, id: "e9" } }).violations).toEqual([]);
  });

  it("does not let a call be optional unless the level says so, and keeps the network time (engine 0.10.0)", () => {
    const { scenario, model } = get("slow-dependency");
    const run = (s: typeof scenario, ...patches: Patch[]) => checkSubmission(s, model, applyPatches(scenario.model, patches));
    // Answering without the payment is not taking it.
    expect(run(scenario, { op: "set", path: "edges.e3.optional", value: true }).violations).toEqual([{ code: "optionalNotAllowed", edge: "e3" }]);
    // Where the level names the call, it may be optional.
    const allowing = { ...scenario, constraints: { ...scenario.constraints, optionalCalls: ["e3"] } };
    expect(run(allowing, { op: "set", path: "edges.e3.optional", value: true }).violations).toEqual([]);
    // The network is the world's: a call's own time and the time between groups stay.
    expect(run(scenario, { op: "set", path: "edges.e3.latencyUs", value: 1000 }).violations).toEqual([{ code: "givenChanged", edge: "e3" }]);
    expect(run(scenario, { op: "set", path: "network", value: { acrossZonesUs: 1000, acrossRegionsUs: 0 } }).violations).toEqual([{ code: "givenChanged" }]);
    // What a component's work does to the world stays too: a charge is still a charge.
    const ext = Object.keys(model.nodes).find((id) => model.nodes[id]!.kind === "external")!;
    expect(run(scenario, { op: "set", path: `nodes.${ext}.sideEffect`, value: true }).violations).toContainEqual({ code: "givenChanged", node: ext });
    // Health checks and idempotency keys are the design's.
    expect(run(scenario, { op: "set", path: "edges.e3.idempotencyKey", value: true }).violations).toEqual([]);
  });

  it("keeps waiting for a call the design waited for, unless the level hands it off", () => {
    const at = (id: string, ...patches: Patch[]) => { const { scenario, model } = get(id); return checkSubmission(scenario, model, applyPatches(scenario.model, patches)); };
    // A client that does not wait for its answer counts every request as served: level 1 passed that way.
    expect(at("saturation", { op: "set", path: "edges.e1.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "api", edge: "e1" }]);
    // An API that hands the read off answers before it has the data, and so does one that puts it behind a queue.
    expect(at("read-cache", { op: "set", path: "edges.e2.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "db", edge: "e2" }]);
    const viaQueue: Patch[] = [
      { op: "set", path: "nodes.q", value: { id: "q", name: "q", kind: "queue", capacityMessages: 1000 } },
      { op: "set", path: "edges.e2", value: { id: "e2", from: "api", to: "q", mode: "sync", policy: { timeoutUs: 500000 } } },
      { op: "set", path: "edges.e9", value: { id: "e9", from: "q", to: "db", mode: "async" } },
    ];
    expect(at("read-cache", ...viaQueue).violations).toContainEqual({ code: "callNotWaited", node: "db", edge: "e2" });
    // A worker that does not wait for the tax office has not sent the invoice.
    expect(at("poison-message", { op: "set", path: "edges.e4.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "dian", edge: "e4" }]);
    // A balancer that stops waiting for one target sends everything to the other.
    expect(at("uneven-backends", { op: "set", path: "edges.e3.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "b", edge: "e3" }]);
    // A page that does not wait for its suggestions is not degrading, it never shows them.
    expect(at("degradation", { op: "set", path: "edges.e2.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "recs", edge: "e2" }]);
    // The email nobody waits for may go behind a queue: that is the lesson of level 4 and of the sale day.
    expect(at("async-queue", { op: "set", path: "edges.e2.mode", value: "async" }).violations).toEqual([]);
    for (const id of ["async-queue", "sale-day", "zone-loss"]) {
      const { scenario, model } = get(id);
      expect(checkSubmission(scenario, model, solutionDocument(scenario)).violations, id).toEqual([]);
    }
    // Waiting for a new copy, as level 11 does with a second database, is still waiting.
    const { scenario } = get("zone-loss");
    expect(at("zone-loss", ...scenario.solution, { op: "set", path: "edges.e4.mode", value: "async" }).violations).toEqual([{ code: "callNotWaited", node: "db", edge: "e4" }]);
  });

  it("counts the work a level hands off: what a queue drops and what the callee turns away", () => {
    for (const [id, handed, delivery] of [["async-queue", "e2", "e3"], ["sale-day", "e3", "e4"]] as const) {
      const { scenario, model } = get(id);
      const at = (...patches: Patch[]) => checkSubmission(scenario, model, applyPatches(solutionDocument(scenario), patches));
      const missed = (r: ReturnType<typeof at>) => r.evaluation!.checks.filter((c) => !c.pass);
      // A queue of one message turns most emails away while every order looks confirmed: it passed before.
      const tiny = at({ op: "set", path: "nodes.q.capacityMessages", value: 1 });
      expect(tiny.pass, id).toBe(false);
      expect(missed(tiny).map((c) => c.code), id).toEqual(["dropped"]);
      expect(missed(tiny)[0]!.value, id).toBeGreaterThan(500);
      // Handed straight to the mailer, with nothing to hold the emails: the mailer turns away what it cannot take.
      const direct = at({ op: "remove", path: "nodes.q" }, { op: "remove", path: `edges.${delivery}` }, { op: "set", path: `edges.${handed}`, value: { id: handed, from: "api", to: "mailer", mode: "async" } });
      expect(direct.violations, id).toEqual([]);
      expect(missed(direct), id).toMatchObject([{ code: "rejectedAt", node: "mailer" }]);
      // A queue big enough for the sale drops nothing.
      expect(at().evaluation!.checks.filter((c) => c.code === "dropped"), id).toEqual([{ code: "dropped", pass: true, value: 0, limit: 0 }]);
    }
  });

  it("asks every exercise that hands a call off to count what is dropped and what the callee turns away", () => {
    const handing = loaded.filter((l) => (l.scenario.constraints.asyncCalls ?? []).length > 0);
    expect(handing.map((l) => l.scenario.id).sort()).toEqual(["async-queue", "sale-day", "where-is-my-order"]);
    for (const { scenario, model } of handing) {
      expect(scenario.objective.maxDropped, scenario.id).toBeDefined();
      for (const e of scenario.constraints.asyncCalls!) expect(scenario.objective.maxRejectedAt?.[model.edges[e]!.to], `${scenario.id} ${e}`).toBeDefined();
    }
  });

  it("refuses a cache in front of work that has to happen, directly or through others, and keeps it in front of data", () => {
    const { scenario, model } = get("sale-day");
    const cache = (id: string) => ({ op: "set" as const, path: `nodes.${id}`, value: { id, name: "Cache", kind: "cache", instances: 1, concurrency: 500, queueLimit: 500, service: { dist: "const", meanUs: 500, cv: 1 }, steadyHitRatio: 0.95 } });
    const at = (...patches: Patch[]) => checkSubmission(scenario, model, applyPatches(solutionDocument(scenario), patches));
    // Behind the queue, a cache answered for 95 % of the emails and the mailer sent 344 of 7,074: it passed before.
    expect(at(cache("c"), { op: "set", path: "edges.e4.to", value: "c" }, { op: "set", path: "edges.e9", value: { id: "e9", from: "c", to: "mailer", mode: "sync", policy: { timeoutUs: 800_000 } } }).violations).toEqual([{ code: "cacheInFront", node: "mailer" }]);
    // In front of the whole API, it would answer for the queue and the mailer behind it.
    expect(at(cache("c"), { op: "set", path: "edges.e1.to", value: "c" }, { op: "set", path: "edges.e9", value: { id: "e9", from: "c", to: "api", mode: "sync", policy: { timeoutUs: 1_500_000 } } }).violations).toEqual([{ code: "cacheInFront", node: "mailer" }, { code: "cacheInFront", node: "q" }]);
    // In front of the database it reads from, it is what a cache is for.
    expect(at(cache("c"), { op: "set", path: "edges.e2.to", value: "c" }, { op: "set", path: "edges.e9", value: { id: "e9", from: "c", to: "db", mode: "sync", policy: { timeoutUs: 600_000 } } }).violations).toEqual([]);
    // A sandbox is the player's to try anything in.
    const box = get("sandbox-queue-worker");
    const worker = Object.values(box.model.nodes).find((n) => n.kind === "worker")!;
    const into = Object.values(box.model.edges).find((e) => e.to === worker.id)!;
    const r = checkSubmission(box.scenario, box.model, applyPatches(box.scenario.model, [cache("c"), { op: "set", path: `edges.${into.id}.to`, value: "c" }, { op: "set", path: "edges.e9", value: { id: "e9", from: "c", to: worker.id, mode: "sync", policy: { timeoutUs: 1_000_000 } } }]));
    expect(r.violations).toEqual([]);
  });

  it("keeps a locked client's timeout and retries, also on its own calls", () => {
    const { scenario, model } = get("double-charge");
    const run = (...patches: Patch[]) => checkSubmission(scenario, model, applyPatches(scenario.model, patches));
    // The app is on the customers' phones: a call of its own that never retries would change how it calls.
    expect(run({ op: "set", path: "edges.e1.policy", value: { timeoutUs: 60_000_000, maxRetries: 0 } }).violations).toEqual([{ code: "lockedNodeChanged", node: "client" }]);
    // The same policy as the client's, written on the call, changes nothing.
    const client = model.nodes.client!;
    expect(client.kind === "source" && run({ op: "set", path: "edges.e1.policy", value: client.policy }).violations).toEqual([]);
    // The key is the design's, and it is the fix.
    expect(run({ op: "set", path: "edges.e2.idempotencyKey", value: true })).toMatchObject({ violations: [], pass: true });
  });

  it("says why the engine cannot run a design instead of failing: a queue nobody reads", () => {
    const { scenario, model } = get("sandbox-queue-worker");
    const queueEdge = Object.values(model.edges).find((e) => model.nodes[e.from]!.kind === "queue")!;
    const r = checkSubmission(scenario, model, applyPatches(scenario.model, [{ op: "remove", path: `edges.${queueEdge.id}` }]));
    expect(r.modelIssues).toEqual([{ code: "queueNeedsConsumer", path: `nodes.${queueEdge.from}` }]);
    expect(r.pass).toBe(false);
  });

  it("keeps how long the work takes and how a database behaves, whatever the component is turned into", () => {
    const set = (id: string, path: string, value: unknown) => { const { scenario, model } = get(id); return checkSubmission(scenario, model, applyPatches(scenario.model, [{ op: "set", path, value }])); };
    // A faster API in level one is the problem made smaller, not a design.
    expect(set("saturation", "nodes.api.service.meanUs", 1000).violations).toEqual([{ code: "givenChanged", node: "api" }]);
    // A database whose queries no longer get in each other's way, or that reads more than it does.
    expect(set("too-many-connections", "nodes.db.contention", 0).violations).toEqual([{ code: "givenChanged", node: "db" }]);
    expect(set("too-many-connections", "nodes.db.readRatio", 1).violations).toEqual([{ code: "givenChanged", node: "db" }]);
    // Turned into another kind it keeps them: a database made into a service would lose its contention.
    const { scenario, model } = get("too-many-connections");
    const db = model.nodes.db as { name: string; instances: number; concurrency: number; queueLimit: number; service: unknown };
    const asService = { id: "db", kind: "service", name: db.name, instances: db.instances, concurrency: 24, queueLimit: db.queueLimit, service: db.service };
    expect(checkSubmission(scenario, model, applyPatches(scenario.model, [{ op: "set", path: "nodes.db", value: asService }])).violations).toEqual([{ code: "givenChanged", node: "db" }]);
    // The same work under another kind is not a change of what the world gives: a service made into a worker keeps it.
    const box = get("saturation");
    const api = box.model.nodes.api as { name: string; instances: number; concurrency: number; queueLimit: number; service: unknown };
    const asWorker = { id: "api", kind: "worker", name: api.name, instances: api.instances, concurrency: api.concurrency, queueLimit: api.queueLimit, service: api.service };
    expect(checkSubmission(box.scenario, box.model, applyPatches(box.scenario.model, [{ op: "set", path: "nodes.api", value: asWorker }])).violations).toEqual([]);
    // In a sandbox they are the player's.
    expect(set("sandbox-monolith", "nodes.app.service.meanUs", 1000).violations).toEqual([]);
  });

  it("is the player's to change in a sandbox, up to a limit", () => {
    const { scenario, model } = get("sandbox-monolith");
    expect(checkSubmission(scenario, model, lessTraffic("sandbox-monolith")).violations).toEqual([]);
    const doc = lessTraffic("sandbox-monolith");
    doc.nodes.client.phases[0]!.rps = SANDBOX_MAX_RPS + 1;
    expect(checkSubmission(scenario, model, doc).violations).toEqual([{ code: "tooMuchTraffic", limit: SANDBOX_MAX_RPS, value: SANDBOX_MAX_RPS + 1 }]);
  });
});

describe("sandbox templates", () => {
  const templates = loaded.filter((l) => l.scenario.kind === "sandbox");

  for (const { scenario, model } of templates) {
    it(`${scenario.id}: is a working design with nothing to solve`, () => {
      const r = checkSubmission(scenario, model, scenario.model);
      expect(r.modelIssues).toEqual([]);
      expect(r.pass).toBe(true);
      expect(scenario.solution).toEqual([]);
      expect(scenario.constraints.locked).toEqual([]);
      expect(scenario.run.faults).toEqual([]);
    });
  }

  it("runs the faults the player injects, and only in a sandbox", () => {
    const { scenario, model } = get("sandbox-monolith");
    const down = [{ node: "db", kind: "down" as const, atUs: 10_000_000, untilUs: 30_000_000 }];
    const calm = checkSubmission(scenario, model, scenario.model);
    const broken = checkSubmission(withFaults(scenario, down), model, scenario.model);
    expect(broken.pass).toBe(false);
    expect(broken.run!.fingerprint).not.toBe(calm.run!.fingerprint);
    // A level keeps its own faults: they are the problem.
    const level = get("slow-dependency").scenario;
    expect(withFaults(level, down)).toBe(level);
  });

  it("ignores a fault aimed at a component the player removed", () => {
    const { scenario, model } = get("sandbox-monolith");
    const gone = withFaults(scenario, [{ node: "nothing", kind: "down", atUs: 0, untilUs: 1_000_000 }]);
    expect(checkSubmission(gone, model, scenario.model).run!.fingerprint).toBe(checkSubmission(scenario, model, scenario.model).run!.fingerprint);
  });

  it("breaks or cuts off a whole zone, and ignores a zone the design does not have", () => {
    const { scenario, model } = get("sandbox-three-tier");
    const zoned = structuredClone(scenario.model) as { nodes: Record<string, Record<string, unknown>>; groups?: Record<string, unknown> };
    zoned.nodes.web1!.group = "zone-a";
    zoned.groups = { "zone-a": { id: "zone-a", name: "A", kind: "zone" } };
    const at = { atUs: 10_000_000, untilUs: 40_000_000 };
    const calm = checkSubmission(scenario, model, zoned);
    expect(calm.pass).toBe(true);
    const cut = checkSubmission(withFaults(scenario, [{ group: "zone-a", kind: "partition", ...at }]), model, zoned);
    const lost = checkSubmission(withFaults(scenario, [{ group: "zone-a", kind: "down", ...at }]), model, zoned);
    expect(cut.run!.fingerprint).not.toBe(calm.run!.fingerprint);
    expect(lost.run!.fingerprint).not.toBe(cut.run!.fingerprint);
    // The same fault on the design without the zone has nothing to break.
    const none = checkSubmission(withFaults(scenario, [{ group: "zone-a", kind: "down", ...at }]), model, scenario.model);
    expect(none.run!.fingerprint).toBe(checkSubmission(scenario, model, scenario.model).run!.fingerprint);
  });

  it("refuses a fault with no target, with two, or a partition of one component", () => {
    const { scenario } = get("sandbox-monolith");
    const withFault = (f: Record<string, unknown>) => loadScenario({ ...structuredClone(scenario), run: { ...scenario.run, faults: [{ atUs: 0, untilUs: 1, ...f }] } }).ok;
    expect(withFault({ node: "db", kind: "down" })).toBe(true);
    expect(withFault({ kind: "down" })).toBe(false);
    expect(withFault({ node: "db", group: "zone-a", kind: "down" })).toBe(false);
    expect(withFault({ node: "db", kind: "partition" })).toBe(false);
    // A sandbox takes a fault on something its template does not have: the player may have added it.
    expect(withFault({ group: "ghost", kind: "down" })).toBe(true);
    const level = get("slow-dependency").scenario;
    const inLevel = (f: Record<string, unknown>) => loadScenario({ ...structuredClone(level), run: { ...level.run, faults: [{ atUs: 0, untilUs: 1, ...f }] } }).ok;
    expect(inLevel({ group: "ghost", kind: "down" })).toBe(false);
    expect(inLevel({ node: "ghost", kind: "down" })).toBe(false);
  });

  it("keeps at most four faults", () => {
    const { scenario } = get("sandbox-monolith");
    const many = Array.from({ length: 9 }, (_, i) => ({ node: "db", kind: "slow" as const, atUs: i * 1_000_000, untilUs: (i + 1) * 1_000_000, factor: 2 }));
    expect(withFaults(scenario, many).run.faults).toHaveLength(4);
  });
});

describe("static findings agree with the library", () => {
  const of = (doc: unknown) => { const m = loadModel(doc); if (!m.ok) throw new Error("model"); return findings(m.model).map((f) => `${f.code}@${f.node ?? f.edge}`); };
  // The cause each scenario is about, as a finding on its starting design. The reference solution must clear it.
  const cause: Record<string, string> = {
    "saturation": "overloadAtPeak@api", "read-cache": "overloadAtPeak@db", "retry-storm": "retriesExceedCapacity@db", "async-queue": "syncCallToWorker@e2",
    "load-shedding": "overloadAtPeak@db", "slow-dependency": "externalWithoutGuard@e3", "scale-out": "overloadAtPeak@api", "endless-backlog": "backlogGrows@q", "sale-day": "retriesExceedCapacity@db",
    "square-2017": "retriesExceedCapacity@store", "heroku-2013": "randomRoutingToSmallServers@router", "slack-2021": "surgeBeforeScaleUp@web", "github-2026": "retriesExceedCapacity@tokens",
    "url-shortener": "overloadAtPeak@db", "cold-cache": "retriesExceedCapacity@db", "ticket-sale": "overloadAtPeak@db",
    "zone-loss": "singleZoneDatabase@db",
    "too-many-connections": "connectionsPastPeak@db",
    "poison-message": "backlogGrows@q",
    "read-replicas": "overloadAtPeak@db",
    "double-charge": "retryWithoutKey@e2",
    "region-loss": "balancerWithoutHealthChecks@glb",
    "failure-proof-checkout": "retriesExceedCapacity@db",
  };
  for (const l of loaded) {
    const expected = cause[l.scenario.id];
    if (!expected) continue;
    it(`${l.scenario.id}: the start shows ${expected}, the solution does not`, () => {
      expect(of(l.scenario.model)).toContain(expected);
      expect(of(solutionDocument(l.scenario))).not.toContain(expected);
    });
  }

  it("says nothing about the cause of a scenario that needs a fault to show it", () => {
    // This one breaks only when a server slows down during the run. Reading the design cannot see that. (The slow
    // dependency can: an outside service with nothing to cap or cut the calls is a risk before it slows down.)
    expect(Object.keys(cause)).not.toContain("uneven-backends");
    expect(of(get("uneven-backends").scenario.model)).toEqual([]);
  });

  it("no reference solution is left with a risk about retries or routing", () => {
    for (const l of loaded.filter((x) => x.scenario.kind !== "sandbox")) {
      const left = of(solutionDocument(l.scenario)).filter((c) => /^(retriesExceedCapacity|retryWithoutBackoff|randomRouting|backlogGrows)/.test(c));
      expect(left, l.scenario.id).toEqual([]);
    }
  });
});

describe("patches and loading", () => {
  it("never modify the input and refuse dangerous paths", () => {
    const doc = { a: { b: 1 } };
    expect(applyPatches(doc, [{ op: "set", path: "a.c.d", value: 2 }, { op: "remove", path: "a.b" }])).toEqual({ a: { c: { d: 2 } } });
    expect(doc).toEqual({ a: { b: 1 } });
    expect(() => applyPatches(doc, [{ op: "set", path: "__proto__.x", value: 1 }])).toThrow();
    expect(() => applyPatches(doc, [{ op: "remove", path: "x.y" }])).toThrow();
  });

  it("rejects malformed scenarios", () => {
    expect(loadScenario({}).ok).toBe(false);
    // Only a sandbox template may come without a solution and a lesson.
    const unsolved = { ...(structuredClone(LIBRARY[0]) as object), solution: [] };
    expect(loadScenario(unsolved)).toMatchObject({ ok: false, detail: expect.stringContaining("solution") });
    const doc = structuredClone(LIBRARY[0]) as { run: { faults: unknown[] } };
    doc.run.faults = [{ node: "ghost", kind: "down", atUs: 0, untilUs: 1 }];
    expect(loadScenario(doc).ok).toBe(false);
    // An exercise needs a difficulty and known topics, each once; a sandbox template has no difficulty.
    const level = LIBRARY[0] as object, sandbox = LIBRARY.at(-1) as object;
    expect(loadScenario({ ...level, difficulty: undefined })).toMatchObject({ ok: false, detail: expect.stringContaining("difficulty") });
    expect(loadScenario({ ...level, topics: [] }).ok).toBe(false);
    expect(loadScenario({ ...level, topics: ["luck"] }).ok).toBe(false);
    expect(loadScenario({ ...level, topics: ["capacity", "capacity"] })).toMatchObject({ ok: false, detail: expect.stringContaining("twice") });
    expect(loadScenario({ ...sandbox, difficulty: 1 })).toMatchObject({ ok: false, detail: expect.stringContaining("difficulty") });
    expect(loadScenario(sandbox).ok).toBe(true);
  });
});

describe("break point agrees with the library", () => {
  const faultsOf = (id: string) => get(id).scenario.run.faults.map((f) => ({ ...(f.group !== undefined ? { group: f.group } : { node: f.node! }), kind: f.kind, atUs: f.atUs, untilUs: f.untilUs }));
  const breakOf = (id: string) => {
    const { scenario, model } = get(id);
    const r = checkSubmission(scenario, model, scenario.model, { sampleUs: 100_000 });
    return breakPoint(model, r.run!, { faults: faultsOf(id) });
  };

  it("every starting design that fails says where, or at least when, unless only its slowest requests failed it", () => {
    for (const { scenario, model } of loaded.filter((l) => l.scenario.kind !== "sandbox")) {
      const r = checkSubmission(scenario, model, scenario.model, { sampleUs: 100_000 });
      expect(r.pass, scenario.id).toBe(false);
      const bp = breakPoint(model, r.run!, { faults: faultsOf(scenario.id) });
      if (bp?.origin ?? bp?.failingFromUs) continue;
      // Nothing gave way and nothing failed: the run missed only its latency limit.
      expect(r.evaluation!.checks.filter((c) => !c.pass).map((c) => c.code), scenario.id).toEqual(["p99"]);
    }
  });

  it("Heroku: dynos that fill up for a moment, one request at a time, did not give way", () => {
    expect(breakOf("heroku-2013")).toBeNull();
  });

  it("Square: the session store fills up while it is slow, at second 10", () => {
    const bp = breakOf("square-2017");
    expect(bp?.origin).toMatchObject({ node: "store", cause: "saturated", fault: "slow" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(10_000_000);
    expect(bp!.origin!.atUs).toBeLessThan(11_000_000);
  });

  it("GitHub: the sidecar fills up at the peak, then the load balancers and the gateway", () => {
    const bp = breakOf("github-2026");
    expect(bp?.origin).toMatchObject({ node: "sidecar", cause: "saturated" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(10_000_000);
    expect(bp!.origin!.atUs).toBeLessThan(11_000_000);
    expect(bp!.spread[0]?.node).toBe("gateway");
  });

    it("a lost cache: the cache turns calls away, then the database and the API fill up", () => {
    const bp = breakOf("cold-cache");
    expect(bp?.origin).toMatchObject({ node: "cache", cause: "rejecting", fault: "down" });
    expect(bp!.spread.map((e) => e.node)).toEqual(["db", "api"]);
  });

  it("one zone goes dark: the database turns calls away with its zone, then zone A's server fills alone", () => {
    const bp = breakOf("zone-loss");
    expect(bp?.origin).toMatchObject({ node: "db", cause: "rejecting", fault: "down", faultZone: "zone-a" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(15_000_000);
    expect(bp!.spread[0]).toMatchObject({ node: "weba", cause: "saturated" });
    expect(bp!.spread[0]!.atUs).toBeGreaterThanOrEqual(40_000_000);
  });

  it("more connections, fewer answers: the database fills at the peak and never empties; then the API turns calls away", () => {
    const bp = breakOf("too-many-connections");
    expect(bp?.origin).toMatchObject({ node: "db", cause: "saturated" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(10_000_000);
    expect(bp!.origin!.atUs).toBeLessThan(13_000_000);
    expect(bp!.spread[0]).toMatchObject({ node: "api", cause: "rejecting" });
  });

  it("everyone looking for a seat: the database turns queries away as soon as the rush starts", () => {
    const bp = breakOf("read-replicas");
    expect(bp?.origin).toMatchObject({ node: "db", cause: "rejecting" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(10_000_000);
    expect(bp!.origin!.atUs).toBeLessThan(11_000_000);
  });

  it("the invoice that never goes through: the sender fills within seconds; the queue turns invoices away half a minute in", () => {
    const bp = breakOf("poison-message");
    expect(bp?.origin).toMatchObject({ node: "worker", cause: "saturated" });
    expect(bp!.origin!.atUs).toBeLessThan(5_000_000);
    expect(bp!.spread[0]).toMatchObject({ node: "q", cause: "rejecting" });
    expect(bp!.spread[0]!.atUs).toBeGreaterThan(20_000_000);
  });
});

describe("our solution, shown once an exercise is solved", () => {
  it("differs from every exercise's start, and names in Spanish every component it adds", () => {
    for (const l of loaded.filter((x) => x.scenario.kind !== "sandbox")) {
      const ref = loadModel(localizedSolution(l.scenario, "es"));
      if (!ref.ok) throw new Error(l.scenario.id);
      const changes = diffModels(l.model, ref.model);
      expect(changes.length, l.scenario.id).toBeGreaterThan(0);
      for (const c of changes.filter((x) => x.op === "nodeAdded")) expect(l.scenario.text.es.names[c.node], `${l.scenario.id}: ${c.node}`).toBeDefined();
    }
  });

  it("says what changed in words a level can show: level one adds an instance, the queue level puts a queue in between", () => {
    const changes = (id: string) => { const l = get(id); const ref = loadModel(solutionDocument(l.scenario)); if (!ref.ok) throw new Error(id); return diffModels(l.model, ref.model); };
    expect(changes("saturation")).toEqual([{ op: "nodeChanged", node: "api", field: "instances", before: 1, after: 2 }]);
    expect(changes("async-queue").map((c) => `${c.op}:${"field" in c ? c.field : ""}`)).toEqual(["nodeAdded:", "edgeChanged:mode", "edgeChanged:to", "edgeAdded:"]);
  });
});

describe("the diagnosis of a break", () => {
  const faultsOf = (id: string) => get(id).scenario.run.faults.map((f) => ({ ...(f.group !== undefined ? { group: f.group } : { node: f.node! }), kind: f.kind, atUs: f.atUs, untilUs: f.untilUs }));
  const diagnosisOf = (id: string) => {
    const { scenario, model } = get(id);
    const r = checkSubmission(scenario, model, scenario.model, { sampleUs: 100_000 });
    return diagnose(model, r.run!, breakPoint(model, r.run!, { faults: faultsOf(id) }));
  };
  const exercises = loaded.filter((l) => l.scenario.kind !== "sandbox").map((l) => l.scenario.id);

  it("gives every starting design that fills up figures that add up: less served than arrived, and slots that match", () => {
    let said = 0;
    for (const id of exercises) {
      const d = diagnosisOf(id);
      if (!d) continue;
      said++;
      expect(d.servedPerS, id).toBeLessThan(d.inPerS);
      expect(d.servedPerS, id).toBeGreaterThan(0);
      // Every slot was busy: the calls finished each second times how long each held a slot is the slots, give or take.
      if (d.holdMs !== undefined) expect((d.servedPerS * d.holdMs) / 1000 / (d.instances! * d.concurrency!), id).toBeGreaterThan(0.9);
      if (d.waitsOn !== undefined) expect(d.ownMs, id).toBeDefined();
    }
    // All but Heroku and the double charge, where nothing fills up, the lost cache and the lost zone, where what broke
    // was down, and the lost region, where what broke was cut off.
    expect(said).toBe(exercises.length - 5);
    expect(diagnosisOf("heroku-2013")).toBeNull();
    expect(diagnosisOf("double-charge")).toBeNull();
    expect(diagnosisOf("cold-cache")).toBeNull();
    expect(diagnosisOf("zone-loss")).toBeNull();
    expect(diagnosisOf("region-loss")).toBeNull();
  });

  it("more connections, fewer answers: every slot held, each query far slower than alone, less served than a normal day", () => {
    const d = diagnosisOf("too-many-connections")!;
    expect(d).toMatchObject({ node: "db", instances: 1, concurrency: 100 });
    expect(d.holdMs!).toBeGreaterThan(15 * 10);
    expect(d.servedPerS).toBeLessThan(500);
  });

  it("the invoice that never goes through: of what reaches the queue, about half are invoices coming back after failing", () => {
    const d = diagnosisOf("poison-message")!;
    expect(d).toMatchObject({ node: "worker", unit: "messages", queue: "q", instances: 2, concurrency: 10 });
    // About 100 new a second, and as many coming back.
    expect(d.redeliveredPerS!).toBeGreaterThan(80);
    expect(d.inPerS - d.redeliveredPerS!).toBeGreaterThan(90);
    expect(d.inPerS - d.redeliveredPerS!).toBeLessThan(120);
  });

  it("everyone looking for a seat: with one read replica, the reads go to it and the main copy's slots are told apart", () => {
    const { scenario, model } = get("read-replicas");
    const doc = loadModel(applyPatches(scenario.model, [{ op: "set", path: "nodes.db.readReplicas", value: 1 }]));
    if (!doc.ok) throw new Error("model");
    const r = checkSubmission(scenario, model, applyPatches(scenario.model, [{ op: "set", path: "nodes.db.readReplicas", value: 1 }]), { sampleUs: 100_000 });
    const d = diagnose(doc.model, r.run!, breakPoint(doc.model, r.run!))!;
    // The main copy is 1 instance serving 10 at once; the replica is as big, and 9 in 10 of what arrives goes to it.
    expect(d).toMatchObject({ node: "db", instances: 1, concurrency: 10, replicas: 1 });
    expect(d.readsPerS!).toBeCloseTo(0.9 * d.inPerS, 0);
    expect(d.readsPerS!).toBeGreaterThan(1700);
    // What it served is the writes and about what one copy serves of the reads.
    expect(d.servedPerS).toBeGreaterThan(1100);
    expect(d.servedPerS).toBeLessThan(1300);
    // Without replicas there is nothing to tell apart.
    expect(diagnosisOf("read-replicas")).toMatchObject({ node: "db", instances: 1, concurrency: 10 });
    expect(diagnosisOf("read-replicas")!.replicas).toBeUndefined();
  });

  it("level one: more arrives than one API serving ten at a time, 10 ms each, can take", () => {
    const d = diagnosisOf("saturation")!;
    expect(d).toMatchObject({ node: "api", unit: "calls", instances: 1, concurrency: 10 });
    expect(d.inPerS).toBeGreaterThan(1150);
    expect(d.servedPerS).toBeGreaterThan(950);
    expect(d.servedPerS).toBeLessThan(1050);
    expect(d.holdMs).toBeCloseTo(10, 0);
    // It worked as fast as it should, called nothing and was not retried.
    expect(d).not.toHaveProperty("ownMs");
    expect(d).not.toHaveProperty("waitsOn");
    expect(d).not.toHaveProperty("retriesPerS");
  });

  it("the failure-proof checkout: most of what reaches the database is the stock service asking again", () => {
    const d = diagnosisOf("failure-proof-checkout")!;
    expect(d).toMatchObject({ node: "db", retriedBy: "stock" });
    expect(d.retriesPerS!).toBeGreaterThan(d.inPerS / 2);
  });

  it("a retry storm: most of what reaches the database is the API's retries", () => {
    const d = diagnosisOf("retry-storm")!;
    expect(d).toMatchObject({ node: "db", retriedBy: "api" });
    expect(d.retriesPerS!).toBeGreaterThan(d.inPerS / 2);
    expect(d.servedPerS).toBeLessThan(450);
  });

  it("GitHub: each call holds a sidecar slot far longer than its own work, waiting on the token service", () => {
    const d = diagnosisOf("github-2026")!;
    expect(d).toMatchObject({ node: "sidecar", ownMs: 0.5, waitsOn: "tokens" });
    expect(d.holdMs!).toBeGreaterThan(100);
  });

  it("a slow dependency: the API waits on the payment provider, not on its database", () => {
    expect(diagnosisOf("slow-dependency")).toMatchObject({ node: "api", waitsOn: "pay" });
  });

  it("Square: the slow store takes longer than its usual 20 ms, and most calls are retries from the login service", () => {
    const d = diagnosisOf("square-2017")!;
    expect(d).toMatchObject({ node: "store", ownMs: 20, retriedBy: "auth" });
    expect(d).not.toHaveProperty("waitsOn");
    expect(d.retriesPerS!).toBeGreaterThan(d.inPerS / 2);
  });

  it("a backlog: what reaches the queue is more than the worker behind it serves", () => {
    const d = diagnosisOf("endless-backlog")!;
    expect(d).toMatchObject({ node: "worker", unit: "messages", queue: "q" });
    expect(d.inPerS).toBeGreaterThan(1.4 * d.servedPerS);
  });

  it("ties the review to the break: the rules about the component that gave way and its connections", () => {
    const at = (id: string) => {
      const { scenario, model } = get(id);
      const r = checkSubmission(scenario, model, scenario.model, { sampleUs: 100_000 });
      const o = breakPoint(model, r.run!, { faults: faultsOf(id) })!.origin!;
      return findingsAt(model, o.node).map((f) => `${f.code}@${f.node ?? f.edge}`);
    };
    // The call that filled it retries at once.
    expect(at("retry-storm")).toContain("retryWithoutBackoff@e2");
    expect(at("square-2017")).toContain("retryWithoutBackoff@e2");
    // The API waits on an outside service with nothing to cap or cut the calls.
    expect(at("slow-dependency")).toContain("externalWithoutGuard@e3");
    // A worker takes its work from a queue: what the queue hands it is part of why it filled.
    expect(at("endless-backlog")).toContain("backlogGrows@q");
    expect(at("poison-message")).toContain("backlogGrows@q");
    // The shape of the design is left out: it says the same of most components.
    expect(at("saturation")).not.toContain("singlePointOfFailure@api");
  });

  it("sale day: the API retries towards two components, so its retries are not put on the mailer", () => {
    const d = diagnosisOf("sale-day")!;
    expect(d.node).toBe("mailer");
    expect(d).not.toHaveProperty("retriesPerS");
  });
});

describe("the stars of a design that passes", () => {
  const all = LIBRARY.map((d) => loadScenario(d)).flatMap((l) => (l.ok && l.scenario.kind !== "sandbox" ? [l] : []));

  it("give the reference all three in every exercise, and nothing to a sandbox", () => {
    for (const l of all) {
      const ref = loadModel(solutionDocument(l.scenario));
      if (!ref.ok) throw new Error(l.scenario.id);
      const g = gradeDesign(l.scenario, l.model, ref.model)!;
      expect(g.stars, l.scenario.id).toBe(3);
      expect(g.cost, l.scenario.id).toBe(g.reference.cost);
      expect(g.margin, l.scenario.id).toBeGreaterThanOrEqual(1);
    }
    const sandbox = LIBRARY.map((d) => loadScenario(d)).find((l) => l.ok && l.scenario.kind === "sandbox");
    if (!sandbox?.ok) throw new Error("no sandbox");
    expect(gradeDesign(sandbox.scenario, sandbox.model, sandbox.model)).toBeNull();
  });

  it("the failure-proof checkout: more caution in every layer does not save it, nor does giving up on retries; retrying only the carrier does", () => {
    const { scenario, model } = get("failure-proof-checkout");
    const policy = (edge: string, p: Record<string, unknown>): Patch[] => Object.entries(p).map(([k, value]) => ({ op: "set", path: `edges.${edge}.policy.${k}`, value }));
    const passes = (...p: Patch[][]) => { const r = checkSubmission(scenario, model, applyPatches(scenario.model, p.flat())); expect(r.violations).toEqual([]); return r.pass; };
    const inner = ["e2", "e3", "e4"];
    // A longer wait only puts the storm off.
    expect(passes(...inner.map((e) => policy(e, { backoffBaseUs: 1_000_000 })))).toBe(false);
    // One layer less, or one layer alone with its three retries, still keeps the database full.
    expect(passes(policy("e2", { maxRetries: 0 }))).toBe(false);
    expect(passes(policy("e2", { maxRetries: 0 }), policy("e3", { maxRetries: 0 }))).toBe(false);
    // Without any retry the carrier's 4 % is lost.
    expect(passes(...[...inner, "e5"].map((e) => policy(e, { maxRetries: 0 })))).toBe(false);
    // Only the call that fails at random, or a retry next to the database with a cap.
    expect(passes(...inner.map((e) => policy(e, { maxRetries: 0 })))).toBe(true);
    expect(passes(policy("e2", { maxRetries: 0 }), policy("e3", { maxRetries: 0 }), policy("e4", { budgetRatio: 0.1 }))).toBe(true);
  });

  it("where is my order: more replicas or a bigger API do not help; the positions need a queue big enough and a writer fast enough", () => {
    const { scenario, model } = get("where-is-my-order");
    const run = (from: unknown, ...p: Patch[]) => { const r = checkSubmission(scenario, model, applyPatches(from, p)); expect(r.violations, JSON.stringify(p)).toEqual([]); return r; };
    const missed = (r: ReturnType<typeof run>) => r.evaluation!.checks.filter((c) => !c.pass).map((c) => c.code);
    // The AI's recipe, pushed further: the reads were never the load.
    expect(run(scenario.model, { op: "set", path: "nodes.db.readReplicas", value: 12 }).pass).toBe(false);
    const api = run(scenario.model, { op: "set", path: "nodes.pos.instances", value: 10 }, { op: "set", path: "nodes.pos.autoscale.min", value: 10 });
    expect(missed(api)).toEqual(["successRatio", "p99", "rejectedAt"]);
    // Not waiting for the database, with nothing to hold the positions: it turns them away.
    expect(missed(run(scenario.model, { op: "set", path: "edges.e3", value: { id: "e3", from: "pos", to: "db", mode: "async" } }))).toContain("rejectedAt");
    // A queue too small drops positions; a writer too slow leaves them waiting at the end.
    const sol = solutionDocument(scenario);
    expect(missed(run(sol, { op: "set", path: "nodes.q.capacityMessages", value: 500 }))).toEqual(["dropped"]);
    expect(missed(run(sol, { op: "set", path: "nodes.w.concurrency", value: 8 }))).toEqual(["backlog"]);
    // Our solution, and the same with the AI's replicas kept, which cost more and change nothing.
    expect(run(sol).pass).toBe(true);
    const kept = run(sol, { op: "set", path: "nodes.db.readReplicas", value: 3 });
    expect(kept.pass).toBe(true);
  });

  it("take the cost star from a design that buys its way out, and not the margin it bought", () => {
    // Heroku 2013: twice the dynos also pass, at twice the reference's cost, and hold more traffic.
    const l = all.find((x) => x.scenario.id === "heroku-2013")!;
    const heavy = loadModel(solutionDocument(l.scenario));
    if (!heavy.ok) throw new Error("heroku");
    for (const n of Object.values(heavy.model.nodes)) if (n.kind === "service") n.instances *= 2;
    expect(checkSubmission(l.scenario, l.model, heavy.model).pass).toBe(true);
    const g = gradeDesign(l.scenario, l.model, heavy.model)!;
    expect(g.cost).toBeGreaterThan(COST_NEAR * g.reference.cost);
    expect(g).toMatchObject({ costStar: false, marginStar: true, stars: 2 });
  });
});
