"use client";
import { T } from "@/components/features/LanguageProvider";


import { useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { plural } from "@/lib/format";
import { resetAllData, useHydrated, useStoredState } from "@/lib/store";

export default function DataControls() {
  const state = useStoredState();
  const hydrated = useHydrated();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  const checks = Object.values(state.handsOn).reduce((n, v) => n + v.length, 0);
  const empty = state.sessions.length === 0 && state.bookmarks.length === 0 && checks === 0;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kaya-mo-to-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!hydrated) return <p className="muted small"><T text="Checking stored data…"/></p>;

  return (
    <div className="panel stack">
      <dl className="dl-grid">
        <dt><T text="Practice sets"/></dt>
        <dd className="num">{state.sessions.length}</dd>
        <dt><T text="Bookmarks"/></dt>
        <dd className="num">{state.bookmarks.length}</dd>
        <dt><T text="Hands-on checks ticked"/></dt>
        <dd className="num">{checks}</dd>
      </dl>
      <div className="row">
        <button type="button" className="btn btn--quiet btn--small" onClick={exportData} disabled={empty}><T text=" Download a copy (JSON) "/></button>
        <button type="button" className="btn btn--danger btn--small" onClick={() => setConfirming(true)} disabled={empty}><T text=" Clear all data "/></button>
        {cleared ? (
          <span className="small" role="status"><T text=" All data cleared. "/></span>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Clear all saved data?"
        confirmLabel="Clear everything"
        destructive
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          resetAllData();
          setConfirming(false);
          setCleared(true);
        }}
      ><T text=" This permanently removes "/>{plural(state.sessions.length, "practice set")}<T text=","/><T text={" "}/>
        {plural(state.bookmarks.length, "bookmark")}<T text=" and your hands-on checklists from this browser. It cannot be undone. "/></ConfirmDialog>
    </div>
  );
}
