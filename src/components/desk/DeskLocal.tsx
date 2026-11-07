"use client";

import Link from "next/link";
import { useMemo } from "react";
import { getTrack } from "@/content/taxonomy";
import type { TrackId } from "@/content/types";
import { formatDateTime, formatMinutes, pct, plural } from "@/lib/format";
import { mistakeIds, scoreSession, trackRecord } from "@/lib/quiz";
import { useHydrated, useStoredState } from "@/lib/store";
import styles from "./Desk.module.css";

/** "Continue" banner for an unfinished session. Renders nothing when there is none. */
export function ResumeBanner() {
  const state = useStoredState();
  const hydrated = useHydrated();
  const open = useMemo(
    () => state.sessions.filter((s) => s.submittedAt === null).sort((a, b) => b.startedAt - a.startedAt),
    [state.sessions],
  );
  if (!hydrated || open.length === 0) return null;
  const s = open[0];
  const sc = scoreSession(s);
  return (
    <section className={styles.resume} aria-labelledby="resume-h">
      <div>
        <p className="eyebrow" id="resume-h">
          Unfinished set
        </p>
        <p className={styles.resumeTitle}>{s.label}</p>
        <p className="small muted">
          {sc.answered} of {sc.total} answered · started {formatDateTime(s.startedAt)}
          {s.timeLimitSec ? ` · timed, ${formatMinutes(s.timeLimitSec)} (the clock keeps running)` : " · untimed"}
          {open.length > 1 ? ` · ${plural(open.length - 1, "other unfinished set")} in History` : ""}
        </p>
      </div>
      <Link className="btn" href={`/session/${s.id}`}>
        Resume
      </Link>
    </section>
  );
}

export function TrackRecordCell({ track }: { track: TrackId }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  const r = useMemo(() => trackRecord(state.sessions, track), [state.sessions, track]);
  if (!hydrated) return <span className="muted small">…</span>;
  if (r.sessions === 0) return <span className="muted small">No sets yet</span>;
  return (
    <span className="small">
      <span className="num">{pct(r.correct, r.answered)}</span> of {plural(r.answered, "answer")} correct
      <span className="muted"> · {plural(r.sessions, "set")}</span>
    </span>
  );
}

export function ReviewSummary() {
  const state = useStoredState();
  const hydrated = useHydrated();
  const mistakes = useMemo(() => mistakeIds(state.sessions).length, [state.sessions]);
  const last = useMemo(
    () =>
      state.sessions
        .filter((s) => s.submittedAt !== null)
        .sort((a, b) => b.submittedAt! - a.submittedAt!)[0],
    [state.sessions],
  );
  if (!hydrated) return <div className={styles.reviewGrid} aria-busy="true" />;
  return (
    <div className={styles.reviewGrid}>
      <div className={styles.reviewCell}>
        <p className="eyebrow">Mistakes to revisit</p>
        <p className={styles.big}>{mistakes}</p>
        <p className="small muted">
          {mistakes
            ? "Items you got wrong on your latest attempt."
            : "None yet. Wrong answers from submitted sets appear here."}
        </p>
        {mistakes ? <Link href="/review#mistakes">Review mistakes</Link> : null}
      </div>
      <div className={styles.reviewCell}>
        <p className="eyebrow">Bookmarked items</p>
        <p className={styles.big}>{state.bookmarks.length}</p>
        <p className="small muted">
          {state.bookmarks.length ? "Saved while practising or browsing the bank." : "Bookmark any item to keep it here."}
        </p>
        {state.bookmarks.length ? <Link href="/review#bookmarks">Open bookmarks</Link> : null}
      </div>
      <div className={styles.reviewCell}>
        <p className="eyebrow">Last submitted set</p>
        {last ? (
          <>
            <p className={styles.big}>
              {scoreSession(last).correct}/{last.questionIds.length}
            </p>
            <p className="small muted">
              {last.track === "mixed" ? "Review set" : getTrack(last.track).name} · {formatDateTime(last.submittedAt!)}
            </p>
            <Link href={`/session/${last.id}`}>See results</Link>
          </>
        ) : (
          <>
            <p className={styles.big}>—</p>
            <p className="small muted">Nothing submitted yet. Results will be listed in History.</p>
          </>
        )}
      </div>
    </div>
  );
}
