"use client";
import { T } from "@/components/features/LanguageProvider";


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
        <p className="eyebrow" id="resume-h"><T text=" Unfinished set "/></p>
        <p className={styles.resumeTitle}>{s.label}</p>
        <p className="small muted">
          {sc.answered}<T text=" of "/>{sc.total}<T text=" answered · started "/>{formatDateTime(s.startedAt)}
          <T text={s.timeLimitSec ? ` · timed, ${formatMinutes(s.timeLimitSec)} (the clock keeps running)` : " · untimed"}/>
          <T text={open.length > 1 ? ` · ${plural(open.length - 1, "other unfinished set")} in History` : ""}/>
        </p>
      </div>
      <Link className="btn" href={`/session/${s.id}`}><T text=" Resume "/></Link>
    </section>
  );
}

export function TrackRecordCell({ track }: { track: TrackId }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  const r = useMemo(() => trackRecord(state.sessions, track), [state.sessions, track]);
  if (!hydrated) return <span className="muted small"><T text="…"/></span>;
  if (r.sessions === 0) return <span className="muted small"><T text="No sets yet"/></span>;
  return (
    <span className="small">
      <span className="num">{pct(r.correct, r.answered)}</span><T text=" of "/>{plural(r.answered, "answer")}<T text=" correct "/><span className="muted"><T text=" · "/>{plural(r.sessions, "set")}</span>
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
        <dt><T text="Mistakes to revisit"/></dt>
        <dd className="num">{mistakes}</dd>
        <dd className={styles.ledgerAct}>
          {mistakes ? <Link href="/review#mistakes"><T text="Review"/></Link> : <span className="muted"><T text="None yet"/></span>}
        </dd>
      </div>
      <div className={styles.ledgerRow}>
        <dt><T text="Bookmarked items"/></dt>
        <dd className="num">{state.bookmarks.length}</dd>
        <dd className={styles.ledgerAct}>
          {state.bookmarks.length ? <Link href="/review#bookmarks"><T text="Open"/></Link> : <span className="muted"><T text="None yet"/></span>}
        </dd>
      </div>
      <div className={styles.ledgerRow}>
        <dt><T text="Last submitted set"/></dt>
        <dd className="num"><T text={last ? `${scoreSession(last).correct}/${last.questionIds.length}` : "—"}/></dd>
        <dd className={styles.ledgerAct}>
          {last ? <Link href={`/session/${last.id}`}><T text="Results"/></Link> : <span className="muted"><T text="Nothing yet"/></span>}
        </dd>
      </div>
      {last ? (
        <p className={`small muted ${styles.ledgerFoot}`}>
          <T text={last.track === "mixed" ? "Review set" : getTrack(last.track).name}/><T text=" · "/>{formatDateTime(last.submittedAt!)}
        </p>
      ) : (
        <p className={`small muted ${styles.ledgerFoot}`}><T text=" Wrong answers from submitted sets and anything you bookmark are listed here. "/></p>
      )}
    </dl>
  );
}
