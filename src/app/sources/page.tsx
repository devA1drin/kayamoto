
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import { cseFormat, dictFacts, LAST_VERIFIED, sources } from "@/content/sources";
import FormHead from "@/components/FormHead";
import { formatIsoDate } from "@/lib/format";
import styles from "./sources.module.css";

export const metadata: Metadata = {
  title: "Sources and exam formats",
  description: "Where every exam fact on this site comes from, with dates.",
};

const KIND = {
  official: { text: "Official" },
  "secondary-copy": { text: "Third-party copy" },
  "user-provided": { text: "Unverified" },
} as const;

const refNo = (id: string) => `S-${String(sources.findIndex((x) => x.id === id) + 1).padStart(2, "0")}`;

export default function SourcesPage() {
  return (
    <div className={`page ${styles.page}`}>
      <FormHead
        form="09"
        section="Citation register"
        eyebrow="Reference"
        title="Sources and exam formats"
        lede={`Facts on this site were last checked on ${formatIsoDate(LAST_VERIFIED)}. Rules change between examination rounds — read the current announcement from CSC or DICT before exam day.`}
      >
        <p className={styles.regKey}>
          {sources.length}<T text=" documents registered · "/>{sources.filter((x) => x.kind === "official").length}<T text=" official ·"/><T text={" "}/>
          {sources.filter((x) => x.kind !== "official").length}<T text=" copy or unverified "/></p>
      </FormHead>

      <section className="section" aria-labelledby="cse-h">
        <div className="section-head">
          <h2 id="cse-h"><T text="Career Service Examination (pen and paper)"/></h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col"><T text="Level"/></th>
                <th scope="col" className="num"><T text=" Scored items "/></th>
                <th scope="col" className="num"><T text=" EDQ "/></th>
                <th scope="col" className="num"><T text=" Total "/></th>
                <th scope="col"><T text="Time limit"/></th>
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
          <li><T text="Passing: "/>{cseFormat.passing}</li>
          <li>{cseFormat.edqNote}</li>
          <li>{cseFormat.conversionNote}</li>
          <li><T text=" Both levels: General Information, Verbal Ability (English and Filipino) and Numerical Ability. Professional adds Analytical Ability; Subprofessional adds Clerical Ability (filing, spelling). "/></li>
        </ul>
      </section>

      <section className="section" aria-labelledby="dict-h">
        <div className="section-head">
          <h2 id="dict-h"><T text="DICT ICT Proficiency examination"/></h2>
        </div>
        <ul className="stack-sm">
          {dictFacts.stages.map((s) => (
            <li key={s.name}>
              <strong>{s.name}<T text="."/></strong> {s.detail}
            </li>
          ))}
          <li>{dictFacts.eligibility}</li>
        </ul>
        <p className="note" style={{ marginTop: "var(--space-4)" }}>
          <strong><T text="What we could not verify."/></strong> {dictFacts.caveat}
        </p>
      </section>

      <section className={styles.errata} aria-labelledby="corr-h">
        <h2 id="corr-h" className={styles.errataTitle}><T text=" Errata — common claims, corrected "/></h2>
        <table className={styles.errataTable}>
          <thead>
            <tr>
              <th scope="col"><T text="For"/></th>
              <th scope="col"><T text="Read"/></th>
            </tr>
          </thead>
          <tbody>
              <tr>
                <td><T text="“Both CSE levels have 170 items.”"/></td>
                <td><T text="Professional has 170 (150 scored + 20 EDQ); Subprofessional has 165 (145 scored + 20 EDQ)."/></td>
              </tr>
              <tr>
                <td><T text="“You need 80% correct to pass.”"/></td>
                <td><T text=" CSC requires a general rating of at least 80.00. CSC does not publish how raw scores convert to that rating. "/></td>
              </tr>
              <tr>
                <td><T text="“Each subject has a fixed number of items.”"/></td>
                <td><T text="The announcements list the subjects but not an item count per subject."/></td>
              </tr>
              <tr>
                <td><T text="“ICT trends is part of the DICT diagnostic.”"/></td>
                <td><T text="It is not in the 2023 coverage list we could read. It is offered here as supplementary study."/></td>
              </tr>
            </tbody>
        </table>
      </section>

      <section className={styles.register} aria-labelledby="list-h">
        <div className={styles.registerBar}>
          <h2 id="list-h"><T text="Register of documents"/></h2>
          <span className="control"><T text="Ref · kind · document · dated · checked"/></span>
        </div>
        <ol className={styles.regList}>
          {sources.map((s) => (
            <li key={s.id} id={s.id} className={styles.regRow} data-kind={s.kind}>
              <span className={styles.regRef}>{refNo(s.id)}</span>
              <div className={styles.regMain}>
                <p className={styles.regTitle}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                      <span className="visually-hidden"><T text=" (opens in a new tab)"/></span>
                    </a>
                  ) : (
                    s.title
                  )}
                </p>
                <p className={styles.regPub}>{s.publisher}</p>
                <p className={styles.regNote}>{s.note}</p>
              </div>
              <dl className={styles.regMeta}>
                <div>
                  <dt><T text="Kind"/></dt>
                  <dd>
                    <span className={styles.kind}>{KIND[s.kind].text}</span>
                  </dd>
                </div>
                <div>
                  <dt><T text="Dated"/></dt>
                  <dd>{s.documentDate}</dd>
                </div>
                <div>
                  <dt><T text="Checked"/></dt>
                  <dd>{formatIsoDate(s.lastChecked)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
