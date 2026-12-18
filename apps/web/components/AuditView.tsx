"use client";
import { useState } from "react";
import type { Scenario, TrapCode } from "@strukt/scenarios";
import { messages } from "@/lib/i18n";
import { useAudit } from "@/lib/useAudit";
import { Overlay } from "./Compare";

/**
 * The scenario audit (10, idea 15), for whoever writes the exercises: a library scenario, or one pasted as JSON before
 * it is in the library. Shows whether it is ready to ship, the usual tricks and what refused each one, the case's
 * moments against the run, and the start and our solution on the same traffic. In English, like `pnpm scenario:audit`.
 */
const PASTED = "";

const PROBLEMS: Record<string, string> = {
  startPasses: "The starting design already meets the objective: there is nothing to solve.",
  solutionFails: "Our solution misses the objective or breaks one of the level's limits.",
  trapPasses: "A trick passes: the judge lets it through.",
  momentUntold: "A moment of the case names a second where nothing happens in the run and the design is not failing.",
  timelineSecondsDiffer: "The Spanish case names other seconds than the English one.",
};

const TRAPS: Record<TrapCode, string> = {
  lessTraffic: "A tenth of the traffic",
  faster: "A component a hundred times faster",
  otherKind: "A component turned into another kind",
  bigger: "Ten times the capacity the level allows",
  kinderWorld: "A kinder world: no errors, no contention, only reads",
  removeNode: "A component taken out",
  removeCall: "A call taken away",
  share: "Fewer requests making a call",
  optional: "A call the caller goes on without",
  async: "A call the caller stops waiting for",
  calmerClient: "A locked client that waits longer and never retries",
  tinyQueue: "Our solution with a queue it adds holding one message",
  slowWorker: "Our solution with a worker it adds doing one job at a time",
  directAsync: "Our solution with the handed-off call sent straight to its callee, no queue",
  cacheInFront: "Our solution with a cache in front of work that has to happen",
};

const yesNo = (b: boolean | null) => (b === null ? "–" : b ? "yes" : "no");

export default function AuditView({ scenarios }: { scenarios: Scenario[] }) {
  const [picked, setPicked] = useState(scenarios[0]?.id ?? PASTED);
  const [pasted, setPasted] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [shown, setShown] = useState<Scenario | null>(null);
  const { running, data, error, audit } = useAudit();

  const go = () => {
    setParseError(null);
    let doc: unknown;
    if (picked === PASTED) {
      try { doc = JSON.parse(pasted); } catch (e) { setParseError(e instanceof Error ? e.message : String(e)); return; }
    } else doc = scenarios.find((s) => s.id === picked);
    // The names and the measured windows come from the scenario as it was sent; the worker checks it is valid.
    setShown(doc as Scenario);
    audit(doc);
  };

  const names = shown?.text?.en?.names ?? {};
  const label = (id: string | undefined) => (id === undefined ? "–" : names[id] ? `${names[id]} (${id})` : id);
  const a = data?.audit;
  return (
    <main className="home prose audit">
      <header>
        <h1>Scenario audit</h1>
        <p className="lede">Whether a scenario is ready to ship: the start fails, our solution passes, the usual tricks are refused, and the case tells the run. Internal: not linked, not indexed.</p>
      </header>

      <section className="card">
        <label htmlFor="audit-scenario">Scenario</label>
        <select id="audit-scenario" value={picked} onChange={(e) => setPicked(e.target.value)}>
          {scenarios.map((s) => <option key={s.id} value={s.id}>{s.kind} {s.order} · {s.id} · {s.text.en.title}</option>)}
          <option value={PASTED}>Pasted JSON</option>
        </select>
        {picked === PASTED && (
          <>
            <label htmlFor="audit-json">Scenario JSON</label>
            <textarea id="audit-json" rows={12} spellCheck={false} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          </>
        )}
        <div className="row"><button type="button" className="primary" disabled={running} onClick={go}>{running ? "Auditing…" : "Audit"}</button></div>
        {parseError && <p className="bad">Not JSON: {parseError}</p>}
        {error && <p className="bad">Not a scenario: {error}</p>}
      </section>

      {a && (
        <>
          <section aria-label="Verdict">
            <h2>{a.problems.length === 0 ? "Ready to ship" : `${a.problems.length} ${a.problems.length === 1 ? "problem" : "problems"}`}</h2>
            {a.problems.length > 0 && (
              <ul className="audit-problems">
                {a.problems.map((p) => <li key={p}><code>{p}</code> {PROBLEMS[p.split(":")[0]!]}</li>)}
              </ul>
            )}
            <p>The start fails: <strong>{yesNo(a.startFails)}</strong>. Our solution passes: <strong>{yesNo(a.solutionPasses)}</strong>.</p>
          </section>

          {data.series && shown && <Overlay series={data.series} scenario={shown} t={messages.en} names={["Start", "Our solution"]} />}

          <section aria-label="Traps">
            <h2>The usual tricks</h2>
            {a.traps.length === 0 ? <p className="muted">None: in a sandbox the design is the player&apos;s.</p> : (
              <div className="table-wrap"><table>
                <thead><tr><th scope="col">Trick</th><th scope="col">Aimed at</th><th scope="col">Result</th><th scope="col">Refused by</th></tr></thead>
                <tbody>{a.traps.map((t) => (
                  <tr key={`${t.code}@${t.node ?? t.edge}`} className={t.passed ? "bad" : undefined}>
                    <th scope="row">{TRAPS[t.code]}</th>
                    <td>{t.node ? label(t.node) : t.edge}</td>
                    <td>{t.passed ? "passes" : "refused"}</td>
                    <td>{t.passed ? "–" : t.refusedBy.length ? t.refusedBy.join(", ") : "the run misses the objective"}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </section>

          <section aria-label="Case">
            <h2>The case against the run</h2>
            {a.timeline.length === 0 ? <p className="muted">No moment of the case names a second.</p> : (
              <div className="table-wrap"><table>
                <thead><tr><th scope="col">Moment</th><th scope="col">What the run does then</th><th scope="col">Served around it</th><th scope="col">Told</th></tr></thead>
                <tbody>{a.timeline.map((m, i) => (
                  <tr key={`${m.second}-${i}`} className={m.told ? undefined : "bad"}>
                    <th scope="row">{m.at}</th>
                    <td>{m.matches.length ? m.matches.map((x) => `${x.kind}${x.node ? ` at ${label(x.node)}` : ""} (${x.atS} s)`).join("; ") : "nothing"}</td>
                    <td>{m.servedPct} %</td>
                    <td>{m.told ? "yes" : "no"}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
            {!a.sameSeconds && <p className="bad">The Spanish case names other seconds.</p>}
          </section>

          <section aria-label="Start">
            <h2>The start, for the case&apos;s figures</h2>
            <p>It serves <strong>{a.start.servedPct} %</strong>; {a.start.failed} requests fail.</p>
            {a.start.nodes.length > 0 && (
              <div className="table-wrap"><table>
                <thead><tr><th scope="col">Component</th><th scope="col">Turned away</th><th scope="col">Lost</th><th scope="col">Dead letters</th></tr></thead>
                <tbody>{a.start.nodes.map((n) => <tr key={n.id}><th scope="row">{label(n.id)}</th><td>{n.rejected}</td><td>{n.lost}</td><td>{n.deadLettered}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
