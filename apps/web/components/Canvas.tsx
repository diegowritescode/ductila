"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { applyNodeChanges, Background, BaseEdge, Controls, getBezierPath, Handle, MarkerType, Position, ReactFlow, useReactFlow, useUpdateNodeInternals, type Connection, type Edge, type EdgeProps, type Node, type NodeChange, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { NodeSample } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type Json, type ModelDoc } from "@/lib/doc";
import type { Fracture } from "@/lib/useBreakPoint";

/** Where a component stands in the break on screen: where it started, or reached by the cascade. */
type Broken = "origin" | "reached" | null;

interface CompData extends Record<string, unknown> { node: Json; sample: NodeSample | null; locked: boolean; dim: boolean; vertical: boolean; broken: Broken; off: boolean; t: Messages }

function level(u: number): string { return u >= 0.95 ? "hot" : u >= 0.7 ? "warm" : "calm"; }

function Comp({ data, selected }: NodeProps<Node<CompData>>) {
  const { node, sample, locked, dim, vertical, broken, off, t } = data;
  const kind = node.kind as keyof Messages["kinds"];
  const finite = sample !== null && Number.isFinite(sample.servers) && sample.servers > 0;
  const util = finite ? Math.min(1, sample!.busy / sample!.servers) : 0;
  const limit = node.kind === "queue" ? node.capacityMessages : node.queueLimit;
  const qf = sample && limit > 0 ? Math.min(1, sample.queued / limit) : 0;
  // The number of instances, on the box. An autoscaled component changes it during the run: its box
  // shows how many are up at that moment, and nothing before a run.
  const instances = typeof node.instances !== "number" ? 1
    : !node.autoscale ? node.instances
    : finite && typeof node.concurrency === "number" ? Math.round(sample!.servers / node.concurrency) : 1;
  // A database's read replicas, each as big as it: on the box too, since they change what it serves.
  const replicas = node.kind === "database" && typeof node.readReplicas === "number" ? node.readReplicas : 0;
  const state = sample ? (finite ? level(Math.max(util, qf > 0.5 ? 1 : 0)) : qf > 0.5 ? "hot" : "calm") : "idle";
  return (
    <div className={`comp ${state}${selected ? " selected" : ""}${node.kind === "source" ? " is-client" : ""}${dim ? " dim" : ""}${broken ? ` break-${broken}` : ""}${off ? " off" : ""}`}>
      {node.kind !== "source" && <Handle type="target" position={vertical ? Position.Top : Position.Left} />}
      <div className="comp-head"><span className="comp-kind">{t.kinds[kind] ?? node.kind}</span>{instances > 1 && <span className="comp-inst" title={`${t.instances}: ${instances}`}>×{instances}</span>}{replicas > 0 && <span className="comp-inst" title={`${t.readReplicas}: ${replicas}`}>{t.replicasTag(replicas)}</span>}{node.sideEffect === true && <span className="comp-inst" title={t.sideEffect}>{t.effectTag}</span>}{typeof node.healthCheckUs === "number" && node.healthCheckUs > 0 && <span className="comp-inst" title={t.healthCheckMs}>{t.healthTag}</span>}{typeof node.group === "string" && <span className={`zone-tag z-${zoneLabel(node.group).toLowerCase()}`} title={`${t.zone} ${zoneLabel(node.group)}`}>{zoneLabel(node.group)}</span>}{locked && <span className="lock" title={t.locked}>●</span>}{off && <span className="off-tag">{t.off}</span>}</div>
      <div className="comp-name">{node.name}</div>
      {sample && node.kind !== "source" && (
        <div className="comp-stats">
          {finite && <div className="bar"><i style={{ width: `${util * 100}%` }} /><span>{t.util} {Math.round(util * 100)} %</span></div>}
          {limit > 0 && <div className="bar q"><i style={{ width: `${qf * 100}%` }} /><span>{t.queue} {Math.round(sample.queued)}</span></div>}
          <div className="nums">{Math.round(sample.received * 10)} {t.calls}{sample.rejected > 0 ? ` · ${Math.round(sample.rejected * 10)} ${t.rejected}` : ""}</div>
        </div>
      )}
      {sample && node.kind === "source" && <div className="nums">{Math.round(sample.received * 10)} {t.calls}</div>}
      <Handle type="source" position={vertical ? Position.Bottom : Position.Right} />
    </div>
  );
}

const nodeTypes = { comp: Comp };

/**
 * A connection between two components that broke (06, section 5): drawn as any other, with a red wave that
 * runs once from the one that broke first to the other, then stays red. `back`: the wave runs against the
 * arrow, from the component called to its caller.
 */
function BreakEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, style, data }: EdgeProps<Edge<{ wave: "fwd" | "back" | null }>>) {
  const [path] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  return (
    <>
      <BaseEdge id={id} path={path} {...(markerEnd ? { markerEnd } : {})} {...(style ? { style } : {})} />
      {data?.wave && <path className={`edge-wave wave-${data.wave}`} d={path} pathLength={1} />}
    </>
  );
}

const edgeTypes = { break: BreakEdge };

/** While `id` is set the view centres on that component, closer; when it clears, the whole design is fitted again. */
function LookAt({ id }: { id: string | null }) {
  const rf = useReactFlow();
  const looked = useRef(false);
  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;
    if (id) {
      const n = rf.getNode(id);
      if (!n) return;
      looked.current = true;
      void rf.setCenter(n.position.x + (n.measured?.width ?? 190) / 2, n.position.y + (n.measured?.height ?? 80) / 2, { zoom: 1.25, duration });
    } else if (looked.current) {
      looked.current = false;
      void rf.fitView({ duration });
    }
  }, [id, rf]);
  return null;
}

/** Component boxes change height when statistics appear; tell React Flow to re-measure their handles. */
function Remeasure({ ids, hasStats, refitOnResize }: { ids: string[]; hasStats: boolean; refitOnResize: boolean }) {
  const update = useUpdateNodeInternals();
  const flow = useReactFlow();
  const key = ids.join("|");
  useEffect(() => {
    // Ids never contain "|", so the joined key carries the same list and changes only when the list does.
    const raf = requestAnimationFrame(() => update(key === "" ? [] : key.split("|")));
    return () => cancelAnimationFrame(raf);
  }, [key, hasStats, update]);
  // Keep every component in view when one is added or removed.
  useEffect(() => {
    const timer = setTimeout(() => { void flow.fitView({ padding: 0.15, duration: 200 }); }, 60);
    return () => clearTimeout(timer);
  }, [key, flow]);
  // A diagram nobody pans or zooms follows the size of its frame: a phone turned sideways, a window resized.
  useEffect(() => {
    if (!refitOnResize) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refit = () => { clearTimeout(timer); timer = setTimeout(() => { void flow.fitView({ padding: 0.15 }); }, 120); };
    window.addEventListener("resize", refit);
    return () => { clearTimeout(timer); window.removeEventListener("resize", refit); };
  }, [refitOnResize, flow]);
  // The numbers make every box taller: such a diagram fits again when they appear or go, or the last box in a
  // column falls out of the frame. The editor keeps the view the player chose.
  useEffect(() => {
    if (!refitOnResize) return;
    const timer = setTimeout(() => { void flow.fitView({ padding: 0.15 }); }, 60);
    return () => clearTimeout(timer);
  }, [hasStats, refitOnResize, flow]);
  return null;
}

interface Props {
  doc: ModelDoc;
  positions: Record<string, { x: number; y: number }>;
  samples: Record<string, NodeSample> | null;
  locked: string[];
  selected: { type: "node" | "edge"; id: string } | null;
  t: Messages;
  onMove?: (id: string, x: number, y: number) => void;
  onSelect?: (s: { type: "node" | "edge"; id: string } | null) => void;
  onConnect?: (from: string, to: string) => void;
  /** A diagram to look at, as in a lesson: nothing moves, connects or is selected, and the page scrolls over it. */
  readOnly?: boolean;
  /** The components to stand out; the rest are dimmed. Empty or absent: none is dimmed. */
  focus?: string[];
  /** Calls flow down instead of right: for a narrow screen. Read once, when the canvas mounts. */
  vertical?: boolean;
  /** Where the run broke, shown from the moment each part broke up to `nowUs`, the time on screen. */
  fracture?: Fracture | null;
  nowUs?: number;
  /** A component to centre on, as the replay of the break does; null fits the whole design again. */
  lookAt?: string | null;
  /** The components a fault has taken down at the time on screen, as when their zone goes dark. */
  off?: string[];
}

/** No component down: one array for every render, so the effect that builds the boxes does not run again for nothing. */
const NONE: string[] = [];

/** What a call carries that its line does not show: optional, an idempotency key, network time (engine 0.10.0). */
function edgeTags(e: Record<string, unknown>, t: Messages): string {
  return [
    e.optional === true ? t.optionalTag : "",
    e.idempotencyKey === true ? t.keyTag : "",
    typeof e.latencyUs === "number" && e.latencyUs > 0 ? t.latencyTag(Math.round(e.latencyUs / 1000)) : "",
  ].filter(Boolean).join(" · ");
}

