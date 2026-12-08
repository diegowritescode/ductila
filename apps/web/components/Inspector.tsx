"use client";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type Json } from "@/lib/doc";
import { ZONELESS_KINDS } from "@strukt/scenarios";

interface FieldProps { id: string; label: string; value: number; step?: number; min?: number; max?: number; disabled?: boolean; onChange: (v: number) => void }

function Num({ id, label, value, step = 1, min = 0, max, disabled, onChange }: FieldProps) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} type="number" value={Number.isFinite(value) ? value : 0} step={step} min={min} max={max} disabled={disabled}
        onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onChange(v); }} />
    </label>
  );
}

const MS = 1000;
const us = (ms: number) => Math.max(0, Math.round(ms * MS));

function PolicyFields({ prefix, policy, disabled, t, set, bulkhead }: { prefix: string; policy: Json; disabled: boolean; t: Messages; set: (p: Json) => void; bulkhead?: boolean }) {
  const p = policy;
  return (
    <>
      <Num id={`${prefix}-timeout`} label={t.timeoutMs} value={(p.timeoutUs ?? 0) / MS} min={1} disabled={disabled} onChange={(v) => set({ ...p, timeoutUs: Math.max(1, us(v)) })} />
      <Num id={`${prefix}-retries`} label={t.maxRetries} value={p.maxRetries ?? 0} max={10} disabled={disabled} onChange={(v) => set({ ...p, maxRetries: Math.min(10, Math.max(0, Math.round(v))) })} />
      <Num id={`${prefix}-backoff`} label={t.backoffMs} value={(p.backoffBaseUs ?? 0) / MS} disabled={disabled} onChange={(v) => set({ ...p, backoffBaseUs: us(v) })} />
      <label className="field check" htmlFor={`${prefix}-jitter`}><input id={`${prefix}-jitter`} type="checkbox" checked={!!p.jitter} disabled={disabled} onChange={(e) => set({ ...p, jitter: e.target.checked })} /><span>{t.jitter}</span></label>
      <Num id={`${prefix}-budget`} label={t.budget} value={p.budgetRatio ?? 0} step={0.05} max={1} disabled={disabled} onChange={(v) => set({ ...p, budgetRatio: Math.min(1, Math.max(0, v)) })} />
      <label className="field check" htmlFor={`${prefix}-breaker`}><input id={`${prefix}-breaker`} type="checkbox" checked={!!p.breaker} disabled={disabled}
        onChange={(e) => { const { breaker: _drop, ...rest } = p; void _drop; set(e.target.checked ? { ...rest, breaker: { failureThreshold: 5, openUs: 2000 * MS } } : rest); }} /><span>{t.breaker}</span></label>
      {p.breaker && (
        <>
          <Num id={`${prefix}-brf`} label={t.breakerFails} value={p.breaker.failureThreshold} min={1} disabled={disabled} onChange={(v) => set({ ...p, breaker: { ...p.breaker, failureThreshold: Math.max(1, Math.round(v)) } })} />
          <Num id={`${prefix}-bro`} label={t.breakerOpenMs} value={p.breaker.openUs / MS} min={1} disabled={disabled} onChange={(v) => set({ ...p, breaker: { ...p.breaker, openUs: Math.max(1, us(v)) } })} />
        </>
      )}
      {bulkhead && (
        <Num id={`${prefix}-bulkhead`} label={t.maxConcurrent} value={p.maxConcurrent ?? 0} disabled={disabled} onChange={(v) => {
          const { maxConcurrent: _drop, ...rest } = p; void _drop;
          const limit = Math.max(0, Math.round(v));
          set(limit > 0 ? { ...rest, maxConcurrent: limit } : rest);
        }} />
      )}
    </>
  );
}

