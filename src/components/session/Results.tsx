"use client";
import { T } from "@/components/features/LanguageProvider";


import Link from "next/link";
import WeakDrill from "@/components/features/WeakDrill";
import RoomSubmit from "@/components/rooms/RoomSubmit";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import QuestionBody, { ChoiceReview, Explanation, LETTERS } from "@/components/QuestionBody";
import Tutor, { type TutorLine } from "@/components/tutor/Tutor";
import { wrongNote } from "@/content/why-wrong";
import { getSubject, getTrack, skillLabel } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { formatDateTime, formatMinutes, pct, plural } from "@/lib/format";
import { isGeneratedId } from "@/lib/generators";
import { outcomeAt, scoreSession, selectQuestions, type Outcome, type Session } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { startSession } from "@/lib/session-actions";
import { toggleBookmark } from "@/lib/storage";
import { updateState } from "@/lib/store";
import { verdictFor } from "./feedback";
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
  const [tutorAt, setTutorAt] = useState<number | null>(null);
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
      study: true,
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
      study: session.mode === "study",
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

  const theme = session.track === "mixed" ? undefined : session.track;
  const tutorQ = tutorAt !== null ? resolveQuestion(session.questionIds[tutorAt])! : null;
  const tutorPick = tutorAt !== null ? session.answers[tutorAt] : null;
  const tutorLetter = (orig: number) => (tutorAt !== null ? LETTERS[session.order[tutorAt].indexOf(orig)] : "");
  const tutorVerdict =
    tutorQ && tutorPick !== null && tutorPick !== undefined ? verdictFor(tutorQ, tutorPick, tutorLetter) : null;
  const tutorLine: TutorLine | null = tutorQ
    ? {
        key: `${session.id}:r:${tutorAt}`,
        mood: tutorVerdict?.correct ? "correct" : "wrong",
        say: tutorVerdict
          ? tutorVerdict.say
          : `${tutorQ.lang === "fil" ? "Hindi nasagot." : "Not answered."} ${tutorQ.lang === "fil" ? "Ang sagot ay" : "The answer is"} ${tutorLetter(tutorQ.answer)}, “${tutorQ.choices[tutorQ.answer]}”. ${tutorQ.explanation}`,
        lang: tutorQ.lang,
      }
    : null;

  return (
    <div className={styles.sheet} data-track={theme}>
      {session.room ? <RoomSubmit session={session} /> : null}
      <header className={styles.scoreHead}>
        <div>
          <div className="form-head__control" style={{ padding: "8px 14px" }}>
            <span className="control"><T text="Score sheet · "/><T text={session.kind === "mock" ? "full-length mock" : "practice set"}/></span>
            <span className="control"><T text="Set "/>{session.id.slice(0, 6).toUpperCase()}</span>
          </div>
          <dl className={styles.scoreFields}>
            <div className={styles.wide}>
              <dt><T text="Set"/></dt>
              <dd>{session.label}</dd>
            </div>
            <div>
              <dt><T text="Track"/></dt>
              <dd><T text={session.track === "mixed" ? "Review set" : getTrack(session.track).name}/></dd>
            </div>
            <div>
              <dt><T text="Submitted"/></dt>
              <dd>{formatDateTime(session.submittedAt!)}</dd>
            </div>
            <div>
              <dt><T text="Time used"/></dt>
              <dd>
                {formatMinutes(usedSec)}
                <T text={timedOut ? " — time ran out, submitted automatically" : ""}/>
              </dd>
            </div>
            <div>
              <dt><T text="Incorrect · not answered"/></dt>
              <dd className="num">
                {score.incorrect}<T text=" · "/>{score.unanswered}
              </dd>
            </div>
          </dl>
          <div className={styles.scoreActions} style={{ padding: "12px 14px" }}>
            {retryIds.length ? (
              <button type="button" className="btn" onClick={retry}><T text=" Retry "/>{plural(retryIds.length, "missed item")}
              </button>
            ) : null}
            {session.track !== "mixed" ? (
              session.kind === "mock" ? (
                <Link className="btn btn--quiet" href="/mock"><T text=" Another full-length mock "/></Link>
              ) : (
                <button type="button" className="btn btn--quiet" onClick={again}><T text=" New set, same settings "/></button>
              )
            ) : null}
            <Link className="btn btn--quiet" href="/"><T text=" Study desk "/></Link>
          </div>
        </div>
        <div className={styles.scoreBox}>
          <p className="eyebrow"><T text="Raw score"/></p>
          <h1 className="num">
            {score.correct}
            <span className="visually-hidden"><T text=" of "/>{score.total}<T text=" correct"/></span>
          </h1>
          <p className={styles.scoreOf} aria-hidden="true"><T text=" of "/>{score.total}<T text=" · "/>{score.percent}<T text="% "/></p>
        </div>
      </header>

      <p className="note"><T text=" This is a raw practice score on "/>{plural(score.total, "item")}<T text=". It does not predict a CSC general rating, which is not a simple percentage of correct answers. "/><T text={session.kind === "mock"
          ? " The mock covers the scored items only; the unscored EDQ questionnaire is not part of it, and its subject mix is ours, not CSC's."
          : ""}/>
      </p>

      <WeakDrill compact />
      <section aria-labelledby="omr-h">
        <div className="section-head">
          <h2 id="omr-h"><T text="Answer sheet"/></h2>
          <span className="small muted"><T text="Select a number to jump to its explanation"/></span>
        </div>
        <ol className={styles.omr}>
          {session.questionIds.map((id, i) => {
            const pick = session.answers[i];
            const q = resolveQuestion(id)!;
            return (
              <li key={id} className={styles.omrRow}>
                <a href={`#item-${i + 1}`} aria-label={`Item ${i + 1}: ${OUTCOME_TAG[outcomes[i]].text}`}>
                  {i + 1}
                </a>
                <span className={styles.omrBubbles} aria-hidden="true">
                  {session.order[i].map((orig, pos) => {
                    const picked = pick === orig;
                    const key = orig === q.answer;
                    const cls = picked ? (key ? styles.omrPickRight : styles.omrPick) : key ? styles.omrKey : "";
                    return (
                      <span key={orig} className={`${styles.omrB} ${cls}`}>
                        {LETTERS[pos]}
                      </span>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ol>
        <p className={styles.omrLegend}>
          <span>
            <span className={`${styles.omrB} ${styles.omrPickRight}`} aria-hidden="true" /><T text=" your answer, correct "/></span>
          <span>
            <span className={`${styles.omrB} ${styles.omrPick}`} aria-hidden="true" /><T text=" your answer, wrong "/></span>
          <span>
            <span className={`${styles.omrB} ${styles.omrKey}`} aria-hidden="true" /><T text=" answer key "/></span>
        </p>
      </section>

      <section aria-labelledby="break-h">
        <div className="section-head">
          <h2 id="break-h"><T text="Tally by subject"/></h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col"><T text="Subject"/></th>
                <th scope="col" className="num"><T text=" Correct "/></th>
                <th scope="col" style={{ width: "40%" }}>
                  <span className="visually-hidden"><T text="Share correct"/></span>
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
                    {b.correct}<T text="/"/>{b.total} <span className="muted"><T text="("/>{pct(b.correct, b.total)}<T text=")"/></span>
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
            <strong><T text="Worth revisiting:"/></strong><T text={" "}/>
            {weakSkills.map((s, idx) => (
              <span key={`${s.subject}-${s.skill}`}>
                <T text={idx > 0 ? ", " : ""}/>
                {skillLabel(s.subject, s.skill)}<T text=" ("/>{s.correct}<T text="/"/>{s.total}<T text=") "/></span>
            ))}<T text=" . "/></p>
        ) : null}
      </section>

      <section aria-labelledby="rev-h">
        <div className="section-head">
          <h2 id="rev-h"><T text="Answers and explanations"/></h2>
          <div className="segmented" role="radiogroup" aria-label="Show">
            {(["all", "incorrect", "unanswered", "flagged", "correct"] as Filter[]).map((f) => (
              <label key={f}>
                <input type="radio" name="filter" checked={filter === f} onChange={() => setFilter(f)} />
                <span>
                  <T text={f === "all" ? "All" : f === "unanswered" ? "Not answered" : f[0].toUpperCase() + f.slice(1)}/><T text={" "}/>
                  <span className="num"><T text="("/>{counts[f]}<T text=")"/></span>
                </span>
              </label>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="muted"><T text="No items in this view."/></p>
        ) : (
          <ol className={styles.reviewList}>
            {visible.map(({ id, i }) => {
              const q = resolveQuestion(id)!;
              const o = outcomes[i];
              const marked = bookmarks.includes(id);
              const pick = session.answers[i];
              const note = pick !== null ? wrongNote(q, pick) : undefined;
              return (
                <li key={id} id={`item-${i + 1}`} className={styles.reviewItem} data-outcome={o}>
                  <div className={styles.itemHead}>
                    <span className={styles.itemNo}>
                      <span className="visually-hidden"><T text="Item "/></span>
                      <span className="num">{i + 1}</span>
                    </span>
                    <div className="row">
                      <span className={`tag ${OUTCOME_TAG[o].cls}`}>{OUTCOME_TAG[o].text}</span>
                      {session.flagged[i] ? <span className="tag tag--ochre"><T text="Flagged"/></span> : null}
                      <span className="tag">{getSubject(q.subject).short}</span>
                      <button
                        type="button"
                        className="btn btn--quiet btn--small"
                        aria-pressed={tutorAt === i}
                        onClick={() => setTutorAt(tutorAt === i ? null : i)}
                      >
                        <T text={tutorAt === i ? "Tutor open" : "Ask the tutor"}/>
                      </button>
                      <button
                        type="button"
                        className="btn btn--quiet btn--small"
                        aria-pressed={marked}
                        onClick={() => updateState((st) => toggleBookmark(st, id))}
                      >
                        <T text={marked ? "Bookmarked" : "Bookmark"}/>
                      </button>
                    </div>
                  </div>
                  <QuestionBody q={q} />
                  <ChoiceReview q={q} order={session.order[i]} picked={pick} />
                  {note ? (
                    <p className="small">
                      <strong><T text="Why your answer is wrong: "/></strong>
                      {note}
                    </p>
                  ) : null}
                  <Explanation q={q} />
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {tutorLine ? (
        <div className={styles.tutorDock}>
          <div className={styles.dockHead}>
            <span><T text="Tutor · item "/>{tutorAt! + 1}</span>
            <button type="button" onClick={() => setTutorAt(null)}><T text=" Close "/></button>
          </div>
          <Tutor line={tutorLine} track={session.track} />
        </div>
      ) : null}
    </div>
  );
}
