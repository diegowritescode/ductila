"use client";
import type { ModelDoc } from "@/lib/doc";
import type { Messages } from "@/lib/i18n";
import { useStress } from "@/lib/useStress";
import { BreakLines } from "./Results";

interface Props { scenario: unknown; design: ModelDoc; names: Record<string, string>; t: Messages }

/**
 * How far a design that passed holds (10, idea 5): the traffic raised step by step, up to five times, until the
 * goal is missed, and where the design gave way at that step, told as after any run that fails. It makes the
 * margin, a number in the stars, visible, and shows the next bottleneck. Shown only while the design on screen is
 * the one that passed, so an answer never outlives its design: a change starts the card over.
 */
export default function HowFar({ scenario, design, names, t }: Props) {
  const f = t.far;
  const { running, data, error, stress } = useStress(scenario);
  const go = () => stress(design);
  const times = (x: number) => x.toLocaleString(t.numberLocale, { maximumFractionDigits: 2 });

  return (
    <section className="card how-far" aria-labelledby="how-far-title">
      <h2 id="how-far-title">{f.title}</h2>
      {!data && !running && <p className="muted">{f.what}</p>}
      {running ? <p className="muted" role="status">{f.running}</p> : !data && <button type="button" className="primary" onClick={go}>{f.go}</button>}
      {error && <p className="bad">{f.error}</p>}
      {data && !running && (
        <div className="far-result" aria-live="polite">
          {data.breaksAt === undefined ? <p><strong>{f.holdsAll(times(data.holds))}</strong></p> : (
            <>
              <p><strong>{f.breaks(times(data.holds), times(data.breaksAt), data.holds === 1)}</strong></p>
              {data.breakPoint ? <BreakLines bp={data.breakPoint} why={data.diagnosis} names={names} t={t} />
                : <p>{data.missed?.length === 1 && data.missed[0] === "p99" ? f.onlyP99 : f.missed}</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}
