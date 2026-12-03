"use client";
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { getSubject } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { mistakeIds } from "@/lib/quiz";
import { useHydrated, useStoredState } from "@/lib/store";
import { manilaDay } from "@/lib/features";
import PrintButton from "./PrintButton";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function MistakesSheet() {
  const state = useStoredState(); const hydrated = useHydrated();
  const missed = mistakeIds(state.sessions);
  const ids = [...new Set([...missed, ...state.bookmarks])].filter((id) => resolveQuestion(id));
  return <div className="page print-sheet">
    <div className="row no-print print-actions"><PrintButton label="Print my mistakes"/><Link className="btn btn--quiet" href="/review"><T text="Back to Review"/></Link></div>
    <div className="sheet-head">
      <p className="control">Kaya Mo ’To · <T text="Personal study file"/> · {hydrated ? manilaDay() : ""}</p>
      <h1><T text="My mistakes"/></h1>
      <p className="sheet-summary"><T text="Items whose latest submitted attempt was wrong, plus your bookmarks, with the correct answer and explanation."/></p>
    </div>
    {!hydrated ? <p className="muted"><T text="Loading your set…"/></p> : ids.length === 0 ? <p><T text="No mistakes or bookmarks yet. Finish a practice set first."/></p> :
      <ol className="mistake-list">{ids.map((id) => { const q = resolveQuestion(id)!; return <li key={id} className="mistake-item sheet-block">
        <p className="control">{getSubject(q.subject).short} · {missed.includes(id) ? <T text="Missed"/> : <T text="Bookmarked"/>}</p>
        {q.passage ? <p className="small">{q.passage}</p> : null}
        {q.code ? <pre className="small">{q.code}</pre> : null}
        <p><strong>{q.prompt}</strong></p>
        <p><T text="Correct answer: "/>{LETTERS[q.answer]}. {q.choices[q.answer]}</p>
        <p className="small">{q.explanation}</p>
      </li>; })}</ol>}
  </div>;
}
