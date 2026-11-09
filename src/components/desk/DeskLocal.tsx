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

export function ReviewLedger() {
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
  if (!hydrated) return <div className={styles.ledger} aria-busy="true" />;
  return (
    <dl className={styles.ledger}>
      <div className={styles.ledgerRow}>
        <dt>Mistakes to revisit</dt>
        <dd className="num">{mistakes}</dd>
        <dd className={styles.ledgerAct}>
          {mistakes ? <Link href="/review#mistakes">Review</Link> : <span className="muted">None yet</span>}
        </dd>
      </div>
      <div className={styles.ledgerRow}>
        <dt>Bookmarked items</dt>
        <dd className="num">{state.bookmarks.length}</dd>
        <dd className={styles.ledgerAct}>
          {state.bookmarks.length ? <Link href="/review#bookmarks">Open</Link> : <span className="muted">None yet</span>}
        </dd>
      </div>
      <div className={styles.ledgerRow}>
        <dt>Last submitted set</dt>
        <dd className="num">{last ? `${scoreSession(last).correct}/${last.questionIds.length}` : "—"}</dd>
        <dd className={styles.ledgerAct}>
          {last ? <Link href={`/session/${last.id}`}>Results</Link> : <span className="muted">Nothing yet</span>}
        </dd>
      </div>
      {last ? (
        <p className={`small muted ${styles.ledgerFoot}`}>
          {last.track === "mixed" ? "Review set" : getTrack(last.track).name} · {formatDateTime(last.submittedAt!)}
        </p>
      ) : (
        <p className={`small muted ${styles.ledgerFoot}`}>
          Wrong answers from submitted sets and anything you bookmark are listed here.
        </p>
      )}
    </dl>
  );
}
