"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { getSubject } from "@/content/taxonomy";
import { cseReadiness, paceHistory, subjectTrends, type Readiness, type TrendPoint } from "@/lib/analytics";
import { formatDateTime } from "@/lib/format";
import { useHydrated, useStoredState } from "@/lib/store";

function Sparkline({ points, label }: { points: TrendPoint[]; label: string }) {
  const w = 160, h = 40;
  const xs = points.map((_, i) => (points.length === 1 ? w / 2 : (i / (points.length - 1)) * (w - 8) + 4));
  const ys = points.map((p) => h - 4 - (p.pct / 100) * (h - 8));
  const path = xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  const y80 = h - 4 - 0.8 * (h - 8);
  return <svg className="spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label}>
    <line x1="0" x2={w} y1={y80} y2={y80} className="spark-ref"/>
    <path d={path} className="spark-line"/>
    {xs.map((x, i) => <circle key={i} cx={x} cy={ys[i]} r="2.6" className="spark-dot"/>)}
  </svg>;
}

const BAND: Record<Readiness["band"], { text: string; cls: string }> = {
  "not-enough": { text: "Not enough practice yet (answer at least 50 items at this level)", cls: "" },
  below: { text: "Below 75% of items correct", cls: "tag--bad" },
  borderline: { text: "Around the 75–85% range", cls: "" },
  above: { text: "85% of items or more correct", cls: "tag--good" },
};

export default function AnalyticsView() {
  const state = useStoredState(); const hydrated = useHydrated(); const { lang } = useLanguage();
  if (!hydrated) return <p className="muted"><T text="Loading your set…"/></p>;
  const trends = subjectTrends(state.sessions);
  const pace = paceHistory(state.sessions);
  const ready = [cseReadiness(state.sessions, "cse-pro"), cseReadiness(state.sessions, "cse-sub")];
  if (!trends.length) return <section className="feature-card"><h2><T text="No submitted sets yet"/></h2><p><T text="Finish a practice set or mock and your accuracy and pace trends will appear here."/></p><Link className="btn btn--primary" href="/practice"><T text="Start a practice set"/></Link></section>;
  return <div className="stack">
    <section className="feature-card" aria-labelledby="ready-h">
      <h2 id="ready-h"><T text="Practice readiness (CSE)"/></h2>
      <div className="feature-grid">{ready.map((r) => <div key={r.track} className="analytics-tile" data-track={r.track}>
        <p className="control">{getTrackName(r.track)}</p>
        <p className="analytics-big">{r.pct === null ? "—" : `${r.pct}%`}</p>
        <p><span className={`tag ${BAND[r.band].cls}`}><T text={BAND[r.band].text}/></span></p>
        <p className="small muted">{r.basis} <T text="recent items"/> · {r.mocks} <T text="full mocks"/></p>
      </div>)}</div>
      <p className="note"><T text="How to read this: CSC requires a general rating of at least 80.00 but does not publish how raw scores convert to that rating, so 80% of items correct is not the same as passing. Treat this only as a practice yardstick. DICT: no verified passing rule is shown here, only your accuracy."/></p>
    </section>
    <section className="feature-card" aria-labelledby="trend-h">
      <h2 id="trend-h"><T text="Accuracy by subject"/></h2>
      <p className="small muted"><T text="Each dot is one submitted set (last 10). The faint line marks 80% of items. Weakest recent subjects first."/></p>
      <div className="table-wrap"><table className="data-table analytics-table"><thead><tr><th scope="col"><T text="Subject"/></th><th scope="col"><T text="Trend"/></th><th scope="col"><T text="Last 3 sets"/></th><th scope="col"><T text="All time"/></th><th scope="col"><T text="Items"/></th></tr></thead>
        <tbody>{trends.map((t) => <tr key={t.subject}><td>{getSubject(t.subject).title}</td><td><Sparkline points={t.points} label={`${getSubject(t.subject).short}: ${t.points.map((p) => p.pct + "%").join(", ")}`}/></td><td className="num">{t.recentPct}%</td><td className="num">{t.overallPct}%</td><td className="num">{t.total}</td></tr>)}</tbody></table></div>
    </section>
    <section className="feature-card" aria-labelledby="pace-h">
      <h2 id="pace-h"><T text="Pace (seconds per item)"/></h2>
      <p className="small muted"><T text="Elapsed time from start to submit divided by the number of items. The official pace is the published CSE time limit divided by the scored items, an upper bound because that time also covers the 20 EDQ items."/></p>
      <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col"><T text="Set"/></th><th scope="col"><T text="Submitted"/></th><th scope="col"><T text="Your pace"/></th><th scope="col"><T text="Official pace"/></th></tr></thead>
        <tbody>{[...pace].reverse().map((p) => <tr key={p.id}><td>{p.label}{p.timed ? "" : ` (${translate("untimed", lang)})`}</td><td>{formatDateTime(p.at)}</td><td className="num"><span className={p.officialSec !== null && p.secPerItem > p.officialSec ? "tag tag--bad" : ""}>{p.secPerItem}s</span></td><td className="num">{p.officialSec === null ? "—" : `${p.officialSec}s`}</td></tr>)}</tbody></table></div>
    </section>
  </div>;
}
function getTrackName(t: "cse-pro" | "cse-sub") { return t === "cse-pro" ? "CSE Professional" : "CSE Subprofessional"; }
