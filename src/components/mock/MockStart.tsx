"use client";
import { T } from "@/components/features/LanguageProvider";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { getTrack } from "@/content/taxonomy";
import { MOCK_BLUEPRINT, mockFormat, selectMockQuestions, type CseTrack } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { startSession } from "@/lib/session-actions";
import { useHydrated, useStoredState } from "@/lib/store";

export default function MockStart({ track }: { track: CseTrack }) {
  const router = useRouter();
  const state = useStoredState();
  const hydrated = useHydrated();
  const [confirming, setConfirming] = useState(false);
  const fmt = mockFormat(track);
  const name = getTrack(track).name;
  const open = hydrated
    ? state.sessions.find((s) => s.kind === "mock" && s.track === track && s.submittedAt === null)
    : undefined;

  const start = () => {
    const seed = newSeed();
    const ids = selectMockQuestions(track, seed);
    const id = startSession({
      label: `Full-length mock · ${name}`,
      track,
      subjects: MOCK_BLUEPRINT[track].map((p) => p.subject),
      questionIds: ids,
      timeLimitSec: fmt.timeLimitSec,
      seed,
      kind: "mock",
    });
    router.push(`/session/${id}`);
  };

  return (
    <div className="row">
      {open ? (
        <Link className="btn" href={`/session/${open.id}`}><T text=" Resume your open mock "/></Link>
      ) : null}
      <button type="button" className={open ? "btn btn--quiet" : "btn"} onClick={() => setConfirming(true)}><T text=" Start "/>{fmt.items}<T text="-item mock "/></button>
      <ConfirmDialog
        open={confirming}
        title={`Start a full-length ${name} mock?`}
        confirmLabel="Start the timer"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          start();
        }}
      >
        <p>
          {fmt.items}<T text=" items, "/>{fmt.timeLimit}<T text=". The clock starts now and keeps running if you close the tab, as it would in the exam room. When time runs out, the set is submitted with whatever you have answered. "/></p>
        {open ? <p><T text="Your open mock stays in History; this starts a separate one."/></p> : null}
      </ConfirmDialog>
    </div>
  );
}
