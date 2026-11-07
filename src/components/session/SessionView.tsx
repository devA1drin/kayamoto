"use client";

import Link from "next/link";
import type { Session } from "@/lib/quiz";
import { upsertSession } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";
import Results from "./Results";
import Runner from "./Runner";

export type SessionUpdater = (fn: (s: Session) => Session) => void;

export default function SessionView({ id }: { id: string }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  const session = state.sessions.find((s) => s.id === id);

  if (!hydrated) {
    return (
      <div className="page" aria-busy="true">
        <p className="muted">Loading your set…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="page">
        <header className="page-head">
          <p className="eyebrow">Practice set</p>
          <h1>This set is not in this browser</h1>
          <p className="lede">
            Sets are saved only in the browser where you started them. It may have been cleared, or you may be
            using a different device or browser profile.
          </p>
        </header>
        <div className="row">
          <Link className="btn" href="/practice">
            Start a new set
          </Link>
          <Link className="btn btn--quiet" href="/history">
            Open history
          </Link>
        </div>
      </div>
    );
  }

  const update: SessionUpdater = (fn) =>
    updateState((st) => {
      const cur = st.sessions.find((s) => s.id === id);
      return cur ? upsertSession(st, fn(cur)) : st;
    });

  return session.submittedAt === null ? (
    <Runner session={session} update={update} bookmarks={state.bookmarks} />
  ) : (
    <Results session={session} bookmarks={state.bookmarks} />
  );
}
