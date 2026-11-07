"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import QuestionBody, { ChoiceReview, Explanation } from "@/components/QuestionBody";
import { getSubject, getTrack, skillLabel } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { formatDateTime, formatMinutes, pct, plural } from "@/lib/format";
import { isGeneratedId } from "@/lib/generators";
import { outcomeAt, scoreSession, selectQuestions, type Outcome, type Session } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { startSession } from "@/lib/session-actions";
import { toggleBookmark } from "@/lib/storage";
import { updateState } from "@/lib/store";
import styles from "./session.module.css";

type Filter = "all" | Outcome | "flagged";

const OUTCOME_TAG: Record<Outcome, { text: string; cls: string }> = {
  correct: { text: "Correct", cls: "tag--good" },
  incorrect: { text: "Incorrect", cls: "tag--bad" },
  unanswered: { text: "Not answered", cls: "" },
};

export default function Results({ session, bookmarks }: { session: Session; bookmarks: string[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const score = useMemo(() => scoreSession(session), [session]);
  const outcomes = useMemo(() => session.questionIds.map((_, i) => outcomeAt(session, i)), [session]);
  const usedSec = Math.round(((session.submittedAt ?? session.startedAt) - session.startedAt) / 1000);
  const timedOut = session.timeLimitSec !== null && usedSec >= session.timeLimitSec;
  const weakSkills = score.bySkill.filter((s) => s.total >= 2 && s.correct / s.total < 0.6);

  const retryIds = session.questionIds.filter((_, i) => outcomes[i] !== "correct");

  const retry = () => {
    const id = startSession({
      label: `Retry · ${plural(retryIds.length, "item")} from “${session.label}”`,
      track: session.track,
      subjects: session.subjects,
      questionIds: retryIds,
      timeLimitSec: null,
    });
    router.push(`/session/${id}`);
  };

  const again = () => {
    if (session.track === "mixed") return;
    const seed = newSeed();
    const generated = session.questionIds.some(isGeneratedId);
    const ids = selectQuestions({
      track: session.track,
      subjects: session.subjects,
      count: session.questionIds.length,
      seed,
      includeGenerated: generated,
    });
    const perItem = session.timeLimitSec ? session.timeLimitSec / session.questionIds.length : null;
    const id = startSession({
      label: session.label.replace(/^Retry · /, ""),
      track: session.track,
      subjects: session.subjects,
      questionIds: ids,
      timeLimitSec: perItem ? Math.round(perItem * ids.length) : null,
      seed,
    });
    router.push(`/session/${id}`);
  };

  const visible = session.questionIds
    .map((id, i) => ({ id, i }))
    .filter(({ i }) =>
      filter === "all" ? true : filter === "flagged" ? session.flagged[i] : outcomes[i] === filter,
    );

  const counts: Record<Filter, number> = {
    all: score.total,
    correct: score.correct,
    incorrect: score.incorrect,
    unanswered: score.unanswered,
    flagged: score.flagged,
  };

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">
          Results · {session.track === "mixed" ? "Review set" : getTrack(session.track).name}
        </p>
        <h1>
          <span className="num">
            {score.correct} of {score.total}
          </span>{" "}
          correct
        </h1>
        <p className="lede">
          {session.label}. Submitted {formatDateTime(session.submittedAt!)} after {formatMinutes(usedSec)}
          {timedOut ? " — time ran out and the set was submitted automatically" : ""}.
        </p>
        <div className="row">
          {retryIds.length ? (
            <button type="button" className="btn" onClick={retry}>
              Retry {plural(retryIds.length, "missed item")}
            </button>
          ) : null}
          {session.track !== "mixed" ? (
            session.kind === "mock" ? (
              <Link className="btn btn--quiet" href="/mock">
                Another full-length mock
              </Link>
            ) : (
              <button type="button" className="btn btn--quiet" onClick={again}>
                New set, same settings
              </button>
            )
          ) : null}
          <Link className="btn btn--quiet" href="/">
            Back to study desk
          </Link>
        </div>
      </header>

      <section className="section" aria-labelledby="sum-h">
        <h2 id="sum-h" className="visually-hidden">
          Summary
        </h2>
        <dl className={styles.statRow}>
          <div>
            <dt>Score</dt>
            <dd className="num">{score.percent}%</dd>
          </div>
          <div>
            <dt>Incorrect</dt>
            <dd className="num">{score.incorrect}</dd>
          </div>
          <div>
            <dt>Not answered</dt>
            <dd className="num">{score.unanswered}</dd>
          </div>
          <div>
            <dt>Time used</dt>
            <dd className="num">{formatMinutes(usedSec)}</dd>
          </div>
        </dl>
        <p className="note" style={{ marginTop: "var(--space-4)" }}>
          This is a raw practice score on {plural(score.total, "item")}. It does not predict a CSC general
          rating, which is not a simple percentage of correct answers.
          {session.kind === "mock"
            ? " The mock covers the scored items only; the unscored EDQ questionnaire is not part of it, and its subject mix is ours, not CSC's."
            : ""}
        </p>
      </section>

      <section className="section" aria-labelledby="break-h">
        <div className="section-head">
          <h2 id="break-h">By subject</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col" className="num">
                  Correct
                </th>
                <th scope="col" style={{ width: "40%" }}>
                  <span className="visually-hidden">Share correct</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {score.bySubject.map((b) => (
                <tr key={b.subject}>
                  <td>
                    <Link href={`/learn/${b.subject}`}>{getSubject(b.subject).title}</Link>
                  </td>
                  <td className="num">
                    {b.correct}/{b.total} <span className="muted">({pct(b.correct, b.total)})</span>
                  </td>
                  <td>
                    <div className="meter" aria-hidden="true">
                      <span style={{ width: `${(b.correct / b.total) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {weakSkills.length ? (
          <p className="small" style={{ marginTop: "var(--space-3)" }}>
            <strong>Worth revisiting:</strong>{" "}
            {weakSkills.map((s, idx) => (
              <span key={`${s.subject}-${s.skill}`}>
                {idx > 0 ? ", " : ""}
                {skillLabel(s.subject, s.skill)} ({s.correct}/{s.total})
              </span>
            ))}
            .
          </p>
        ) : null}
      </section>

      <section className="section" aria-labelledby="rev-h">
        <div className="section-head">
          <h2 id="rev-h">Answers and explanations</h2>
          <div className="segmented" role="radiogroup" aria-label="Show">
            {(["all", "incorrect", "unanswered", "flagged", "correct"] as Filter[]).map((f) => (
              <label key={f}>
                <input type="radio" name="filter" checked={filter === f} onChange={() => setFilter(f)} />
                <span>
                  {f === "all" ? "All" : f === "unanswered" ? "Not answered" : f[0].toUpperCase() + f.slice(1)}{" "}
                  <span className="num">({counts[f]})</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="muted">No items in this view.</p>
        ) : (
          <ol className={styles.reviewList}>
            {visible.map(({ id, i }) => {
              const q = resolveQuestion(id)!;
              const o = outcomes[i];
              const marked = bookmarks.includes(id);
              return (
                <li key={id} className={styles.reviewItem}>
                  <div className={styles.itemHead}>
                    <p className="eyebrow num">Item {i + 1}</p>
                    <div className="row">
                      <span className={`tag ${OUTCOME_TAG[o].cls}`}>{OUTCOME_TAG[o].text}</span>
                      {session.flagged[i] ? <span className="tag tag--ochre">Flagged</span> : null}
                      <span className="tag">{getSubject(q.subject).short}</span>
                      <button
                        type="button"
                        className="btn btn--quiet btn--small"
                        aria-pressed={marked}
                        onClick={() => updateState((st) => toggleBookmark(st, id))}
                      >
                        {marked ? "Bookmarked" : "Bookmark"}
                      </button>
                    </div>
                  </div>
                  <QuestionBody q={q} />
                  <ChoiceReview q={q} order={session.order[i]} picked={session.answers[i]} />
                  <Explanation q={q} />
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
