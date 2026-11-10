"use client";
import { T } from "@/components/features/LanguageProvider";


import { useEffect, useEffectEvent, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import QuestionBody, { LETTERS } from "@/components/QuestionBody";
import { getSubject, skillLabel } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { formatClock, plural } from "@/lib/format";
import { isGeneratedId } from "@/lib/generators";
import Tutor from "@/components/tutor/Tutor";
import {
  checkAnswer,
  checkedCount,
  clearAllAnswers,
  clearAnswer,
  goTo,
  isExpired,
  isLocked,
  isStudyMode,
  scoreSession,
  selectAnswer,
  submitSession,
  timeRemaining,
  toggleFlag,
  type Session,
} from "@/lib/quiz";
import { toggleBookmark } from "@/lib/storage";
import { updateState } from "@/lib/store";
import { verdictFor } from "./feedback";
import type { SessionUpdater } from "./SessionView";
import styles from "./session.module.css";

type Pending = null | "submit" | "clear-all";

export default function Runner({
  session,
  update,
  bookmarks,
}: {
  session: Session;
  update: SessionUpdater;
  bookmarks: string[];
}) {
  const [now, setNow] = useState(() => Date.now());
  const [pending, setPending] = useState<Pending>(null);
  const i = session.current;
  const q = resolveQuestion(session.questionIds[i])!;
  const order = session.order[i];
  const picked = session.answers[i];
  const flagged = session.flagged[i];
  const bookmarked = bookmarks.includes(q.id);
  const total = session.questionIds.length;
  const score = scoreSession(session);
  const remaining = timeRemaining(session, now);
  const timed = remaining !== null;
  const study = isStudyMode(session);
  const locked = isLocked(session, i);
  const letterOf = (orig: number) => LETTERS[order.indexOf(orig)];
  const verdict = locked && picked !== null ? verdictFor(q, picked, letterOf) : null;
  const check = () => update((s) => checkAnswer(s, s.current));

  const submit = () => update((s) => submitSession(s, Date.now()));

  // Tick once a second for timed sets; auto-submit when the clock runs out.
  const onTick = useEffectEvent(() => {
    const t = Date.now();
    setNow(t);
    if (isExpired(session, t)) submit();
  });
  useEffect(() => {
    if (!timed) return;
    const handle = window.setInterval(onTick, 1000);
    return () => window.clearInterval(handle);
  }, [timed]);

  const choose = (orig: number) => update((s) => selectAnswer(s, s.current, orig));
  const move = (to: number) => update((s) => goTo(s, to));

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (pending || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el.tagName === "INPUT" && (el as HTMLInputElement).type !== "radio"))) return;
    const key = e.key.toLowerCase();
    const letter = LETTERS.slice(0, order.length).map((l) => l.toLowerCase()).indexOf(key);
    const digit = /^[1-6]$/.test(key) ? Number(key) - 1 : -1;
    const pos = letter >= 0 ? letter : digit < order.length ? digit : -1;
    if (pos >= 0) {
      e.preventDefault();
      if (!locked) choose(order[pos]);
    } else if (key === "n") {
      move(i + 1);
    } else if (key === "p") {
      move(i - 1);
    } else if (key === "f") {
      update((s) => toggleFlag(s, s.current));
    } else if (key === "enter" && study && el?.tagName !== "BUTTON" && el?.tagName !== "A") {
      // Enter, not C: C already chooses option C.
      e.preventDefault();
      check();
    }
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const lowTime = timed && remaining! <= 60;
  const theme = session.track === "mixed" ? undefined : session.track;

  return (
    <div className={styles.runner} data-track={theme}>
      <header className={styles.bar}>
        <div className={styles.barTitle}>
          <p className="control">
            <T text={session.kind === "mock" ? "Full-length mock · exam conditions" : study ? "Study set · instant feedback" : "Practice set · exam style"}/>
          </p>
          <p className={styles.label}>{session.label}</p>
        </div>
        <div className={styles.barStats}>
          <span className={`small num ${styles.answered}`}>
            {score.answered}<T text="/"/>{total}<T text=" answered"/><T text={study ? ` · ${checkedCount(session)} checked` : ""}/>
          </span>
          {timed ? (
            <span
              className={`${styles.clock} ${lowTime ? styles.clockLow : ""} num`}
              role="timer"
              aria-label={`Time remaining ${formatClock(remaining!)}`}
            >
              {formatClock(remaining!)}
            </span>
          ) : (
            <span className="small muted"><T text="Untimed"/></span>
          )}
          <button type="button" className="btn btn--small" onClick={() => setPending("submit")}><T text=" Submit "/></button>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.item} aria-labelledby="q-prompt">
          <div className={styles.itemHead}>
            <span className={styles.itemNo}>
              <span className="visually-hidden"><T text="Item "/></span>
              <span className="num">{i + 1}</span>
              <span className={styles.itemOf}>
                <span className="visually-hidden"> </span><T text="of "/>{total}
              </span>
            </span>
            <div className="row">
              <span className="tag">{getSubject(q.subject).short}</span>
              <span className="tag">{skillLabel(q.subject, q.skill)}</span>
              {isGeneratedId(q.id) ? <span className="tag tag--ochre"><T text="Generated drill"/></span> : null}
            </div>
          </div>

          <QuestionBody q={q} headingId="q-prompt" />

          <fieldset className={styles.choiceSet} disabled={locked}>
            <legend className="visually-hidden"><T text=" Choices for item "/>{i + 1}
              <T text={locked ? " (checked, locked)" : ""}/>
            </legend>
            {order.map((orig, pos) => {
              const checked = picked === orig;
              const isRight = locked && orig === q.answer;
              const isWrongPick = locked && checked && orig !== q.answer;
              return (
                <label
                  key={`${q.id}-${orig}`}
                  className={`${styles.choiceOpt} ${checked ? styles.choiceOn : ""} ${isRight ? styles.choiceRight : ""} ${isWrongPick ? styles.choiceWrong : ""}`}
                >
                  <input
                    type="radio"
                    name={`choice-${q.id}`}
                    checked={checked}
                    onChange={() => choose(orig)}
                    className="visually-hidden"
                  />
                  <span className={styles.bubble} aria-hidden="true">
                    {LETTERS[pos]}
                  </span>
                  <span lang={q.lang === "fil" ? "fil" : undefined}>{q.choices[orig]}</span>
                  {isRight ? <span className={styles.markRight}><T text="Correct answer"/></span> : null}
                  {isWrongPick ? <span className={styles.markWrong}><T text="Your answer"/></span> : null}
                </label>
              );
            })}
          </fieldset>

          <p className="visually-hidden" aria-live="polite">
            <T text={verdict ? verdict.announce : ""}/>
          </p>

          {study ? (
            locked && verdict ? (
              <div className={`${styles.feedback} ${verdict.correct ? styles.fbRight : styles.fbWrong}`}>
                <p className={styles.fbVerdict}>
                  <span className={styles.fbStamp}><T text={verdict.correct ? "Correct" : "Incorrect"}/></span>
                  <span>{verdict.announce}</span>
                </p>
                {verdict.note ? (
                  <p>
                    <strong><T text="Why your answer is wrong: "/></strong>
                    {verdict.note}
                  </p>
                ) : null}
                <p lang={q.lang === "fil" ? "fil" : undefined}>
                  <strong><T text={verdict.correct ? "Why: " : "Why the answer is right: "}/></strong>
                  {q.explanation}
                </p>
              </div>
            ) : (
              <div className={styles.checkRow}>
                <button type="button" className="btn" disabled={picked === null} onClick={check}><T text=" Check answer "/></button>
                <span className="small muted"><T text="Checking locks this item."/></span>
              </div>
            )
          ) : null}

          {study ? (
            <Tutor
              track={session.track}
              line={
                verdict
                  ? {
                      key: `${session.id}:${q.id}`,
                      mood: verdict.correct ? "correct" : "wrong",
                      say: verdict.say,
                      lang: q.lang,
                    }
                  : null
              }
            />
          ) : null}

          <div className={styles.itemTools}>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              aria-pressed={flagged}
              onClick={() => update((s) => toggleFlag(s, s.current))}
            >
              <T text={flagged ? "Flagged" : "Flag for later"}/>
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              aria-pressed={bookmarked}
              onClick={() => updateState((st) => toggleBookmark(st, q.id))}
            >
              <T text={bookmarked ? "Bookmarked" : "Bookmark"}/>
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              disabled={picked === null || locked}
              onClick={() => update((s) => clearAnswer(s, s.current))}
            ><T text=" Clear answer "/></button>
          </div>

          <div className={styles.pager}>
            <button type="button" className="btn btn--quiet" disabled={i === 0} onClick={() => move(i - 1)}><T text=" Previous "/></button>
            {i < total - 1 ? (
              <button type="button" className="btn" onClick={() => move(i + 1)}><T text=" Next "/></button>
            ) : (
              <button type="button" className="btn" onClick={() => setPending("submit")}><T text=" Review and submit "/></button>
            )}
          </div>
          <p className="small muted"><T text=" Keys: "/><kbd><T text="A"/></kbd><T text="–"/><kbd><T text="D"/></kbd><T text=" or "/><kbd><T text="1"/></kbd><T text="–"/><kbd><T text="4"/></kbd><T text=" choose "/>{study ? (
              <>
                <T text={" "}/><T text=" · "/><kbd><T text="Enter"/></kbd><T text=" check "/></>
            ) : null}<T text={" "}/><T text=" · "/><kbd><T text="N"/></kbd><T text=" next · "/><kbd><T text="P"/></kbd><T text=" previous · "/><kbd><T text="F"/></kbd><T text=" flag "/></p>
        </section>

        <nav className={styles.navigator} aria-label="Items in this set">
          <p className={styles.sheetHead}><T text="Answer sheet"/></p>
          <ol className={styles.navGrid}>
            {session.questionIds.map((id, idx) => {
              const answered = session.answers[idx] !== null;
              const fl = session.flagged[idx];
              const chk = isLocked(session, idx);
              const desc = [answered ? "answered" : "not answered", chk ? "checked" : "", fl ? "flagged" : ""]
                .filter(Boolean)
                .join(", ");
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`${styles.navBtn} ${answered ? styles.navDone : ""} ${chk ? styles.navChecked : ""} ${fl ? styles.navFlag : ""} ${idx === i ? styles.navCur : ""}`}
                    aria-current={idx === i ? "step" : undefined}
                    aria-label={`Item ${idx + 1}, ${desc}`}
                    onClick={() => move(idx)}
                  >
                    {idx + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <ul className={styles.legendList}>
            <li>
              <span className={`${styles.swatch} ${styles.navDone}`} /><T text=" Answered "/></li>
            {study ? (
              <li>
                <span className={`${styles.swatch} ${styles.navDone} ${styles.navChecked}`} /><T text=" Checked "/></li>
            ) : null}
            <li>
              <span className={`${styles.swatch} ${styles.navFlag}`} /><T text=" Flagged "/></li>
          </ul>
          <button
            type="button"
            className="btn btn--danger btn--small"
            disabled={score.answered === 0 && score.flagged === 0}
            onClick={() => setPending("clear-all")}
          ><T text=" Clear all answers "/></button>
        </nav>
      </div>

      <ConfirmDialog
        open={pending === "submit"}
        title="Submit this set?"
        confirmLabel="Submit"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setPending(null);
          submit();
        }}
      >
        <T text={score.unanswered
          ? `${plural(score.unanswered, "item")} still unanswered and will be marked wrong.`
          : "All items are answered."}/>
        <T text={score.flagged ? ` ${plural(score.flagged, "item")} flagged.` : ""}/><T text=" You cannot change answers after submitting. "/></ConfirmDialog>

      <ConfirmDialog
        open={pending === "clear-all"}
        title="Clear every answer?"
        confirmLabel="Clear answers"
        destructive
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setPending(null);
          update((s) => clearAllAnswers(s));
        }}
      ><T text=" This removes your "/>{plural(score.answered, "answer")}<T text=" and all flags in this set "/><T text={study ? ", except answers you have already checked" : ""}/><T text=". The items and the timer stay as they are. "/></ConfirmDialog>
    </div>
  );
}
