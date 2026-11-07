"use client";

import { useEffect, useEffectEvent, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import QuestionBody, { LETTERS } from "@/components/QuestionBody";
import { getSubject, skillLabel } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { formatClock, plural } from "@/lib/format";
import { isGeneratedId } from "@/lib/generators";
import {
  clearAllAnswers,
  clearAnswer,
  goTo,
  isExpired,
  scoreSession,
  selectAnswer,
  submitSession,
  timeRemaining,
  toggleFlag,
  type Session,
} from "@/lib/quiz";
import { toggleBookmark } from "@/lib/storage";
import { updateState } from "@/lib/store";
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
      choose(order[pos]);
    } else if (key === "n") {
      move(i + 1);
    } else if (key === "p") {
      move(i - 1);
    } else if (key === "f") {
      update((s) => toggleFlag(s, s.current));
    }
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const lowTime = timed && remaining! <= 60;

  return (
    <div className={`page page--wide ${styles.runner}`}>
      <header className={styles.bar}>
        <div className={styles.barTitle}>
          <p className="eyebrow">{session.kind === "mock" ? "Full-length mock" : "Practice set"}</p>
          <p className={styles.label}>{session.label}</p>
        </div>
        <div className={styles.barStats}>
          <span className="small num">
            {score.answered}/{total} answered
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
            <span className="small muted">Untimed</span>
          )}
          <button type="button" className="btn btn--small" onClick={() => setPending("submit")}>
            Submit
          </button>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.item} aria-labelledby="q-prompt">
          <div className={styles.itemHead}>
            <p className="eyebrow num">
              Item {i + 1} of {total}
            </p>
            <div className="row">
              <span className="tag">{getSubject(q.subject).short}</span>
              <span className="tag">{skillLabel(q.subject, q.skill)}</span>
              {isGeneratedId(q.id) ? <span className="tag tag--ochre">Generated drill</span> : null}
            </div>
          </div>

          <QuestionBody q={q} headingId="q-prompt" />

          <fieldset className={styles.choiceSet}>
            <legend className="visually-hidden">Choices for item {i + 1}</legend>
            {order.map((orig, pos) => {
              const checked = picked === orig;
              return (
                <label key={`${q.id}-${orig}`} className={`${styles.choiceOpt} ${checked ? styles.choiceOn : ""}`}>
                  <input
                    type="radio"
                    name={`choice-${q.id}`}
                    checked={checked}
                    onChange={() => choose(orig)}
                  />
                  <span className={styles.choiceLetter} aria-hidden="true">
                    {LETTERS[pos]}
                  </span>
                  <span lang={q.lang === "fil" ? "fil" : undefined}>{q.choices[orig]}</span>
                </label>
              );
            })}
          </fieldset>

          <div className={styles.itemTools}>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              aria-pressed={flagged}
              onClick={() => update((s) => toggleFlag(s, s.current))}
            >
              {flagged ? "Flagged" : "Flag for later"}
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              aria-pressed={bookmarked}
              onClick={() => updateState((st) => toggleBookmark(st, q.id))}
            >
              {bookmarked ? "Bookmarked" : "Bookmark"}
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              disabled={picked === null}
              onClick={() => update((s) => clearAnswer(s, s.current))}
            >
              Clear answer
            </button>
          </div>

          <div className={styles.pager}>
            <button type="button" className="btn btn--quiet" disabled={i === 0} onClick={() => move(i - 1)}>
              Previous
            </button>
            {i < total - 1 ? (
              <button type="button" className="btn" onClick={() => move(i + 1)}>
                Next
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => setPending("submit")}>
                Review and submit
              </button>
            )}
          </div>
          <p className="small muted">
            Keys: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> choose · <kbd>N</kbd> next ·{" "}
            <kbd>P</kbd> previous · <kbd>F</kbd> flag
          </p>
        </section>

        <nav className={styles.navigator} aria-label="Items in this set">
          <p className="eyebrow">Items</p>
          <ol className={styles.navGrid}>
            {session.questionIds.map((id, idx) => {
              const answered = session.answers[idx] !== null;
              const fl = session.flagged[idx];
              const desc = [answered ? "answered" : "not answered", fl ? "flagged" : ""].filter(Boolean).join(", ");
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`${styles.navBtn} ${answered ? styles.navDone : ""} ${fl ? styles.navFlag : ""} ${idx === i ? styles.navCur : ""}`}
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
              <span className={`${styles.swatch} ${styles.navDone}`} /> Answered
            </li>
            <li>
              <span className={`${styles.swatch} ${styles.navFlag}`} /> Flagged
            </li>
          </ul>
          <button
            type="button"
            className="btn btn--danger btn--small"
            disabled={score.answered === 0 && score.flagged === 0}
            onClick={() => setPending("clear-all")}
          >
            Clear all answers
          </button>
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
        {score.unanswered
          ? `${plural(score.unanswered, "item")} still unanswered and will be marked wrong.`
          : "All items are answered."}
        {score.flagged ? ` ${plural(score.flagged, "item")} flagged.` : ""} You cannot change answers after
        submitting.
      </ConfirmDialog>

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
      >
        This removes your {plural(score.answered, "answer")} and all flags in this set. The items and the timer
        stay as they are.
      </ConfirmDialog>
    </div>
  );
}
