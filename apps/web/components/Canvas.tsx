"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { applyNodeChanges, Background, Controls, Handle, MarkerType, Position, ReactFlow, useReactFlow, useUpdateNodeInternals, type Connection, type Edge, type Node, type NodeChange, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { NodeSample } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type Json, type ModelDoc } from "@/lib/doc";

interface CompData extends Record<string, unknown> { node: Json; sample: NodeSample | null; locked: boolean; dim: boolean; vertical: boolean; t: Messages }

function level(u: number): string { return u >= 0.95 ? "hot" : u >= 0.7 ? "warm" : "calm"; }

function Comp({ data, selected }: NodeProps<Node<CompData>>) {
  const { node, sample, locked, dim, vertical, t } = data;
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
  const state = sample ? (finite ? level(Math.max(util, qf > 0.5 ? 1 : 0)) : qf > 0.5 ? "hot" : "calm") : "idle";
  return (
    <div className={`comp ${state}${selected ? " selected" : ""}${node.kind === "source" ? " is-client" : ""}${dim ? " dim" : ""}`}>
      {node.kind !== "source" && <Handle type="target" position={vertical ? Position.Top : Position.Left} />}
      <div className="comp-head"><span className="comp-kind">{t.kinds[kind] ?? node.kind}</span>{instances > 1 && <span className="comp-inst" title={`${t.instances}: ${instances}`}>×{instances}</span>}{typeof node.group === "string" && <span className={`zone-tag z-${zoneLabel(node.group).toLowerCase()}`} title={`${t.zone} ${zoneLabel(node.group)}`}>{zoneLabel(node.group)}</span>}{locked && <span className="lock" title={t.locked}>●</span>}</div>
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
}

export default function Canvas({ doc, positions, samples, locked, selected, t, onMove, onSelect, onConnect, readOnly = false, focus, vertical = false }: Props) {
  // React Flow owns position and measured size; the model owns everything else.
  const [nodes, setNodes] = useState<Node<CompData>[]>([]);
  // `positions` only seeds new nodes; later moves live in React Flow's state. A ref keeps it out of the effect's dependencies.
  const seed = useRef(positions);
  useEffect(() => { seed.current = positions; }, [positions]);
  useEffect(() => {
    setNodes((prev) => {
      const known = new Map(prev.map((n) => [n.id, n]));
      return Object.values(doc.nodes).map((n) => {
        const old = known.get(n.id);
        const data: CompData = { node: n, sample: samples?.[n.id] ?? null, locked: locked.includes(n.id), dim: !!focus?.length && !focus.includes(n.id), vertical, t };
        const isSelected = selected?.type === "node" && selected.id === n.id;
        return old ? { ...old, data, selected: isSelected } : { id: n.id, type: "comp", position: seed.current[n.id] ?? { x: 0, y: 0 }, sourcePosition: vertical ? Position.Bottom : Position.Right, targetPosition: vertical ? Position.Top : Position.Left, data, selected: isSelected };
      });
    });
  }, [doc, samples, locked, selected, t, focus, vertical]);

  const edges = useMemo<Edge[]>(() => Object.values(doc.edges).map((e) => {
    const flowing = samples ? (samples[e.to]?.received ?? 0) > 0 : false;
    return {
      id: e.id, source: e.from, target: e.to, animated: flowing,
      selected: selected?.type === "edge" && selected.id === e.id,
      className: e.mode === "async" ? "edge-async" : "edge-sync",
      markerEnd: { type: MarkerType.ArrowClosed },
    };
  }), [doc, samples, selected]);

  const onNodesChange = (changes: NodeChange[]) => {
    setNodes((ns) => applyNodeChanges(changes, ns) as Node<CompData>[]);
    for (const c of changes) if (c.type === "position" && c.position && c.dragging === false) onMove?.(c.id, c.position.x, c.position.y);
  };

  return (
    <ReactFlow
      nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView minZoom={0.3} maxZoom={1.5}
      onNodesChange={onNodesChange}
      onNodeClick={(_, n) => onSelect?.({ type: "node", id: n.id })}
      onEdgeClick={(_, e) => onSelect?.({ type: "edge", id: e.id })}
      onPaneClick={() => onSelect?.(null)}
      onConnect={(c: Connection) => { if (c.source && c.target && c.source !== c.target) onConnect?.(c.source, c.target); }}
      deleteKeyCode={null} proOptions={{ hideAttribution: false }}
      {...(readOnly ? { nodesDraggable: false, nodesConnectable: false, elementsSelectable: false, panOnDrag: false, zoomOnScroll: false, zoomOnPinch: false, zoomOnDoubleClick: false, preventScrolling: false } : {})}
    >
      <Remeasure ids={Object.keys(doc.nodes)} hasStats={samples !== null} refitOnResize={readOnly} />
      <Background gap={24} />
      {!readOnly && <Controls showInteractive={false} />}
    </ReactFlow>
  );
}
