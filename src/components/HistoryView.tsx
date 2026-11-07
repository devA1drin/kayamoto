"use client";

import Link from "next/link";
import { useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { getTrack } from "@/content/taxonomy";
import { formatDateTime, formatMinutes } from "@/lib/format";
import { scoreSession } from "@/lib/quiz";
import { removeSession } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";

export default function HistoryView() {
  const state = useStoredState();
  const hydrated = useHydrated();
  const [toDelete, setToDelete] = useState<string | null>(null);

  if (!hydrated) return <p className="muted">Loading…</p>;

  const rows = [...state.sessions].sort(
    (a, b) => (b.submittedAt ?? b.startedAt) - (a.submittedAt ?? a.startedAt),
  );

  if (rows.length === 0) {
    return (
      <p className="muted">
        No sets yet. <Link href="/practice">Build your first practice set</Link>.
      </p>
    );
  }

  const target = rows.find((r) => r.id === toDelete);

  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Set</th>
              <th scope="col">Track</th>
              <th scope="col" className="num">
                Score
              </th>
              <th scope="col" className="num">
                Time
              </th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const sc = scoreSession(s);
              const done = s.submittedAt !== null;
              return (
                <tr key={s.id}>
                  <td className="num" style={{ whiteSpace: "nowrap" }}>
                    {formatDateTime(s.submittedAt ?? s.startedAt)}
                  </td>
                  <td>
                    <Link href={`/session/${s.id}`}>{s.label}</Link>
                    {!done ? <span className="tag tag--ochre" style={{ marginLeft: 8 }}>In progress</span> : null}
                  </td>
                  <td>{s.track === "mixed" ? "Review set" : getTrack(s.track).short}</td>
                  <td className="num">
                    {done ? `${sc.correct}/${sc.total}` : `${sc.answered}/${sc.total} answered`}
                  </td>
                  <td className="num">{done ? formatMinutes((s.submittedAt! - s.startedAt) / 1000) : "—"}</td>
                  <td>
                    <button type="button" className="linkish small" onClick={() => setToDelete(s.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this set?"
        confirmLabel="Delete"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete;
          setToDelete(null);
          if (id) updateState((st) => removeSession(st, id));
        }}
      >
        “{target?.label}” and its answers will be removed from this browser. Mistakes recorded only in this set
        will also disappear from Review.
      </ConfirmDialog>
    </>
  );
}
