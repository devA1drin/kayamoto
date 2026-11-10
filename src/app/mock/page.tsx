
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import Cite from "@/components/Cite";
import MockStart from "@/components/mock/MockStart";
import { cseFormat, LAST_VERIFIED } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { MOCK_BLUEPRINT, mockFormat, mockShortfalls, type CseTrack } from "@/lib/quiz";

export const metadata: Metadata = {
  title: "Full-length CSE mock",
  description:
    "Timed full-length practice for the CSE Professional (150 items, 3 h 10 min) and Subprofessional (145 items, 2 h 40 min).",
};

const LEVELS: CseTrack[] = ["cse-pro", "cse-sub"];

export default function MockPage() {
  return (
    <div className="page">
      <header className="form-head">
        <div className="form-head__control">
          <span className="control"><T text="Form CC-04 · Full mock examination"/></span>
          <span className="control"><T text="Facts rev. "/>{LAST_VERIFIED}</span>
        </div>
        <div className="form-head__body">
        <p className="eyebrow"><T text="Practice"/></p>
        <h1><T text="Full-length CSE mock"/></h1>
        <p className="lede"><T text=" One sitting, the official number of scored items and the official time limit. Every item is different within a mock, and each new mock draws a fresh selection from the bank. "/></p>
      </div>
      </header>

      <section className="section" aria-labelledby="why-h">
        <div className="section-head">
          <h2 id="why-h"><T text="Why 150 and 145, not 170 and 165"/></h2>
        </div>
        <div className="stack" style={{ maxWidth: "66ch" }}>
          <p><T text=" The 170 and 165 figures are the totals printed for the whole examination. Each includes 20 items of the Examinee Descriptive Questionnaire (EDQ), a questionnaire about the examinee that is not scored. The scored part, the test proper, is 150 items for Professional and 145 for Subprofessional. "/></p>
          <Cite ids={cseFormat.sourceIds} />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col"><T text="Level"/></th>
                  <th scope="col"><T text="Scored items"/></th>
                  <th scope="col"><T text="EDQ (not scored)"/></th>
                  <th scope="col"><T text="Total"/></th>
                  <th scope="col"><T text="Time limit"/></th>
                </tr>
              </thead>
              <tbody>
                {cseFormat.levels.map((l) => (
                  <tr key={l.track}>
                    <th scope="row">{l.level}</th>
                    <td>{l.testProper}</td>
                    <td>{l.edq}</td>
                    <td>{l.total}</td>
                    <td>{l.timeLimit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note"><T text=" The mock simulates the scored items only. It does not reproduce the EDQ, and this site never asks for your personal details. "/></p>
        </div>
      </section>

      {LEVELS.map((track) => {
        const t = getTrack(track);
        const fmt = mockFormat(track);
        const short = mockShortfalls(track);
        return (
          <section key={track} className="section" aria-labelledby={`${track}-h`}>
            <div className="section-head">
              <h2 id={`${track}-h`}><T text={t.name}/></h2>
              <span className="small muted">
                {fmt.items}<T text=" items · "/>{fmt.timeLimit}
              </span>
            </div>
            <div className="stack">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col"><T text="Part"/></th>
                      <th scope="col"><T text="Items in the mock"/></th>
                      <th scope="col"><T text="Items in the bank"/></th>
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_BLUEPRINT[track].map((p) => (
                      <tr key={p.subject}>
                        <th scope="row">{getSubject(p.subject).title}</th>
                        <td>{p.count}</td>
                        <td>{questionsForTrack(track, [p.subject]).length}</td>
                      </tr>
                    ))}
                    <tr>
                      <th scope="row"><T text="Total"/></th>
                      <td>{fmt.items}</td>
                      <td>{questionsForTrack(track).length}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="small muted"><T text="Our practice mix. CSC does not publish how many items each subject has."/></p>
              {short.length ? (
                <p className="note"><T text=" Not available yet: the bank needs more items in"/><T text={" "}/>
                  {short.map((s) => `${getSubject(s.subject).short} (${s.have} of ${s.need})`).join(", ")}<T text=". "/></p>
              ) : (
                <MockStart track={track} />
              )}
            </div>
          </section>
        );
      })}

      <section className="section" aria-labelledby="read-h">
        <div className="section-head">
          <h2 id="read-h"><T text="Reading your result"/></h2>
        </div>
        <ul className="ruled-list" style={{ maxWidth: "66ch" }}>
          <li><T text=" The result shows the percent of items you answered correctly. It is not a CSC general rating. CSC passes examinees with a general rating of at least 80.00 and does not publish how raw scores convert to that rating. "/></li>
          <li><T text=" Items appear part by part in the order above, which is our choice. Items that share a reading passage or table are kept together. "/></li>
          <li><T text=" The mock uses written items only, not generated number drills. The bank is still finite, so later mocks will repeat some items you have seen. "/></li>
          <li><T text=" For shorter or untimed work, "/><Link href="/practice"><T text="build a practice set"/></Link><T text=" instead. "/></li>
        </ul>
      </section>
    </div>
  );
}
