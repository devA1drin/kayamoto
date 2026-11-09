import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PracticeBuilder from "@/components/practice/PracticeBuilder";
import { LAST_VERIFIED } from "@/content/sources";

export const metadata: Metadata = {
  title: "New practice set",
  description: "Choose a track, subjects, length and timing for a practice set.",
};

export default function PracticePage() {
  return (
    <div className="page">
      <header className="form-head">
        <div className="form-head__control">
          <span className="control">Form CC-03 · Practice set request</span>
          <span className="control">Facts rev. {LAST_VERIFIED}</span>
        </div>
        <div className="form-head__body">
        <p className="eyebrow">Practice</p>
        <h1>Build a practice set</h1>
        <p className="lede">
          Sets draw unique items from the bank, balanced across the subjects you pick. The set length you choose
          is separate from the official exam length, which is shown for reference. For a rehearsal at the official length and time, use the{" "}
          <Link href="/mock">full-length CSE mock</Link>.
        </p>
      </div>
      </header>
      <Suspense fallback={<p className="muted">Loading options…</p>}>
        <PracticeBuilder />
      </Suspense>
    </div>
  );
}
