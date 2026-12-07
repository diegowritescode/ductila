import type { Locale } from "@/lib/i18n";
import { messages } from "@/lib/i18n";
import { CRITERIA, type Group, type Summary } from "@/lib/study";

interface Props { locale: Locale; summary: Summary; sessions: number; finished: number; lastFinished: string | null }

const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)} %`);

/** The study's answers for the accounts the owner granted (ADR-025): the report's numbers, on a page. */
export default function StudyPanel({ locale, summary: s, sessions, finished, lastFinished }: Props) {
  const t = messages[locale].studyPanel;
  const num = (x: number | null, digits = 1) => (x === null ? "–" : x.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }));
  const need = CRITERIA.minPerVersion;
  const left = 2 * Math.max(s.missing.starting["2d"], s.missing.starting.city);
  const meter = (label: string, done: number) => (
    <div className={`panel-meter${done >= need ? " done" : ""}`}>
      <span>{label}</span>
      <div className="bar" role="img" aria-label={`${label}: ${done} / ${need}`}><i style={{ width: `${Math.min(1, done / need) * 100}%` }} /></div>
      <span>{done} / {need}</span>
    </div>
  );
  const row = (label: string, g: Group, sum = false) => (
    <tr key={label} className={sum ? "sum" : undefined}>
      <td>{label}</td><td>{g.sessions}</td><td>{g.finished}</td><td>{pct(g.solved)}</td><td>{num(g.quiz)}</td><td>{pct(g.predictions)}</td>
      <td>{num(g.medianSeconds, 0)}</td><td>{num(g.medianRuns, 0)}</td><td>{num(g.stars)}</td><td>{g.preference["2d"]} / {g.preference.city} / {g.preference.same}</td>
    </tr>
  );
  const verdict = (v: keyof typeof t.verdicts) => <span className={`panel-verdict ${v}`}>{t.verdicts[v]}</span>;
  return (
    <main className="home prose study-panel">
      <header>
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>
      <section className="panel-box">
        <h2>{t.progress}</h2>
        {meter(t.groups["2d"], s.byStratum.starting["2d"].finished)}
        {meter(t.groups.city, s.byStratum.starting.city.finished)}
        <p>{left === 0 && s.missing.everyone["2d"] === 0 && s.missing.everyone.city === 0 ? t.enough : t.missing(left)}</p>
        <p className="muted">{t.totals(sessions, finished, s.mismatched, s.usedBefore)} {lastFinished ? <>{t.last} <time className="nowrap">{lastFinished}</time>.</> : t.none}</p>
      </section>
      <section className="panel-box">
        <h2>{t.criteria}</h2>
        <ul className="panel-criteria">
          <li><span>{t.transfer(String(Math.round(CRITERIA.transferMargin * 100)))}</span>{verdict(s.criteria.transferNotWorse)}</li>
          <li><span>{t.comprehension(CRITERIA.comprehensionGain.toLocaleString(locale))}</span>{verdict(s.criteria.comprehensionBetterWhenStarting)}</li>
          <li><span>{t.neither(String(Math.round(CRITERIA.helpsAtLeast * 100)))}</span>{verdict(s.criteria.neitherHelps)}</li>
        </ul>
      </section>
      <section>
        <h2>{t.table}</h2>
        <div className="panel-table-wrap">
          <table className="panel-table">
            <thead>
              <tr><th /><th>{t.cols.seen}</th><th>{t.cols.finished}</th><th>{t.cols.solved}</th><th>{t.cols.quiz}</th><th>{t.cols.predictions}</th><th>{t.cols.seconds}</th><th>{t.cols.runs}</th><th>{t.cols.stars}</th><th>{t.cols.prefers}</th></tr>
            </thead>
            <tbody>
              {row(t.groups["2d"], s.byVersion["2d"], true)}
              {row(t.groups.city, s.byVersion.city, true)}
              {(["starting", "experienced"] as const).flatMap((st) => (["2d", "city"] as const).map((v) => row(`${t.groups[st]} · ${t.groups[v]}`, s.byStratum[st][v])))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="muted">{t.commands}</p>
    </main>
  );
}
