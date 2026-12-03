
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BasisTag from "@/components/BasisTag";
import Cite from "@/components/Cite";
import QuickStart from "@/components/QuickStart";
import { lessonFor } from "@/content/lessons";
import { findSubject, getTrack, subjects } from "@/content/taxonomy";
import { countBySkill, questionsForSubject } from "@/lib/bank";
import Glossed from "@/components/glossary/Glossed";
import LessonNotes from "@/components/notes/LessonNotes";
import { glossaryAreasFor } from "@/content/glossary";
import styles from "./lesson.module.css";

export function generateStaticParams() {
  return subjects.map((s) => ({ subject: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[subject]">): Promise<Metadata> {
  const { subject } = await params;
  const s = findSubject(subject);
  return s ? { title: `${s.title} notes`, description: s.scope } : {};
}

async function LessonPageContent({ params }: { params: PageProps<"/learn/[subject]">["params"] }) {
  const { subject: id } = await params;
  const subject = findSubject(id);
  if (!subject) notFound();
  const lesson = lessonFor(subject.id);
  const skillCounts = countBySkill(subject.id);
  const total = questionsForSubject(subject.id).length;
  const isFil = subject.id === "verbal-fil";
  const used = new Set<string>();
  const areas = glossaryAreasFor(subject.id);

  const theme = subject.tracks.includes("dict")
    ? "dict"
    : subject.tracks.length === 1
      ? subject.tracks[0]
      : undefined;
  const label = isFil ? { ex: "Halimbawang may paliwanag", ans: "Sagot", traps: "Iwasan", note: "Tala" } : { ex: "Worked examples", ans: "Answer", traps: "Common traps", note: "Note" };

  return (
    <div className={styles.layout} data-track={theme}>
      <header className={styles.head}>
        <p className="control"><T text=" Study notes · "/>{subject.short}<T text=" ·"/><T text={" "}/>
          {subject.tracks.map((t, i) => (
            <span key={t}>
              <T text={i > 0 ? " / " : ""}/>
              <Link href={`/tracks/${getTrack(t).slug}`}>{getTrack(t).short}</Link>
            </span>
          ))}
        </p>
        <h1 className={styles.title}>{subject.title}</h1>
        {lesson ? <p className={styles.dek}>{lesson.summary}</p> : null}
        <div className="row">
          <BasisTag basis={subject.coverageBasis} />
          <span className="small muted"><T text="Scope: "/>{subject.scope}</span>
        </div>
      </header>

      <div className={styles.body}>
        <article className={styles.article} lang={isFil ? "fil" : undefined} data-note-scope={subject.id}>
          {lesson ? (
            <>
              {lesson.sections.map((sec, n) => (
                <section key={sec.heading} className={styles.section}>
                  <div className={styles.secMain}>
                    <h2>
                      <span className="sec-no"><T text="§"/>{n + 1}</span> {sec.heading}
                    </h2>
                    {sec.paragraphs?.map((p) => (
                      <p key={p.slice(0, 40)}><Glossed text={p} used={used} areas={areas}/></p>
                    ))}
                    {sec.table ? (
                      <div className="table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              {sec.table.head.map((h) => (
                                <th key={h} scope="col">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sec.table.rows.map((r) => (
                              <tr key={r.join("|")}>
                                {r.map((c, i) => (
                                  <td key={i}>{c}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                  {sec.points ? (
                    <aside className={styles.margin} aria-label={`${label.note}: ${sec.heading}`}>
                      <p className={styles.marginLabel}>{label.note}</p>
                      <ul>
                        {sec.points.map((p) => (
                          <li key={p}><Glossed text={p} used={used} areas={areas}/></li>
                        ))}
                      </ul>
                    </aside>
                  ) : null}
                </section>
              ))}

              {lesson.examples.length ? (
                <section className={styles.section}>
                  <div className={styles.secMain}>
                    <h2>
                      <span className="sec-no"><T text="§"/>{lesson.sections.length + 1}</span> {label.ex}
                    </h2>
                    {lesson.examples.map((ex, k) => (
                      <div key={ex.problem} className={styles.example}>
                        <p className={styles.exNo}>
                          <T text={isFil ? "Halimbawa" : "Example"}/> {k + 1}
                        </p>
                        <p className={styles.exProblem}>{ex.problem}</p>
                        <ol className={styles.steps}>
                          {ex.steps.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ol>
                        <p className={styles.exAnswer}>
                          <span className="eyebrow">{label.ans}</span> {ex.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {lesson.pitfalls.length ? (
                <section className={styles.section}>
                  <div className={styles.secMain}>
                    <h2>
                      <span className="sec-no"><T text="!"/></span> {label.traps}
                    </h2>
                    <ul className={styles.traps}>
                      {lesson.pitfalls.map((p) => (
                        <li key={p}><Glossed text={p} used={used} areas={areas}/></li>
                      ))}
                    </ul>
                  </div>
                </section>
              ) : null}
            </>
          ) : (
            <p className="muted"><T text="Notes for this subject have not been written yet."/></p>
          )}
          <div className={styles.cite}>
            <Cite ids={subject.sourceIds} prefix="Coverage source" />
          </div>
          <LessonNotes subject={subject.id} title={subject.title}/>
        </article>

        <aside className={styles.rail} aria-label="Practise this subject">
          <div className={styles.railInner}>
            <p className="eyebrow"><T text="Practise this subject"/></p>
            <p className="small muted num">{total}<T text=" items in the bank"/></p>
            <table className={styles.skillTable}>
              <tbody>
                {subject.skills.map((sk) => (
                  <tr key={sk.id}>
                    <td>{sk.label}</td>
                    <td className="num">{skillCounts[sk.id] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="stack-sm">
              {subject.tracks.map((t) => (
                <QuickStart
                  key={t}
                  track={t}
                  subjects={[subject.id]}
                  count={10}
                  label={`${subject.short} · ${getTrack(t).short}`}
                  className="btn btn--small"
                >
                  <T text={subject.tracks.length > 1 ? `10 items · ${getTrack(t).short}` : "Start 10 items"}/>
                </QuickStart>
              ))}
              <Link className="btn btn--quiet btn--small" href={`/bank?subject=${subject.id}`}><T text=" Browse these items "/></Link>
              <Link className="btn btn--quiet btn--small" href={`/print/${subject.id}`}><T text="Printable one-page sheet"/></Link>
              <Link className="btn btn--quiet btn--small" href="/glossary"><T text="Taglish glossary"/></Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

// Params are read inside Suspense so navigation can show the static shell instantly.
// Known params are prerendered at build time, so the fallback is rarely seen.
export default function LessonPage({ params }: PageProps<"/learn/[subject]">) {
  return (
    <Suspense fallback={<div className="page" aria-busy="true" />}>
      <LessonPageContent params={params} />
    </Suspense>
  );
}
