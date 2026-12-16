"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import LockIcon from "@/components/LockIcon";
import { site } from "@/lib/site-text";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ENGINE_VERSION, type NodeSample } from "@strukt/engine";
import { localizedModel, localizedSolution, withFaults, type Scenario, type ScenarioFault } from "@strukt/scenarios";
import { autoLayout, downAt, freshId, NODE_KINDS, template, ZONES, zoneId, zoneLabel, type Json, type ModelDoc } from "@/lib/doc";
import { messages, type Locale } from "@/lib/i18n";
import { decodeReplay, encodeReplay, makeReplay } from "@strukt/replay";
import { loadModel } from "@strukt/model";
import { surplus } from "@strukt/report";
import { useSim } from "@/lib/useSim";
import { useUndoable } from "@/lib/useUndoable";
import { useTimeline } from "@/lib/useTimeline";
import { useNarrow } from "@/lib/useNarrow";
import { encoreTicks, useBreakPoint, useBreakReview, useDiagnosis } from "@/lib/useBreakPoint";
import { caseRead, markCaseRead } from "@/lib/cases";
import { useBackend } from "@/lib/backend";
import { track } from "@/lib/consent";
import { useProgress } from "@/lib/progress";
import { useAttempts, type Attempt, type AttemptOutcome, type Prediction } from "@/lib/attempts";
import { cameFromOutside, sendRefStepOnce } from "@/lib/refs";
import { useSession } from "@/lib/session";
import BackLink from "./BackLink";
import CaseView from "./CaseView";
import Compare from "./Compare";
import OurSolution from "./OurSolution";
import HowFar from "./HowFar";
import Faults from "./Faults";
import Findings from "./Findings";
import Inspector from "./Inspector";
import LevelGuide, { starsFor, type GuidePhase } from "./LevelGuide";
import { BreakNote, Chart, NodeTotals, SpareNote, Verdict } from "./Results";
import Attempts from "./Attempts";
import SaveCard from "./SaveCard";
import { hasWebGL, useViewPref } from "@/lib/view-pref";

const Canvas = dynamic(() => import("./Canvas"), { ssr: false });
const IsoView = dynamic(() => import("./IsoView"), { ssr: false });

type Selection = { type: "node" | "edge"; id: string } | null;
type Point = { x: number; y: number };

/*
 * On a phone the diagram is drawn as a column, so the boxes stay big enough to read: a design's depth goes down and
 * its siblings go across. Only what is drawn turns; the design keeps its own positions, so a file exported on a
 * phone opens the same on a computer. The factors keep the boxes apart (190 px wide; a step of 250 across becomes
 * 175 down, a step of 170 down becomes 221 across).
 */
const toColumn = (p: Point): Point => ({ x: Math.round(p.y * 1.3), y: Math.round(p.x * 0.7) });
const fromColumn = (p: Point): Point => ({ x: Math.round(p.y / 0.7), y: Math.round(p.x / 1.3) });
/** A design laid out wider than tall is the one that turns. Heroku's, already a column, stays as it is. */
function wide(ps: Record<string, Point>): boolean {
  const xs = Object.values(ps).map((p) => p.x), ys = Object.values(ps).map((p) => p.y);
  return xs.length > 1 && Math.max(...xs) - Math.min(...xs) > Math.max(...ys) - Math.min(...ys);
}

/** The page code that shows a shared run with the embeddable player (ADR-017). */
function embedSnippet(link: string, locale: string): string {
  const url = new URL(link);
  const stored = /\/r\/([A-Za-z0-9]{6,20})$/.exec(url.pathname);
  const what = stored ? `replay="${stored[1]}"` : `data="${url.hash.slice(1)}"`;
  return `<script src="${url.origin}/player.js" async></script>\n<ductila-player ${what} lang="${locale}"></ductila-player>`;
}

/** The level after this one, for the guide's "Next" button. */
/** A step of the path linked from a level; `locked` when it opens with an account and nobody is signed in (H104). */
export interface NextLevel { href: string; label: string; title: string; locked?: boolean }

/**
 * The E-12 study's level (ADR-025): it starts from the level's own design, saves and measures nothing, and
 * ends, solved or not, by handing over the last design run with what it took.
 */
export interface LevelStudy {
  continueLabel: string; giveUpLabel: string;
  onEnd: (r: { design: ModelDoc; runs: number; hints: number; seconds: number; stars: number | null }) => void;
}

/**
 * `from` is the place a shared link names (ADR-027): the visit, the first run and the first pass are counted for it,
 * once in a tab and with no identifier, whether the player has an account or not (09).
 */
