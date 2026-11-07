import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BasisTag from "@/components/BasisTag";
import Cite from "@/components/Cite";
import QuickStart from "@/components/QuickStart";
import { TrackRecordCell } from "@/components/desk/DeskLocal";
import { cseFormat, dictFacts } from "@/content/sources";
import { getSubject, trackBySlug, tracks } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { officialPaceSec } from "@/lib/quiz";
import styles from "./track.module.css";

export function generateStaticParams() {
  return tracks.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tracks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = trackBySlug(slug);
  return t ? { title: t.name, description: t.summary } : {};
}

async function TrackPageContent({ params }: { params: PageProps<"/tracks/[slug]">["params"] }) {
  const { slug } = await params;
  const track = trackBySlug(slug);
  if (!track) notFound();

  const level = cseFormat.levels.find((l) => l.track === track.id);
  const bankTotal = questionsForTrack(track.id).length;
  const pace = officialPaceSec(track.id);

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">{track.body}</p>
        <h1>{track.name}</h1>
        <p className="lede">{track.summary}</p>
        <div className="row">
          <Link className="btn" href={`/practice?track=${track.id}`}>
            Build a practice set
          </Link>
          <QuickStart track={track.id} count={10} className="btn btn--quiet">
            Quick 10-item set
          </QuickStart>
          <span className="small muted">
            Your record: <TrackRecordCell track={track.id} />
          </span>
        </div>
      </header>

      <section className="section" aria-labelledby="format-h">
        <div className="section-head">
          <h2 id="format-h">Examination format</h2>
        </div>
        {level ? (
          <div className="stack">
            <div className="table-wrap">
              <table className="data-table">
                <tbody>
                  <tr>
                    <th scope="row">Scored items (test proper)</th>
                    <td>{level.testProper}</td>
                  </tr>
                  <tr>
                    <th scope="row">Examinee Descriptive Questionnaire (EDQ)</th>
                    <td>{level.edq}</td>
                  </tr>
                  <tr>
                    <th scope="row">Total items on the booklet</th>
                    <td>{level.total}</td>
                  </tr>
                  <tr>
                    <th scope="row">Time limit</th>
                    <td>{level.timeLimit}</td>
                  </tr>
                  <tr>
                    <th scope="row">Passing requirement</th>
                    <td>{cseFormat.passing}</td>
                  </tr>
                  <tr>
                    <th scope="row">Eligibility conferred</th>
                    <td>{level.eligibility}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="note">
              <strong>Not 170 items at both levels.</strong> The Subprofessional booklet has 165 items. In both
              levels, 20 of those items are the Examinee Descriptive Questionnaire: personal-data items, not scored
              questions. {cseFormat.conversionNote}
            </p>
            <Cite ids={cseFormat.sourceIds} />
          </div>
        ) : (
          <div className="stack">
            <ol className={styles.stages}>
              {dictFacts.stages.map((s) => (
                <li key={s.name}>
                  <p className="eyebrow">{s.kind}</p>
                  <h3>{s.name}</h3>
                  <p className="small muted">{s.detail}</p>
                </li>
              ))}
            </ol>
            <p className="note">
              <strong>Confirm before you plan.</strong> {dictFacts.caveat}
            </p>
            <p className="small">{dictFacts.eligibility}</p>
            <Cite ids={dictFacts.sourceIds} />
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="cov-h">
        <div className="section-head">
          <h2 id="cov-h">{track.id === "dict" ? "Diagnostic coverage" : "Coverage"}</h2>
          <span className="small muted num">{bankTotal} practice items across these subjects</span>
        </div>
        <ul className="ruled-list">
          {track.subjects.map((id) => {
            const s = getSubject(id);
            const n = questionsForTrack(track.id, [id]).length;
            return (
              <li key={id} className={styles.subjectRow}>
                <div className="stack-sm">
                  <div className="row">
                    <h3>
                      <Link href={`/learn/${id}`} className={styles.subjectLink}>
                        {s.title}
                      </Link>
                    </h3>
                    <BasisTag basis={s.coverageBasis} />
                    {s.tracks.length === 1 && track.id !== "dict" ? (
                      <span className="tag">{track.short} only</span>
                    ) : null}
                  </div>
                  <p className="small muted">
                    {s.givenIn !== "—" ? `Given in ${s.givenIn}. ` : ""}
                    {s.scope}
                  </p>
                </div>
                <div className={styles.subjectActions}>
                  <span className="small num muted">{n} items</span>
                  <Link className="btn btn--quiet btn--small" href={`/learn/${id}`}>
                    Notes
                  </Link>
                  <Link className="btn btn--quiet btn--small" href={`/practice?track=${track.id}&subject=${id}`}>
                    Practise
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
        {track.id === "dict" ? (
          <p className="small muted" style={{ marginTop: "var(--space-3)" }}>
            The 2023 FAQ copy lists eight diagnostic areas: program simulation, number systems, data structures,
            SDLC, OOP concepts, networking concepts, file access methods and database concepts. ICT trends is
            included here as extra study because it appeared in the outline supplied to us; it is not in that list.
          </p>
        ) : null}
      </section>

      {track.id === "dict" ? (
        <section className="section" aria-labelledby="ho-h">
          <div className="section-head">
            <h2 id="ho-h">Hands-on stage</h2>
          </div>
          <p className="muted" style={{ maxWidth: "62ch" }}>
            The 2023 FAQ copy names data manipulation, file handling and database manipulation as hands-on areas.
            Practise them with written briefs and self-checks — this site does not run or grade code.
          </p>
          <p style={{ marginTop: "var(--space-3)" }}>
            <Link href="/hands-on">Open the hands-on exercises</Link>
          </p>
        </section>
      ) : (
        <section className="section" aria-labelledby="full-h">
          <div className="section-head">
            <h2 id="full-h">Full-length mock</h2>
          </div>
          <div className="stack">
            <p className="muted" style={{ maxWidth: "62ch" }}>
              {level?.testProper} different items in {level?.timeLimit}, the official scored count and time limit.
              The booklet total of {level?.total} also includes {level?.edq} EDQ items, a questionnaire that is not
              scored and is not simulated here. The bank has {bankTotal} hand-written items for this level, so each
              mock is a fresh draw. For timed work on fewer items, the official pace is about {pace} seconds per
              item.
            </p>
            <div className="row">
              <Link className="btn" href={`/mock#${track.id}-h`}>
                Full-length mock
              </Link>
              <Link className="btn btn--quiet" href={`/practice?track=${track.id}&timer=official`}>
                Timed set at the official pace
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// Params are read inside Suspense so navigation can show the static shell instantly.
// Known params are prerendered at build time, so the fallback is rarely seen.
export default function TrackPage({ params }: PageProps<"/tracks/[slug]">) {
  return (
    <Suspense fallback={<div className="page" aria-busy="true" />}>
      <TrackPageContent params={params} />
    </Suspense>
  );
}
