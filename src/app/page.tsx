import Link from "next/link";
import QuickStart from "@/components/QuickStart";
import { ResumeBanner, ReviewSummary, TrackRecordCell } from "@/components/desk/DeskLocal";
import styles from "@/components/desk/Desk.module.css";
import { handsOnTasks } from "@/content/handson";
import { cseFormat, LAST_VERIFIED } from "@/content/sources";
import { tracks } from "@/content/taxonomy";
import type { TrackId } from "@/content/types";
import { formatIsoDate } from "@/lib/format";
import { questionsForTrack } from "@/lib/bank";

function formatLines(id: TrackId): [string, string] {
  const level = cseFormat.levels.find((l) => l.track === id);
  if (level) return [`${level.total} items: ${level.testProper} scored + ${level.edq} EDQ`, level.timeLimit];
  return ["Written diagnostic, then hands-on", "Item count and time not verified"];
}

export default function DeskPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Study desk</p>
        <h1>Review for the Civil Service Exam and the DICT proficiency exam</h1>
        <p className="lede">
          Pick a track, read the notes for one subject, then test yourself with a short set or a
          full-length timed mock. Every answer comes with an explanation, and your mistakes are kept for review.
        </p>
      </header>

      <ResumeBanner />

      <section className="section" aria-labelledby="tracks-h">
        <div className="section-head">
          <h2 id="tracks-h">Tracks</h2>
          <span className="small muted">Formats checked {formatIsoDate(LAST_VERIFIED)}</span>
        </div>
        <div className={styles.tracks}>
          {tracks.map((t) => {
            const bank = questionsForTrack(t.id).length;
            return (
              <article key={t.id} className={styles.trackRow}>
                <div className="stack-sm">
                  <h3 className={styles.trackName}>
                    <Link href={`/tracks/${t.slug}`}>{t.name}</Link>
                  </h3>
                  <p className="small muted">{t.summary}</p>
                </div>
                <div className="stack-sm">
                  <p className="eyebrow">Exam format</p>
                  <p className={styles.factLine}>{formatLines(t.id)[0]}</p>
                  <p className="small muted">{formatLines(t.id)[1]}</p>
                </div>
                <div className="stack-sm">
                  <p className="eyebrow">Your record</p>
                  <TrackRecordCell track={t.id} />
                  <p className="small muted num">{bank} practice items in the bank</p>
                </div>
                <div className={styles.trackActions}>
                  <Link className="btn btn--small" href={`/tracks/${t.slug}`}>
                    Open track
                  </Link>
                  <QuickStart track={t.id} count={10}>
                    Quick 10-item set
                  </QuickStart>
                  {t.id !== "dict" ? (
                    <Link className="btn btn--quiet btn--small" href={`/mock#${t.id}-h`}>
                      Full-length mock
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="review-h">
        <div className="section-head">
          <h2 id="review-h">Your review queue</h2>
          <Link className="small" href="/history">
            All history
          </Link>
        </div>
        <ReviewSummary />
      </section>

      <section className="section" aria-labelledby="plan-h">
        <div className="section-head">
          <h2 id="plan-h">A study routine that works</h2>
        </div>
        <ol className={styles.plan}>
          <li>
            <p>
              <strong>Read one subject&apos;s notes.</strong>{" "}
              <span className="muted">Each lesson has rules, worked examples and common traps.</span>
            </p>
          </li>
          <li>
            <p>
              <strong>Do a 10-item set on that subject.</strong>{" "}
              <span className="muted">Untimed first; aim for understanding.</span>
            </p>
          </li>
          <li>
            <p>
              <strong>Read every explanation, including for items you got right.</strong>{" "}
              <span className="muted">A lucky guess is still a gap.</span>
            </p>
          </li>
          <li>
            <p>
              <strong>Retry your mistakes a day later.</strong>{" "}
              <span className="muted">Then move to mixed, timed sets at the official pace.</span>
            </p>
          </li>
        </ol>
      </section>

      <section className="section" aria-labelledby="dict-h">
        <div className="section-head">
          <h2 id="dict-h">Preparing for the DICT hands-on stage?</h2>
        </div>
        <p className="muted" style={{ maxWidth: "62ch" }}>
          {handsOnTasks.length} original programming briefs with requirements, sample input and output,
          a practice rubric and self-checks — from a one-hour warm-up to a six-hour rehearsal. Nothing is
          auto-graded; you assess your own work against the checklist.
        </p>
        <p style={{ marginTop: "var(--space-3)" }}>
          <Link href="/hands-on">Browse hands-on exercises</Link>
        </p>
      </section>
    </div>
  );
}