interface Props {
  node: Json | null;
  edge: Json | null;
  edgeFromKind: string | null;
  locked: boolean;
  /** Sandbox: the client's traffic can be edited too. In a level the traffic is the problem. */
  traffic?: boolean;
  /**
   * Where a component can be placed, so that a fault can hit a whole zone: in a sandbox any of three zones or none;
   * in a level whose zones go down (`inZones`), one of its own zones, and only for what does work.
   */
  zones?: { options: string[]; required: boolean } | null;
  t: Messages;
  onNode: (n: Json) => void;
  onEdge: (e: Json) => void;
  onRemove: () => void;
}

const MAX_PHASES = 6;
const MAX_RPS = 5000;

/** How much traffic the client sends, and when it changes. */
function Traffic({ node, t, onNode }: { node: Json; t: Messages; onNode: (n: Json) => void }) {
  const phases = node.phases as { fromUs: number; rps: number }[];
  const set = (i: number, p: { fromUs: number; rps: number }) => onNode({ ...node, phases: phases.map((old, k) => (k === i ? p : old)) });
  return (
    <>
      <h4>{t.trafficTitle}</h4>
      {phases.map((p, i) => (
        <div className="phase" key={i}>
          <Num id={`phase-${i}-from`} label={t.phaseFrom} value={p.fromUs / 1_000_000} disabled={i === 0} onChange={(v) => set(i, { ...p, fromUs: Math.max(0, Math.round(v * 1_000_000)) })} />
          <Num id={`phase-${i}-rps`} label={t.phaseRps} value={p.rps} max={MAX_RPS} onChange={(v) => set(i, { ...p, rps: Math.min(MAX_RPS, Math.max(0, v)) })} />
          {i > 0 && <button type="button" className="danger" aria-label={t.removePhase} title={t.removePhase} onClick={() => onNode({ ...node, phases: phases.filter((_, k) => k !== i) })}>×</button>}
        </div>
      ))}
      {phases.length < MAX_PHASES && <button type="button" onClick={() => { const last = phases[phases.length - 1]!; onNode({ ...node, phases: [...phases, { fromUs: last.fromUs + 10_000_000, rps: last.rps }] }); }}>{t.addPhase}</button>}
    </>
  );
}