export default function Play({ scenario: base, locale, next = null, before = [], study, from = null }: { scenario: Scenario; locale: Locale; next?: NextLevel | null; before?: NextLevel[]; study?: LevelStudy; from?: string | null }) {
  const t = messages[locale];
  const text = base.text[locale];
  // A sandbox template runs with the faults the player injects. Any other scenario keeps its own.
  const sandbox = base.kind === "sandbox";
  const [faults, setFaults] = useState<ScenarioFault[]>([]);
  const scenario = useMemo(() => (sandbox ? withFaults(base, faults) : base), [base, sandbox, faults]);
  // The scenario as it was for the run on screen: a shared link must carry those faults, not later edits.
  const [ran, setRan] = useState<Scenario>(base);
  // The starting design, with its components named in the page language.
  const start = useMemo(() => localizedModel(base, locale) as ModelDoc, [base, locale]);
  // Edits can be undone. Loading a design (a saved one, or one from a link) starts a new history.
  const { value: doc, set: setDoc, replace: loadDoc, undo, redo, canUndo, canRedo } = useUndoable<ModelDoc>(() => structuredClone(start));
  const [positions, setPositions] = useState(() => ({ ...autoLayout(start), ...(start.layout ?? {}) }));
  // On a phone a wide design is drawn as a column (see `toColumn`). Decided from the level's design, so it does not
  // flip while the player moves boxes.
  const narrow = useNarrow();
  const column = useMemo(() => narrow && wide({ ...autoLayout(start), ...(start.layout ?? {}) }), [narrow, start]);
  const drawn = useMemo(() => (column ? Object.fromEntries(Object.entries(positions).map(([id, p]) => [id, toColumn(p)])) : positions), [column, positions]);
  const [selected, setSelected] = useState<Selection>(null);
  const [hints, setHints] = useState(0);
  // The level's thread (LevelGuide): the player has looked at the failure, has run a design in this visit,
  // and the stars of the last run that solved it.
  const [ack, setAck] = useState(false);
  const [asked, setAsked] = useState(false);
  const [earned, setEarned] = useState<number | null>(null);
  const inStudy = study !== undefined;
  const runs = useRef(0);
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);
  const [layoutKey, setLayoutKey] = useState(0);
  // The view the site's choice says (lib/view-pref), 2D unless the maquette was chosen. The study's level is solved on the 2D diagram
  // (E-12, section 11), and a browser that cannot draw the maquette gets the diagram too.
  const [pref, setView] = useViewPref();
  const [webgl, setWebgl] = useState(true);
  useEffect(() => setWebgl(hasWebGL()), []);
  const view = inStudy || !webgl ? "2d" : pref;
  // Isometric view: after "Connect", the next two structures clicked become a connection.
  const [linking, setLinking] = useState(false);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  // The case the exercise opens with (07, section 3): first, until the player starts; then again on request.
  // The study's level has none: E-12 is frozen.
  const kase = inStudy ? undefined : text.case;
  const [caseOpen, setCaseOpen] = useState(kase !== undefined);
  const [caseSeen, setCaseSeen] = useState(false);
  useEffect(() => { if (kase && caseRead(base.id)) { setCaseOpen(false); setCaseSeen(true); } }, [kase, base.id]);

  // Outside the study and the sandbox, a run that passes is also graded against the reference (ADR-024 amendment).
  const { running, result, error, run, grade, grading } = useSim(scenario, { grade: !inStudy && !sandbox });

  // Run the starting design once, so the first thing the player sees is the failure.
  // A link from a replay can carry a design to open here (#d=...). Otherwise start from the level's design.
  const first = useRef(true);
  const [submitted, setSubmitted] = useState<ModelDoc>(start);
  const backend = useBackend();
  const { email, pending } = useSession();
  const { progress, loaded, save, noteGrade } = useProgress(email !== null);
  const { attempts: allAttempts, add: addAttempt, setStars: starAttempt } = useAttempts(scenario.id, !inStudy);
  // The attempt the latest asked-for run became, so its grade lands on it; null for a run nobody asked for.
  const pendingAttempt = useRef(false);
  const lastAttempt = useRef<number | null>(null);
  const savedRef = useRef(progress[scenario.id]);
  savedRef.current = progress[scenario.id];
  const pendingSave = useRef(false);
  // The steps of the shared link this visit came from, each counted once in this tab.
  const countStep = useCallback((step: "visit" | "run" | "solved") => {
    if (!from || inStudy) return;
    sendRefStepOnce(step, from, base.id, locale);
  }, [from, inStudy, base.id, locale]);
  useEffect(() => { if (cameFromOutside()) countStep("visit"); }, [countStep]);
  // Before the first asked-for run of a visit, the guide asks where the design will break (10, idea 7). Any run turns
  // the offer off. A run started from it is judged against what it did, and its attempt keeps the verdict.
  const [offerPrediction, setOfferPrediction] = useState(!sandbox && !inStudy);
  const said = useRef<{ node: string | null } | null>(null);
  const [judged, setJudged] = useState<{ said: string | null; actual: string | null; passed: boolean; refused: boolean } | null>(null);
  const submit = (d: ModelDoc) => {
    setSubmitted(d); setRan(scenario); setShare(null); setAsked(true); runs.current++; pendingSave.current = true; pendingAttempt.current = true; lastAttempt.current = null;
    setOfferPrediction(false); setJudged(null); said.current = null;
    run(d);
  };
  // Save once the result of a run the player asked for arrives.
  useEffect(() => {
    if (!pendingSave.current || running || !result) return;
    pendingSave.current = false;
    // A sandbox has nothing to solve. The study's level keeps its stars by hints, as when it began (ADR-025).
    // Anywhere else the stars are the grade, which arrives a moment later; the server grades the design itself.
    if (inStudy) {
      if (result.pass) setEarned(starsFor(hints));
      // A study's level is not the player's progress, and its runs are not usage (ADR-025).
      return;
    }
    if (result.pass && !sandbox && !savedRef.current?.everPassed) track("scenarioCompleted", { scenarioId: scenario.id }, locale);
    countStep("run");
    if (result.pass && !sandbox) countStep("solved");
    // Saved now, so leaving right after the verdict keeps it.
    save(scenario.id, scenario.version, submitted, result.pass, hints);
  }, [result, running, save, scenario.id, scenario.version, submitted, sandbox, locale, hints, inStudy, countStep]);
  // The grade of a design that passed: kept in this browser as the best stars when it beats them (ADR-024 amendment).
  useEffect(() => { if (grade) noteGrade(scenario.id, grade.stars); }, [grade, noteGrade, scenario.id]);
  useEffect(() => {
    if (!first.current || !loaded || pending) return;
    first.current = false;
    const m = inStudy ? null : /^#d=(.+)$/.exec(window.location.hash);
    if (!m) {
      // Resume the player's last design for this level when there is one for the current version.
      const saved = savedRef.current;
      if (!inStudy && saved && saved.scenarioVersion === scenario.version && saved.design?.nodes && saved.design.edges) {
        const d = saved.design;
        loadDoc(d); setPositions({ ...autoLayout(d), ...(d.layout ?? {}) }); setLayoutKey((k) => k + 1); setSubmitted(d); run(d);
      } else run(start);
      return;
    }
    void decodeReplay(m[1]!).then((env) => {
      const d = env && env.scenarioId === scenario.id && env.model && typeof env.model === "object" ? (env.model as ModelDoc) : null;
      if (d && d.nodes && d.edges) {
        // A sandbox link brings its faults along: run with them now, before the state catches up.
        const shared = withFaults(base, env?.faults);
        if (sandbox) { setFaults(shared.run.faults); setRan(shared); }
        loadDoc(d); setPositions({ ...autoLayout(d), ...(d.layout ?? {}) }); setLayoutKey((k) => k + 1); setSubmitted(d); run(d, shared);
      }
      else run(start);
    });
    // `base`, not `scenario`: this runs once, and the player's later faults must not start it again.
  }, [run, loadDoc, start, base, sandbox, scenario.id, scenario.version, loaded, pending, inStudy]);

  const [share, setShare] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const makeLink = async () => {
    if (!result) return;
    const env = makeReplay(ran, submitted, result);
    if (!env) return;
    setCopied(false);
    // Signed in: store it and get a short link. Otherwise, or if that fails, the design travels inside the link.
    if (backend.enabled && email) {
      try {
        const res = await fetch("/api/replays", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(env) });
        if (res.ok) { const { id } = (await res.json()) as { id: string }; setShare(`${window.location.origin}/${locale}/r/${id}`); track("replayShared", { scenarioId: scenario.id, stored: true }, locale); return; }
      } catch { /* fall through to the long link */ }
    }
    setShare(`${window.location.origin}/${locale}/replay#${await encodeReplay(env)}`);
    track("replayShared", { scenarioId: scenario.id, stored: false }, locale);
  };
  const copy = async () => {
    if (!share) return;
    try { await navigator.clipboard.writeText(share); setCopied(true); } catch { (document.getElementById("share-link") as HTMLInputElement | null)?.select(); }
  };

  const samples = useMemo(() => result?.run?.samples ?? [], [result]);
  const broke = useBreakPoint(result, submitted, ran, !inStudy);
  const why = useDiagnosis(result, submitted, broke);
  const review = useBreakReview(submitted, broke, why);
  const encore = useMemo(() => encoreTicks(broke, result?.run?.sampleUs ?? 0), [broke, result]);
  const { tick, playing, lastTick, toggle, seek, replaying, skip } = useTimeline(result, samples.length, encore);
  // Leaving the case, the run on screen plays from its start, as it would on opening the exercise.
  const startCase = () => { setCaseOpen(false); setCaseSeen(true); markCaseRead(base.id); window.scrollTo(0, 0); if (samples.length > 0) { seek(0); toggle(); } };
  const readCase = () => { setCaseOpen(true); window.scrollTo(0, 0); };

  const runNames = useMemo(() => Object.fromEntries(Object.values(submitted.nodes).map((n) => [String(n.id), String(n.name)])), [submitted]);
  // What a run that passed left spare, in what the player may change (06, section 3). Not on the E-12 study's level.
  const spare = useMemo(() => {
    if (inStudy || !result?.pass || !result.run) return null;
    const m = loadModel(submitted);
    return m.ok ? surplus(m.model, result.run, { skip: scenario.constraints.locked }) : null;
  }, [inStudy, result, submitted, scenario.constraints.locked]);

  // An asked-for run becomes an attempt once its verdict, or its error, arrives (06, section 3).
  useEffect(() => {
    if (!pendingAttempt.current || running || (!result && !error)) return;
    pendingAttempt.current = false;
    if (inStudy) return;
    const outcome: AttemptOutcome = !result ? { kind: "error" }
      : result.pass ? { kind: "pass" }
      : result.violations.length > 0 || result.modelIssues.length > 0 ? { kind: "refused" }
      : broke?.origin ? { kind: "broke", node: runNames[broke.origin.node] ?? broke.origin.node, cause: broke.origin.cause, atS: Math.round(broke.origin.atUs / 1e5) / 10 }
      : { kind: "missed" };
    // A prediction is right when the run passed and the player said it would, or when it broke first where they said.
    const p = said.current;
    said.current = null;
    let prediction: Prediction | undefined;
    if (p && result) {
      const passed = result.pass, refused = outcome.kind === "refused";
      const actual = !passed && !refused && broke?.origin ? broke.origin.node : null;
      const right = !refused && (passed ? p.node === null : actual !== null && p.node === actual);
      const name = (id: string | null) => (id === null ? null : runNames[id] ?? id);
      setJudged({ said: name(p.node), actual: name(actual), passed, refused });
      prediction = { said: name(p.node), right };
    }
    lastAttempt.current = addAttempt({ version: scenario.version, design: submitted, outcome, ...(prediction ? { prediction } : {}) });
  }, [result, error, running, broke, runNames, inStudy, addAttempt, scenario.version, submitted]);
  useEffect(() => { if (grade && lastAttempt.current !== null) starAttempt(lastAttempt.current, grade.stars); }, [grade, starAttempt]);
  // Attempts made on an older version of the level may not fit it any more: only this version's are listed.
  const attempts = useMemo(() => allAttempts.filter((a) => a.version === scenario.version), [allAttempts, scenario.version]);
  const onScreen = useMemo(() => {
    const now = JSON.stringify(submitted);
    return [...attempts].reverse().find((a) => JSON.stringify(a.design) === now)?.n ?? null;
  }, [attempts, submitted]);
  /** Puts an attempt's design back on the canvas and runs it again. Not a new attempt, and not saved. */
  const openAttempt = (a: Attempt) => {
    const d = structuredClone(a.design);
    pendingSave.current = false; pendingAttempt.current = false; lastAttempt.current = null;
    // Not a new attempt, so nothing to predict: what was said about the last run no longer fits the design on screen.
    said.current = null; setJudged(null);
    loadDoc(d); setPositions({ ...autoLayout(d), ...(d.layout ?? {}) }); setLayoutKey((k) => k + 1); setSubmitted(d); setRan(scenario); setShare(null); run(d);
  };
  const seekTo = (us: number) => { const step = result?.run?.sampleUs ?? 0; if (step > 0) seek(Math.max(0, Math.min(lastTick, Math.round(us / step) - 1))); };
  // The break as the canvas draws it, up to the time on screen (06, section 5).
  const fracture = useMemo(() => (broke?.origin ? { origin: broke.origin, spread: broke.spread } : null), [broke]);
  const nowUs = (tick + 1) * (result?.run?.sampleUs ?? 0);
  // What the run's faults have taken down at the time on screen: a dark zone's boxes say so.
  const off = useMemo(() => (result?.run ? downAt(ran.run.faults, submitted, nowUs) : []), [result, ran, submitted, nowUs]);

  const sampleById = useMemo(() => {
    const row = samples[tick];
    if (!row || !result?.run) return null;
    const out: Record<string, NodeSample> = {};
    result.run.nodes.forEach((n, i) => { out[n.id] = row[i]!; });
    return out;
  }, [samples, tick, result]);

  // On a one-column screen the design card comes right under the canvas when something is picked (globals.css):
  // bring it into view, as a computer shows it beside the canvas.
  useEffect(() => {
    if (selected && window.matchMedia("(max-width: 980px)").matches) document.getElementById("design-card")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const locked = scenario.constraints.locked;
  // Where a component can live: any zone or none in a sandbox; one of the level's own zones when they go down.
  const zoneChoice = useMemo(() => (sandbox ? { options: ZONES.map(zoneId), required: false }
    : scenario.constraints.inZones ? { options: Object.keys(start.groups ?? {}).sort(), required: true } : null), [sandbox, scenario.constraints.inZones, start]);
  const allowed = scenario.constraints.allowedKinds ?? [...NODE_KINDS];
  const selNode = selected?.type === "node" ? doc.nodes[selected.id] ?? null : null;
  const selEdge = selected?.type === "edge" ? doc.edges[selected.id] ?? null : null;

  const setNode = (n: Json) => setDoc((d) => {
    const next = { ...d, nodes: { ...d.nodes, [n.id]: n } };
    // A component placed in a zone that is not in the document yet brings the zone with it.
    const groups = (d.groups ?? {}) as Record<string, Json>;
    return typeof n.group === "string" && !(n.group in groups) ? { ...next, groups: { ...groups, [n.group]: { id: n.group, name: zoneLabel(n.group), kind: "zone" } } } : next;
  }, `node:${n.id}`);
  const setEdge = (e: Json) => setDoc((d) => ({ ...d, edges: { ...d.edges, [e.id]: e } }), `edge:${e.id}`);
  const remove = () => {
    if (!selected) return;
    setDoc((d) => {
      if (selected.type === "edge") { const { [selected.id]: _gone, ...edges } = d.edges; void _gone; return { ...d, edges }; }
      const { [selected.id]: _gone, ...nodes } = d.nodes; void _gone;
      const edges = Object.fromEntries(Object.entries(d.edges).filter(([, e]) => e.from !== selected.id && e.to !== selected.id));
      return { ...d, nodes, edges };
    });
    if (selected.type === "node") setFaults((fs) => fs.filter((f) => f.node !== selected.id));
    setSelected(null);
  };
  const addNode = (kind: string) => {
    const id = freshId(doc.nodes, kind === "loadBalancer" ? "lb" : kind);
    const name = t.kinds[kind as keyof typeof t.kinds] ?? kind;
    setDoc((d) => ({ ...d, nodes: { ...d.nodes, [id]: template(kind, id, name) } }));
    const ys = Object.values(positions).map((p) => p.y), xs = Object.values(positions).map((p) => p.x);
    // Drawn as a column, a new box goes at the bottom: past the deepest one.
    setPositions((p) => ({ ...p, [id]: column ? { x: (xs.length ? Math.max(...xs) : 0) + 250, y: 60 } : { x: 415, y: (ys.length ? Math.max(...ys) : 0) + 170 } }));
    setSelected({ type: "node", id });
  };
  const connect = (from: string, to: string) => {
    if (Object.values(doc.edges).some((e) => e.from === from && e.to === to)) return;
    const id = freshId(doc.edges, "c");
    const fromKind = doc.nodes[from]?.kind;
    const edge: Json = fromKind === "queue" ? { id, from, to, mode: "async" } : fromKind === "source" ? { id, from, to, mode: "sync" } : { id, from, to, mode: "sync", policy: { timeoutUs: 1_000_000 } };
    setEdge(edge);
    setSelected({ type: "edge", id });
  };
  // A design leaves and enters as a file in the model format, with the positions on the canvas.
  const [importError, setImportError] = useState<string | null>(null);
  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ...doc, layout: positions }, null, 2) + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${base.id}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const importJson = async (file: File) => {
    setImportError(null);
    if (file.size > 256 * 1024) return setImportError(t.importTooBig);
    let parsed: unknown;
    try { parsed = JSON.parse(await file.text()); } catch { return setImportError(t.importNotJson); }
    const m = loadModel(parsed);
    if (!m.ok) return setImportError(`${t.importInvalid} ${t.issues[m.issues[0]?.code ?? ""] ?? m.issues[0]?.code ?? ""}${m.issues[0]?.path ? ` (${m.issues[0].path})` : ""}`);
    const d = parsed as ModelDoc;
    // An edit like any other: undo brings the previous design back. The level's limits still apply when it runs.
    setDoc(d); setPositions((p) => ({ ...p, ...autoLayout(d), ...(d.layout ?? {}) })); setSelected(null); setLayoutKey((k) => k + 1);
    setFaults((fs) => fs.filter((f) => (f.group !== undefined ? f.group in ((d.groups ?? {}) as Record<string, unknown>) : f.node! in d.nodes)));
  };

  // Keyboard: run from anywhere; the rest only when the keys are not going into a field.
  const keys = useRef({ submit: () => {}, remove: () => {}, undo, redo, toggle: () => {}, clear: () => {} });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const k = keys.current;
      if (mod && e.key === "Enter") { e.preventDefault(); k.submit(); return; }
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (mod && !e.altKey && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) k.redo(); else k.undo(); return; }
      if (mod && !e.altKey && e.key.toLowerCase() === "y") { e.preventDefault(); k.redo(); return; }
      if (mod || e.altKey) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); k.remove(); }
      else if (e.key === "Escape") k.clear();
      else if (e.key === " " && el?.tagName !== "BUTTON" && el?.tagName !== "A" && el?.tagName !== "SUMMARY") { e.preventDefault(); k.toggle(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Where the player is in the level. The design on the canvas differs from the one that ran: run it first.
  const dirty = useMemo(() => JSON.stringify(doc) !== JSON.stringify(submitted), [doc, submitted]);
  const phase: GuidePhase =
    result?.pass && !dirty && !running ? "done"
    : dirty || (running && asked) ? "run"
    : !ack && !asked ? "watch"
    : asked && (error !== null || (result !== null && !result.pass)) ? "retry"
    : "change";

  // Our solution, once the exercise is solved here or before at its current version (10, idea 4). Not in a sandbox,
  // which has none, nor in the E-12 study.
  const kept = progress[base.id];
  const solved = !sandbox && !inStudy && (phase === "done" || (kept?.everPassed === true && kept.scenarioVersion === base.version));
  const solution = useMemo(() => (solved ? (localizedSolution(base, locale) as ModelDoc) : null), [solved, base, locale]);
  const toolsRef = useRef<HTMLDetailsElement>(null);
  const [compareAsk, setCompareAsk] = useState(0);
  // "More tools" shows one tool at a time, so the side column stays short. Every tool stays mounted: a comparison
  // or a link already made is still there when its tab comes back.
  const [toolTab, setToolTab] = useState<"compare" | "share" | "review" | "file">("compare");
  const compareWithSolution = () => {
    if (toolsRef.current) toolsRef.current.open = true;
    setToolTab("compare");
    setCompareAsk((n) => n + 1);
    requestAnimationFrame(() => document.getElementById("compare-card")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  const shownTab = toolTab === "share" && !result?.run ? "compare" : toolTab;

  // What the player can say breaks first: every component of the design about to run except where traffic comes from.
  const predictChoices = useMemo(() => Object.values(doc.nodes).filter((n) => n.kind !== "source").map((n) => ({ id: String(n.id), name: String(n.name) })), [doc]);
  const predict = (node: string | null) => { submit(doc); said.current = { node }; };

  const endStudy = () => study?.onEnd({ design: submitted, runs: runs.current, hints, seconds: Math.round((Date.now() - startedAt.current) / 1000), stars: earned });

  const reset = () => { setFaults([]); setDoc(structuredClone(start)); setPositions({ ...autoLayout(start), ...(start.layout ?? {}) }); setSelected(null); setLayoutKey((k) => k + 1); };

  // The client and locked components stay: the key does what the inspector's button would.
  const removable = selected !== null && (selected.type === "edge" || (doc.nodes[selected.id]?.kind !== "source" && !locked.includes(selected.id)));
  keys.current = { submit: () => { if (!running) submit(doc); }, remove: () => { if (removable) remove(); }, undo, redo, toggle, clear: () => { setSelected(null); setLinking(false); } };

  const briefCards = (
    <>
      <section className="card brief">
        <p>{text.brief}</p>
        <h2>{sandbox ? t.sandboxFree : t.goal}</h2>
        <p>{text.goal}</p>
        {kase && <button type="button" className="link" onClick={readCase}>{t.caseRead}</button>}
      </section>
      {scenario.source && (
        <section className="card source">
          <h2>{t.sourceTitle}</h2>
          <p><a href={scenario.source.url} target="_blank" rel="noopener noreferrer">{scenario.source.title}</a><br /><span className="muted">{scenario.source.publisher} · {scenario.source.date}</span></p>
          <p className="muted">{t.sourceNote}</p>
        </section>
      )}
    </>
  );
  const attemptsCard = <Attempts attempts={attempts} current={onScreen} t={t} onOpen={openAttempt} />;

  return (
    // `play-dock`: on a wide screen the side column stays in view and scrolls on its own, so a long column does not
    // stretch the page. Not in the E-12 study, whose level stays as it was when the study began (ADR-025).
    <main className={`play${inStudy ? "" : " play-dock"}`}>
      <header className={`play-head${study ? " study-head" : ""}`}>
        {study && <span />}
        <div>
          {/* Where this level sits: back to the path, then the track and number, in one line above the title. */}
          {!study && <p className="crumbs"><BackLink locale={locale} label={t.back} /><span className="eyebrow">{t.trackLabel(scenario.kind)} {scenario.order}</span></p>}
          <h1>{text.title}</h1>
          {/* The lessons that lead here, on the path (08). Not in the E-12 study, whose level stays as it was. */}
          {!study && before.length > 0 && (
            <p className="before">{site[locale].path.before} {before.map((b, i) => <span key={b.href}>{i > 0 && " · "}<Link href={b.href} className={b.locked ? "shut" : undefined}>{b.locked && <LockIcon size={11} />}{b.label}: {b.title}</Link></span>)}</p>
          )}
        </div>
        <div className="actions" hidden={caseOpen}>
          <button type="button" id="undo" disabled={!canUndo} onClick={undo} title={t.undoKey}>{t.undo}</button>
          <button type="button" id="redo" disabled={!canRedo} onClick={redo} title={t.redoKey}>{t.redo}</button>
          <button type="button" onClick={reset}>{t.reset}</button>
          <button type="button" className="primary" disabled={running} onClick={() => submit(doc)}>{running ? t.running : t.run}</button>
        </div>
      </header>

      {caseOpen && kase ? <CaseView kase={kase} source={scenario.source} t={t} again={caseSeen} onStart={startCase} /> : (
      <div className="play-grid">
        <section className="stage" aria-label={t.design}>
          <div className="toolbar">
            {/* The study's level is solved on the 2D diagram (E-12, section 11): the isometric view is not offered there. */}
            {!inStudy && webgl && (
              <div className="seg" role="group" aria-label={t.viewLabel}>
                <button type="button" aria-pressed={view === "2d"} onClick={() => { setView("2d"); setLinking(false); }}>{t.view2d}</button>
                <button type="button" aria-pressed={view === "iso"} onClick={() => setView("iso")}>{t.viewIso}</button>
              </div>
            )}
            {/* The components to add, as one group: when the row is too narrow it wraps inside the group, beside its label. */}
            <span className="eyebrow">{t.addNode}</span>
            <div className="tool-add">
              {allowed.map((k) => <button key={k} type="button" onClick={() => addNode(k)}>{t.kinds[k as keyof typeof t.kinds] ?? k}</button>)}
              {view === "iso" && <button type="button" className="tool-link" aria-pressed={linking} onClick={() => setLinking((v) => !v)}>{t.isoLink}</button>}
            </div>
          </div>
          <div className="canvas">
            {view === "2d" ? (
              <Canvas key={`${layoutKey}${column ? "-column" : ""}`} doc={doc} positions={drawn} samples={sampleById} locked={locked} selected={selected} t={t} fracture={fracture} nowUs={nowUs} lookAt={replaying ? fracture?.origin.node ?? null : null} off={off}
                vertical={column} onMove={(id, x, y) => setPositions((p) => ({ ...p, [id]: column ? fromColumn({ x, y }) : { x, y } }))} onSelect={setSelected} onConnect={connect} />
            ) : <IsoView doc={doc} positions={positions} run={result?.run ?? null} tick={tick} playing={playing} t={t} selected={selected} linking={linking} fracture={fracture} lookAt={replaying ? fracture?.origin.node ?? null : null}
              onSelect={setSelected} onMove={(id, x, y) => setPositions((p) => ({ ...p, [id]: { x, y } }))} onConnect={(from, to) => { connect(from, to); setLinking(false); }} onLinkFrom={setLinkFrom} />}
          </div>
          {view === "iso" && <p className="assumptions" role="status">{linking ? (linkFrom ? t.isoLinkTo(String(doc.nodes[linkFrom]?.name ?? linkFrom)) : t.isoLinkFrom) : t.isoNote} {t.isoKey}</p>}
          <div className="timeline">
            <button type="button" disabled={samples.length === 0} onClick={toggle}>{playing ? t.pauseTimeline : t.playTimeline}</button>
            <input type="range" id="tick" aria-label={t.time} min={0} max={lastTick} value={tick} disabled={samples.length === 0} onChange={(e) => seek(Number(e.target.value))} />
            <span className="clock">{(tick / 10).toFixed(1)} s</span>
            {replaying && <button type="button" className="encore-skip" onClick={skip}>{t.encoreSkip}</button>}
          </div>
          <Chart result={result} scenario={ran} tick={tick} t={t} names={Object.fromEntries(Object.values(doc.nodes).map((n) => [String(n.id), String(n.name)]))} breakAtUs={broke?.origin?.atUs} />
          <p className="assumptions run-note">{t.assumptions(scenario.run.seed, ENGINE_VERSION)}</p>
        </section>

        <aside className="side">
          {/* What matters now first (08, section 4): the guide, then what the last run said, then the design and
              the attempts. The brief and the source follow, since the case told them before. A sandbox has no guide, so its
              brief stays on top; so does the E-12 study's level, which stays as it was when the study began. */}
          {(sandbox || inStudy) && briefCards}
          {!sandbox && (
            <LevelGuide phase={phase} running={running} onAck={() => setAck(true)} onRun={() => submit(doc)}
              predict={offerPrediction ? { choices: predictChoices, onPick: predict, onSkip: () => submit(doc) } : null} predicted={judged}
              hints={text.hints} shown={hints} onHint={() => setHints((h) => h + 1)} earned={earned} best={inStudy ? null : progress[scenario.id]?.grade ?? null}
              grade={inStudy ? null : grade} grading={grading}
              takeaway={text.lesson} next={next} board={`/${locale}`} iso={view === "iso"} t={t}
              study={study && { onContinue: endStudy, continueLabel: study.continueLabel, onGiveUp: endStudy, giveUpLabel: study.giveUpLabel }} />
          )}
          <Verdict result={result} error={error} t={t} names={runNames} />
          {/* Solved without an account (09): the offer to keep it, once there is something to keep. */}
          {backend.enabled && email === null && !pending && !sandbox && !inStudy && phase === "done" && <SaveCard locale={locale} path={`/${locale}/play/${base.id}${from ? `?ref=${from}` : ""}`} />}
          {broke && <BreakNote bp={broke} why={why} review={review} names={runNames} t={t} onSeek={seekTo} />}
          {spare && <SpareNote list={spare} names={runNames} t={t} onSelect={(id) => setSelected({ type: "node", id })} />}
          {solution && <OurSolution start={start} solution={solution} grade={phase === "done" ? grade : null} t={t} onCompare={compareWithSolution} />}
          {/* How far the design that passed holds (10, idea 5). Not in the E-12 study, which stays as it began. */}
          {phase === "done" && !inStudy && <HowFar scenario={scenario} design={submitted} names={runNames} t={t} />}
          <section className={`card design${selNode || selEdge ? " picked" : ""}`} id="design-card">
            <h2>{t.design}</h2>
            <Inspector node={selNode} edge={selEdge} edgeFromKind={selEdge ? doc.nodes[selEdge.from]?.kind ?? null : null}
              locked={selNode ? locked.includes(selNode.id) : false} traffic={sandbox} zones={zoneChoice} t={t} onNode={setNode} onEdge={setEdge} onRemove={remove} />
            {selNode && <NodeTotals result={result} id={String(selNode.id)} t={t} />}
          </section>
          {sandbox && <Faults faults={faults} doc={doc} endUs={base.run.endUs} t={t} onChange={setFaults} />}
          {sandbox && text.hints.length > 0 && (
            <section className="card">
              <h2>{t.ideas}</h2>
              <ol className="hints">{text.hints.map((h) => <li key={h}>{h}</li>)}</ol>
            </section>
          )}
          {!inStudy && attemptsCard}
          {!sandbox && !inStudy && briefCards}
          {/* Everything a player does not need to get through the level, folded away. */}
          <details className="tools" ref={toolsRef}>
            <summary>{t.tools}</summary>
            <div className="tool-tabs" role="tablist" aria-label={t.tools}>
              {(["compare", "share", "review", "file"] as const).filter((id) => id !== "share" || result?.run).map((id) => (
                <button key={id} type="button" role="tab" id={`tool-tab-${id}`} aria-controls={`tool-${id}`} aria-selected={shownTab === id} onClick={() => setToolTab(id)}>{t.toolTabs[id]}</button>
              ))}
            </div>
            <div role="tabpanel" id="tool-compare" aria-labelledby="tool-tab-compare" hidden={shownTab !== "compare"}>
              <Compare scenario={scenario} start={start} current={doc} locale={locale} t={t} solution={solution} ask={compareAsk} />
            </div>
            {result?.run && (
              <section className="card" role="tabpanel" id="tool-share" aria-labelledby="tool-tab-share" hidden={shownTab !== "share"}>
                <h2>{t.share}</h2>
                {share ? (
                  <div className="share">
                    <input id="share-link" type="text" readOnly value={share} aria-label={t.shareLink} onFocus={(e) => e.currentTarget.select()} />
                    <button type="button" onClick={copy}>{copied ? t.copied : t.copyLink}</button>
                  </div>
                ) : <button type="button" onClick={makeLink}>{t.makeLink}</button>}
                {share && <details className="embed-code"><summary>{t.embedShow}</summary><textarea id="embed-code" readOnly rows={4} aria-label={t.embedCode} value={embedSnippet(share, locale)} onFocus={(e) => e.currentTarget.select()} /></details>}
                <p className="muted">{t.shareNote}</p>
              </section>
            )}
            <div role="tabpanel" id="tool-review" aria-labelledby="tool-tab-review" hidden={shownTab !== "review"}>
              <Findings doc={doc} t={t} onSelect={setSelected} />
            </div>
            <section className="card" role="tabpanel" id="tool-file" aria-labelledby="tool-tab-file" hidden={shownTab !== "file"}>
              <h2>{t.designFile}</h2>
              <div className="row file-row">
                <button type="button" onClick={exportJson}>{t.exportJson}</button>
                <label className="button" htmlFor="import-json">{t.importJson}</label>
                <input id="import-json" className="visually-hidden" type="file" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void importJson(f); }} />
              </div>
              {importError && <p className="bad" role="alert">{importError}</p>}
              <details className="shortcuts"><summary>{t.shortcuts}</summary><dl>{t.shortcutList.map(([key, what]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{what}</dd></div>)}</dl></details>
            </section>
          </details>
        </aside>
      </div>
      )}
    </main>
  );
}
