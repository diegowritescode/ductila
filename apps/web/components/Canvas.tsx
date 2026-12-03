"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { applyNodeChanges, Background, Controls, Handle, MarkerType, Position, ReactFlow, useReactFlow, useUpdateNodeInternals, type Connection, type Edge, type Node, type NodeChange, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { NodeSample } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type Json, type ModelDoc } from "@/lib/doc";

interface CompData extends Record<string, unknown> { node: Json; sample: NodeSample | null; locked: boolean; t: Messages }

function level(u: number): string { return u >= 0.95 ? "hot" : u >= 0.7 ? "warm" : "calm"; }

function Comp({ data, selected }: NodeProps<Node<CompData>>) {
  const { node, sample, locked, t } = data;
  const kind = node.kind as keyof Messages["kinds"];
  const finite = sample !== null && Number.isFinite(sample.servers) && sample.servers > 0;
  const util = finite ? Math.min(1, sample!.busy / sample!.servers) : 0;
  const limit = node.kind === "queue" ? node.capacityMessages : node.queueLimit;
  const qf = sample && limit > 0 ? Math.min(1, sample.queued / limit) : 0;
  const state = sample ? (finite ? level(Math.max(util, qf > 0.5 ? 1 : 0)) : qf > 0.5 ? "hot" : "calm") : "idle";
  return (
    <div className={`comp ${state}${selected ? " selected" : ""}${node.kind === "source" ? " is-client" : ""}`}>
      {node.kind !== "source" && <Handle type="target" position={Position.Left} />}
      <div className="comp-head"><span className="comp-kind">{t.kinds[kind] ?? node.kind}</span>{typeof node.group === "string" && <span className={`zone-tag z-${zoneLabel(node.group).toLowerCase()}`} title={`${t.zone} ${zoneLabel(node.group)}`}>{zoneLabel(node.group)}</span>}{locked && <span className="lock" title={t.locked}>●</span>}</div>
      <div className="comp-name">{node.name}</div>
      {sample && node.kind !== "source" && (
        <div className="comp-stats">
          {finite && <div className="bar"><i style={{ width: `${util * 100}%` }} /><span>{t.util} {Math.round(util * 100)} %</span></div>}
          {limit > 0 && <div className="bar q"><i style={{ width: `${qf * 100}%` }} /><span>{t.queue} {Math.round(sample.queued)}</span></div>}
          <div className="nums">{Math.round(sample.received * 10)} {t.calls}{sample.rejected > 0 ? ` · ${Math.round(sample.rejected * 10)} ${t.rejected}` : ""}</div>
        </div>
      )}
      {sample && node.kind === "source" && <div className="nums">{Math.round(sample.received * 10)} {t.calls}</div>}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { comp: Comp };

/** Component boxes change height when statistics appear; tell React Flow to re-measure their handles. */
function Remeasure({ ids, hasStats }: { ids: string[]; hasStats: boolean }) {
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
  return null;
}

interface Props {
  doc: ModelDoc;
  positions: Record<string, { x: number; y: number }>;
  samples: Record<string, NodeSample> | null;
  locked: string[];
  selected: { type: "node" | "edge"; id: string } | null;
  t: Messages;
  onMove: (id: string, x: number, y: number) => void;
  onSelect: (s: { type: "node" | "edge"; id: string } | null) => void;
  onConnect: (from: string, to: string) => void;
}

export default function Canvas({ doc, positions, samples, locked, selected, t, onMove, onSelect, onConnect }: Props) {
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
        const data: CompData = { node: n, sample: samples?.[n.id] ?? null, locked: locked.includes(n.id), t };
        const isSelected = selected?.type === "node" && selected.id === n.id;
        return old ? { ...old, data, selected: isSelected } : { id: n.id, type: "comp", position: seed.current[n.id] ?? { x: 0, y: 0 }, sourcePosition: Position.Right, targetPosition: Position.Left, data, selected: isSelected };
      });
    });
  }, [doc, samples, locked, selected, t]);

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
    for (const c of changes) if (c.type === "position" && c.position && c.dragging === false) onMove(c.id, c.position.x, c.position.y);
  };

  return (
    <ReactFlow
      nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView minZoom={0.3} maxZoom={1.5}
      onNodesChange={onNodesChange}
      onNodeClick={(_, n) => onSelect({ type: "node", id: n.id })}
      onEdgeClick={(_, e) => onSelect({ type: "edge", id: e.id })}
      onPaneClick={() => onSelect(null)}
      onConnect={(c: Connection) => { if (c.source && c.target && c.source !== c.target) onConnect(c.source, c.target); }}
      deleteKeyCode={null} proOptions={{ hideAttribution: false }}
    >
      <Remeasure ids={Object.keys(doc.nodes)} hasStats={samples !== null} />
      <Background gap={24} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