export default function Canvas({ doc, positions, samples, locked, selected, t, onMove, onSelect, onConnect, readOnly = false, focus, vertical = false, fracture = null, nowUs = 0, lookAt = null, off = NONE }: Props) {
  // React Flow owns position and measured size; the model owns everything else.
  const [nodes, setNodes] = useState<Node<CompData>[]>([]);
  // `positions` only seeds new nodes; later moves live in React Flow's state. A ref keeps it out of the effect's dependencies.
  const seed = useRef(positions);
  useEffect(() => { seed.current = positions; }, [positions]);
  // When each part broke, if it has by the time on screen.
  const brokenAt = useMemo(() => {
    const at = new Map<string, number>();
    if (!fracture) return at;
    for (const e of [fracture.origin, ...fracture.spread]) if (e.atUs <= nowUs && !at.has(e.node)) at.set(e.node, e.atUs);
    return at;
  }, [fracture, nowUs]);
  useEffect(() => {
    const brokenOf = (id: string): Broken => (!brokenAt.has(id) ? null : fracture?.origin.node === id ? "origin" : "reached");
    setNodes((prev) => {
      const known = new Map(prev.map((n) => [n.id, n]));
      return Object.values(doc.nodes).map((n) => {
        const old = known.get(n.id);
        const data: CompData = { node: n, sample: samples?.[n.id] ?? null, locked: locked.includes(n.id), dim: !!focus?.length && !focus.includes(n.id), vertical, broken: brokenOf(n.id), off: off.includes(n.id), t };
        const isSelected = selected?.type === "node" && selected.id === n.id;
        return old ? { ...old, data, selected: isSelected } : { id: n.id, type: "comp", position: seed.current[n.id] ?? { x: 0, y: 0 }, sourcePosition: vertical ? Position.Bottom : Position.Right, targetPosition: vertical ? Position.Top : Position.Left, data, selected: isSelected };
      });
    });
  }, [doc, samples, locked, selected, t, focus, vertical, brokenAt, fracture, off]);

  const edges = useMemo<Edge[]>(() => Object.values(doc.edges).map((e) => {
    const flowing = samples ? (samples[e.to]?.received ?? 0) > 0 : false;
    const from = brokenAt.get(String(e.from)), to = brokenAt.get(String(e.to));
    // Both ends broke by now: the wave runs from the one that broke first. Only then does the edge change type.
    const wave = from === undefined || to === undefined ? null : to <= from ? "back" as const : "fwd" as const;
    return {
      id: e.id, source: e.from, target: e.to, animated: flowing && !wave,
      selected: selected?.type === "edge" && selected.id === e.id,
      className: `${e.mode === "async" ? "edge-async" : "edge-sync"}${e.optional === true ? " edge-optional" : ""}${wave ? " edge-broken" : ""}`,
      markerEnd: { type: MarkerType.ArrowClosed },
      // What the call carries that the line does not show: optional, an idempotency key, network time.
      ...(edgeTags(e, t) ? { label: edgeTags(e, t) } : {}),
      ...(wave ? { type: "break", data: { wave } } : {}),
    };
  }), [doc, samples, selected, brokenAt, t]);

  const onNodesChange = (changes: NodeChange[]) => {
    setNodes((ns) => applyNodeChanges(changes, ns) as Node<CompData>[]);
    for (const c of changes) if (c.type === "position" && c.position && c.dragging === false) onMove?.(c.id, c.position.x, c.position.y);
  };

  return (
    <ReactFlow
      nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView minZoom={0.3} maxZoom={1.5}
      onNodesChange={onNodesChange}
      onNodeClick={(_, n) => onSelect?.({ type: "node", id: n.id })}
      onEdgeClick={(_, e) => onSelect?.({ type: "edge", id: e.id })}
      onPaneClick={() => onSelect?.(null)}
      onConnect={(c: Connection) => { if (c.source && c.target && c.source !== c.target) onConnect?.(c.source, c.target); }}
      deleteKeyCode={null} proOptions={{ hideAttribution: false }}
      {...(readOnly ? { nodesDraggable: false, nodesConnectable: false, elementsSelectable: false, panOnDrag: false, zoomOnScroll: false, zoomOnPinch: false, zoomOnDoubleClick: false, preventScrolling: false } : {})}
    >
      <Remeasure ids={Object.keys(doc.nodes)} hasStats={samples !== null} refitOnResize={readOnly} />
      <LookAt id={lookAt} />
      <Background gap={24} />
      {!readOnly && <Controls showInteractive={false} />}
    </ReactFlow>
  );
}
