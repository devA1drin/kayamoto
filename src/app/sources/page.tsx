import type { Metadata } from "next";
import { cseFormat, dictFacts, LAST_VERIFIED, sources } from "@/content/sources";
import { formatIsoDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Sources and exam formats",
  description: "Where every exam fact on this site comes from, with dates.",
};

const KIND = {
  official: { text: "Official", cls: "tag--teal" },
  "secondary-copy": { text: "Third-party copy", cls: "tag--ochre" },
  "user-provided": { text: "Unverified", cls: "" },
} as const;

export default function SourcesPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Reference</p>
        <h1>Sources and exam formats</h1>
        <p className="lede">
          Facts on this site were last checked on {formatIsoDate(LAST_VERIFIED)}. Rules change between
          examination rounds — read the current announcement from CSC or DICT before exam day.
        </p>
      </header>

      <section className="section" aria-labelledby="cse-h">
        <div className="section-head">
          <h2 id="cse-h">Career Service Examination (pen and paper)</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Level</th>
                <th scope="col" className="num">
                  Scored items
                </th>
                <th scope="col" className="num">
                  EDQ
                </th>
                <th scope="col" className="num">
                  Total
                </th>
                <th scope="col">Time limit</th>
              </tr>
            </thead>
            <tbody>
              {cseFormat.levels.map((l) => (
                <tr key={l.level}>
                  <td>{l.level}</td>
                  <td className="num">{l.testProper}</td>
                  <td className="num">{l.edq}</td>
                  <td className="num">{l.total}</td>
                  <td>{l.timeLimit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="stack-sm" style={{ marginTop: "var(--space-4)" }}>
          <li>Passing: {cseFormat.passing}</li>
          <li>{cseFormat.edqNote}</li>
          <li>{cseFormat.conversionNote}</li>
          <li>
            Both levels: General Information, Verbal Ability (English and Filipino) and Numerical Ability.
            Professional adds Analytical Ability; Subprofessional adds Clerical Ability (filing, spelling).
          </li>
        </ul>
      </section>

      <section className="section" aria-labelledby="dict-h">
        <div className="section-head">
          <h2 id="dict-h">DICT ICT Proficiency examination</h2>
        </div>
        <ul className="stack-sm">
          {dictFacts.stages.map((s) => (
            <li key={s.name}>
              <strong>{s.name}.</strong> {s.detail}
            </li>
          ))}
          <li>{dictFacts.eligibility}</li>
        </ul>
        <p className="note" style={{ marginTop: "var(--space-4)" }}>
          <strong>What we could not verify.</strong> {dictFacts.caveat}
        </p>
      </section>

      <section className="section" aria-labelledby="corr-h">
        <div className="section-head">
          <h2 id="corr-h">Common claims, corrected</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Often heard</th>
                <th scope="col">What the sources say</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>“Both CSE levels have 170 items.”</td>
                <td>Professional has 170 (150 scored + 20 EDQ); Subprofessional has 165 (145 scored + 20 EDQ).</td>
              </tr>
              <tr>
                <td>“You need 80% correct to pass.”</td>
                <td>
                  CSC requires a general rating of at least 80.00. CSC does not publish how raw scores convert to
                  that rating.
                </td>
              </tr>
              <tr>
                <td>“Each subject has a fixed number of items.”</td>
                <td>The announcements list the subjects but not an item count per subject.</td>
              </tr>
              <tr>
                <td>“ICT trends is part of the DICT diagnostic.”</td>
                <td>It is not in the 2023 coverage list we could read. It is offered here as supplementary study.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="list-h">
        <div className="section-head">
          <h2 id="list-h">Documents</h2>
        </div>
        <ul className="ruled-list">
          {sources.map((s) => (
            <li key={s.id} id={s.id} className="stack-sm" style={{ scrollMarginTop: 80 }}>
              <div className="row">
                <span className={`tag ${KIND[s.kind].cls}`}>{KIND[s.kind].text}</span>
                <span className="small muted">
                  {s.publisher} · document date: {s.documentDate} · checked {formatIsoDate(s.lastChecked)}
                </span>
              </div>
              <p style={{ fontWeight: 600 }}>
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.title}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ) : (
                  s.title
                )}
              </p>
              <p className="small muted">{s.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
