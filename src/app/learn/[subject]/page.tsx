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

  return (
    <div className={`page ${styles.layout}`}>
      <article className={styles.article} lang={isFil ? "fil" : undefined}>
        <header className="page-head">
          <p className="eyebrow">
            Notes ·{" "}
            {subject.tracks.map((t, i) => (
              <span key={t}>
                {i > 0 ? ", " : ""}
                <Link href={`/tracks/${getTrack(t).slug}`}>{getTrack(t).name}</Link>
              </span>
            ))}
          </p>
          <h1>{subject.title}</h1>
          {lesson ? <p className="lede">{lesson.summary}</p> : null}
          <div className="row">
            <BasisTag basis={subject.coverageBasis} />
            <span className="small muted">Scope: {subject.scope}</span>
          </div>
        </header>

        {lesson ? (
          <div className={styles.sections}>
            {lesson.sections.map((sec) => (
              <section key={sec.heading} className={styles.section}>
                <h2>{sec.heading}</h2>
                {sec.paragraphs?.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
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
                {sec.points ? (
                  <ul className={styles.points}>
                    {sec.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}

            {lesson.examples.length ? (
              <section className={styles.section}>
                <h2>{isFil ? "Halimbawang may paliwanag" : "Worked examples"}</h2>
                <div className="stack">
                  {lesson.examples.map((ex) => (
                    <div key={ex.problem} className={styles.example}>
                      <p className={styles.exProblem}>{ex.problem}</p>
                      <ol className={styles.steps}>
                        {ex.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                      <p className={styles.exAnswer}>
                        <span className="eyebrow">{isFil ? "Sagot" : "Answer"}</span> {ex.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {lesson.pitfalls.length ? (
              <section className={styles.section}>
                <h2>{isFil ? "Iwasan" : "Common traps"}</h2>
                <ul className={styles.points}>
                  {lesson.pitfalls.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : (
          <p className="muted">Notes for this subject have not been written yet.</p>
        )}
        <div style={{ marginTop: "var(--space-6)" }}>
          <Cite ids={subject.sourceIds} prefix="Coverage source" />
        </div>
      </article>

      <aside className={styles.aside} aria-label="Practice this subject">
        <div className={styles.asideInner}>
          <p className="eyebrow">Practise this subject</p>
          <p className="small muted num">{total} items in the bank</p>
          <table className={`data-table ${styles.skillTable}`}>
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
                {subject.tracks.length > 1 ? `10 items · ${getTrack(t).short}` : "Start 10 items"}
              </QuickStart>
            ))}
            <Link className="btn btn--quiet btn--small" href={`/bank?subject=${subject.id}`}>
              Browse these items
            </Link>
          </div>
        </div>
      </aside>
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