export default function Inspector({ node, edge, edgeFromKind, locked, traffic, zones, t, onNode, onEdge, onRemove }: Props) {
  if (!node && !edge) return <p className="muted">{t.selectHint}</p>;

  if (edge) {
    const fromQueue = edgeFromKind === "queue";
    const fromSource = edgeFromKind === "source";
    const fromBalancer = edgeFromKind === "loadBalancer";
    const sync = edge.mode === "sync";
    const flag = (key: string, on: boolean) => { const { [key]: _drop, ...rest } = edge; void _drop; onEdge(on ? { ...rest, [key]: true } : rest); };
    return (
      <div className="inspector">
        <h3>{t.edge}: {edge.from} → {edge.to}</h3>
        {!fromQueue && !fromSource && (
          <label className="field" htmlFor="edge-mode"><span>{t.mode}</span>
            <select id="edge-mode" value={edge.mode} onChange={(e) => {
              if (e.target.value === "async") { const { policy: _drop, ...rest } = edge; void _drop; onEdge({ ...rest, mode: "async" }); }
              else onEdge({ ...edge, mode: "sync", policy: edge.policy ?? { timeoutUs: 1000 * MS } });
            }}>
              <option value="sync">{t.sync}</option><option value="async">{t.async}</option>
            </select>
          </label>
        )}
        {sync && !fromSource && !fromQueue && <PolicyFields prefix="edge" bulkhead policy={edge.policy ?? { timeoutUs: 1000 * MS }} disabled={false} t={t} set={(p) => onEdge({ ...edge, policy: p })} />}
        {!fromQueue && !fromSource && <Num id="edge-share" label={t.callShare} value={edge.probability ?? 1} step={0.05} min={0.01} max={1} onChange={(v) => onEdge({ ...edge, probability: Math.min(1, Math.max(0.01, v)) })} />}
        {/* A client has no answer of its own and a balancer only forwards: neither can go on without the call. */}
        {sync && !fromSource && !fromQueue && !fromBalancer && <label className="field check" htmlFor="edge-optional"><input id="edge-optional" type="checkbox" checked={!!edge.optional} onChange={(e) => flag("optional", e.target.checked)} /><span>{t.optionalCall}</span></label>}
        <label className="field check" htmlFor="edge-key"><input id="edge-key" type="checkbox" checked={!!edge.idempotencyKey} onChange={(e) => flag("idempotencyKey", e.target.checked)} /><span>{t.idempotencyKey}</span></label>
        {!fromQueue && <Num id="edge-latency" label={t.networkMs} value={(edge.latencyUs ?? 0) / MS} step={0.5} onChange={(v) => { const { latencyUs: _drop, ...rest } = edge; void _drop; const latencyUs = us(v); onEdge(latencyUs > 0 ? { ...rest, latencyUs } : rest); }} />}
        <button type="button" className="danger" onClick={onRemove}>{t.remove}</button>
      </div>
    );
  }

  const n = node!;
  const hasCapacity = "instances" in n;
  const svc = n.service as Json | undefined;
  return (
    <div className="inspector">
      <h3>{t.kinds[n.kind as keyof Messages["kinds"]] ?? n.kind}: {n.name}</h3>
      {locked && <p className="muted">{t.locked}</p>}
      <label className="field" htmlFor="node-name"><span>{t.name}</span><input id="node-name" type="text" value={n.name} maxLength={60} disabled={locked} onChange={(e) => onNode({ ...n, name: e.target.value })} /></label>
      {zones && !(zones.required ? ZONELESS_KINDS : ["source"]).includes(n.kind) && (
        <label className="field wide" htmlFor="node-zone"><span>{t.zone}</span>
          <select id="node-zone" value={n.group ?? ""} disabled={locked} onChange={(e) => {
            const { group: _drop, ...rest } = n; void _drop;
            onNode(e.target.value ? { ...rest, group: e.target.value } : rest);
          }}>
            {/* In a level with zones, a component in none is refused: the empty choice only asks for one. */}
            {zones.required ? (n.group === undefined && <option value="" disabled>{t.pickZone}</option>) : <option value="">{t.noZone}</option>}
            {zones.options.map((z) => <option key={z} value={z}>{t.zone} {zoneLabel(z)}</option>)}
            {typeof n.group === "string" && !zones.options.includes(n.group) && <option value={n.group}>{t.zone} {zoneLabel(n.group)}</option>}
          </select>
        </label>
      )}
      {hasCapacity && (
        <>
          <Num id="node-inst" label={t.instances} value={n.instances} min={1} disabled={locked} onChange={(v) => onNode({ ...n, instances: Math.max(1, Math.round(v)) })} />
          <Num id="node-conc" label={t.concurrency} value={n.concurrency} min={1} disabled={locked} onChange={(v) => onNode({ ...n, concurrency: Math.max(1, Math.round(v)) })} />
          <Num id="node-q" label={t.queueLimit} value={n.queueLimit} disabled={locked} onChange={(v) => onNode({ ...n, queueLimit: Math.max(0, Math.round(v)) })} />
        </>
      )}
      {svc && <Num id="node-svc" label={t.serviceMs} value={svc.meanUs / MS} step={0.5} min={0.001} disabled={locked} onChange={(v) => onNode({ ...n, service: { ...svc, meanUs: Math.max(1, us(v)) } })} />}
      {n.kind === "database" && (
        <>
          <Num id="node-replicas" label={t.readReplicas} value={n.readReplicas ?? 0} max={64} disabled={locked} onChange={(v) => onNode({ ...n, readReplicas: Math.min(64, Math.max(0, Math.round(v))) })} />
          {(n.readReplicas ?? 0) > 0 && <Num id="node-readratio" label={t.readRatio} value={n.readRatio ?? 0.8} step={0.05} max={1} disabled={locked} onChange={(v) => onNode({ ...n, readRatio: Math.min(1, Math.max(0, v)) })} />}
          <Num id="node-connlimit" label={t.connectionLimit} value={n.connectionLimit ?? 0} disabled={locked} onChange={(v) => {
            const { connectionLimit: _drop, ...rest } = n; void _drop;
            const limit = Math.max(0, Math.round(v));
            onNode(limit > 0 ? { ...rest, connectionLimit: limit } : rest);
          }} />
        </>
      )}
      {n.kind === "database" && <Num id="node-contention" label={t.contention} value={n.contention ?? 0} step={0.01} max={1} disabled={locked} onChange={(v) => onNode({ ...n, contention: Math.min(1, Math.max(0, v)) })} />}
      {n.kind === "database" && <Num id="node-coherency" label={t.coherency} value={n.coherency ?? 0} step={0.001} max={1} disabled={locked} onChange={(v) => onNode({ ...n, coherency: Math.min(1, Math.max(0, v)) })} />}
      {n.kind === "loadBalancer" && (
        <>
          <label className="field wide" htmlFor="node-algo"><span>{t.algorithm}</span>
            <select id="node-algo" value={n.algorithm} disabled={locked} onChange={(e) => onNode({ ...n, algorithm: e.target.value })}>
              <option value="roundRobin">{t.roundRobin}</option><option value="leastConnections">{t.leastConnections}</option><option value="random">{t.random}</option>
            </select>
          </label>
          <Num id="node-health" label={t.healthCheckMs} value={(n.healthCheckUs ?? 0) / MS} step={100} disabled={locked} onChange={(v) => {
            const { healthCheckUs: _drop, ...rest } = n; void _drop;
            const every = us(v);
            onNode(every > 0 ? { ...rest, healthCheckUs: every } : rest);
          }} />
        </>
      )}
      {["service", "worker", "database", "external"].includes(n.kind) && (
        <label className="field check" htmlFor="node-effect"><input id="node-effect" type="checkbox" checked={!!n.sideEffect} disabled={locked}
          onChange={(e) => { const { sideEffect: _drop, ...rest } = n; void _drop; onNode(e.target.checked ? { ...rest, sideEffect: true } : rest); }} /><span>{t.sideEffect}</span></label>
      )}
      {(n.kind === "service" || n.kind === "worker") && (
        <>
          <label className="field check" htmlFor="node-pause"><input id="node-pause" type="checkbox" checked={!!n.pause} disabled={locked}
            onChange={(e) => { const { pause: _drop, ...rest } = n; void _drop; onNode(e.target.checked ? { ...rest, pause: { everyUs: 10_000 * MS, forUs: 200 * MS } } : rest); }} /><span>{t.pause}</span></label>
          {n.pause && (
            <>
              <Num id="node-pause-every" label={t.pauseEveryS} value={n.pause.everyUs / 1_000_000} step={0.5} min={0.001} disabled={locked} onChange={(v) => {
                // A pause is always shorter than the time between pauses.
                const everyUs = Math.max(2, Math.round(v * 1_000_000));
                onNode({ ...n, pause: { everyUs, forUs: Math.min(n.pause.forUs, everyUs - 1) } });
              }} />
              <Num id="node-pause-for" label={t.pauseForMs} value={n.pause.forUs / MS} min={0.001} disabled={locked} onChange={(v) => onNode({ ...n, pause: { ...n.pause, forUs: Math.min(n.pause.everyUs - 1, Math.max(1, us(v))) } })} />
            </>
          )}
        </>
      )}
      {n.kind === "service" && (
        <>
          <label className="field check" htmlFor="node-as"><input id="node-as" type="checkbox" checked={!!n.autoscale} disabled={locked}
            onChange={(e) => { const { autoscale: _drop, ...rest } = n; void _drop; onNode(e.target.checked ? { ...rest, autoscale: { min: n.instances, max: Math.max(n.instances, n.instances * 3), targetUtilization: 0.7, provisionUs: 5_000_000 } } : rest); }} /><span>{t.autoscale}</span></label>
          {n.autoscale && (
            <>
              <Num id="node-asmin" label={t.asMin} value={n.autoscale.min} min={1} disabled={locked} onChange={(v) => {
                // A service starts with at least its minimum, and the maximum is never below it.
                const min = Math.max(1, Math.round(v));
                onNode({ ...n, instances: Math.max(n.instances, min), autoscale: { ...n.autoscale, min, max: Math.max(n.autoscale.max, min) } });
              }} />
              <Num id="node-asmax" label={t.asMax} value={n.autoscale.max} min={1} disabled={locked} onChange={(v) => onNode({ ...n, autoscale: { ...n.autoscale, max: Math.max(1, Math.round(v)) } })} />
              <Num id="node-astgt" label={t.asTarget} value={n.autoscale.targetUtilization} step={0.05} min={0.05} max={1} disabled={locked} onChange={(v) => onNode({ ...n, autoscale: { ...n.autoscale, targetUtilization: Math.min(1, Math.max(0.05, v)) } })} />
              <Num id="node-asprov" label={t.asProvision} value={n.autoscale.provisionUs / 1_000_000} disabled={locked} onChange={(v) => onNode({ ...n, autoscale: { ...n.autoscale, provisionUs: Math.max(0, Math.round(v * 1_000_000)) } })} />
            </>
          )}
        </>
      )}
      {n.kind === "gateway" && <Num id="node-rl" label={t.rateLimit} value={n.rateLimitRps ?? 0} disabled={locked} onChange={(v) => { const { rateLimitRps: _drop, ...rest } = n; void _drop; onNode(v > 0 ? { ...rest, rateLimitRps: v } : rest); }} />}
      {n.kind === "cdn" && <Num id="node-hit" label={t.hitRatio} value={n.hitRatio} step={0.05} max={1} disabled={locked} onChange={(v) => onNode({ ...n, hitRatio: Math.min(1, Math.max(0, v)) })} />}
      {n.kind === "cache" && (
        <>
          <Num id="node-chit" label={t.hitRatio} value={n.steadyHitRatio} step={0.05} max={1} disabled={locked} onChange={(v) => onNode({ ...n, steadyHitRatio: Math.min(1, Math.max(0, v)) })} />
          <Num id="node-warm" label={t.warmupS} value={(n.warmupUs ?? 0) / 1_000_000} disabled={locked} onChange={(v) => onNode({ ...n, warmupUs: Math.max(0, Math.round(v * 1_000_000)) })} />
        </>
      )}
      {n.kind === "queue" && (
        <>
          <Num id="node-deliveries" label={t.maxDeliveries} value={n.maxDeliveries ?? 1} min={1} max={100} disabled={locked} onChange={(v) => onNode({ ...n, maxDeliveries: Math.min(100, Math.max(1, Math.round(v))) })} />
          <Num id="node-poison" label={t.poisonRatio} value={n.poisonRatio ?? 0} step={0.01} max={1} disabled={locked} onChange={(v) => onNode({ ...n, poisonRatio: Math.min(1, Math.max(0, v)) })} />
        </>
      )}
      {n.kind === "queue" && <Num id="node-cap" label={t.capacityMessages} value={n.capacityMessages} min={1} disabled={locked} onChange={(v) => onNode({ ...n, capacityMessages: Math.max(1, Math.round(v)) })} />}
      {n.kind === "source" && traffic && !locked && <Traffic node={n} t={t} onNode={onNode} />}
      {n.kind === "source" && (<><h4>{t.clientPolicy}</h4><PolicyFields prefix="client" policy={n.policy} disabled={locked} t={t} set={(p) => onNode({ ...n, policy: p })} /></>)}
      {n.kind !== "source" && !locked && <button type="button" className="danger" onClick={onRemove}>{t.remove}</button>}
    </div>
  );
}
