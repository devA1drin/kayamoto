"use client";
import { T } from "@/components/features/LanguageProvider";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import QuestionBody, { ChoiceReview, Explanation } from "@/components/QuestionBody";
import { getSubject } from "@/content/taxonomy";
import type { SubjectId } from "@/content/types";
import { resolveQuestion, tracksForQuestion } from "@/lib/bank";
import { plural } from "@/lib/format";
import { displayOrder, mistakeIds, type SessionTrack } from "@/lib/quiz";
import { startSession } from "@/lib/session-actions";
import { toggleBookmark } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";

function trackOf(ids: string[]): SessionTrack {
  const sets = ids.map((id) => tracksForQuestion(resolveQuestion(id)!));
  const first = sets[0] ?? [];
  const common = first.filter((t) => sets.every((s) => s.includes(t)));
  return common.length === 1 ? common[0] : "mixed";
}

function ItemList({ ids, bookmarks }: { ids: string[]; bookmarks: string[] }) {
  return (
    <ul className="ruled-list">
      {ids.map((id) => {
        const q = resolveQuestion(id);
        if (!q) return null;
        const marked = bookmarks.includes(id);
        return (
          <li key={id}>
            <details>
              <summary style={{ cursor: "pointer" }}>
                <span className="tag">{getSubject(q.subject).short}</span><T text={" "}/>
                <span style={{ fontFamily: "var(--font-serif)" }} lang={q.lang === "fil" ? "fil" : undefined}>
                  {q.prompt.split("\n")[0]}
                </span>
              </summary>
              <div className="stack" style={{ padding: "var(--space-4) 0 0" }}>
                <QuestionBody q={q} />
                <ChoiceReview q={q} order={displayOrder(q)} />
                <Explanation q={q} />
                <div>
                  <button
                    type="button"
                    className="btn btn--quiet btn--small"
                    aria-pressed={marked}
                    onClick={() => updateState((st) => toggleBookmark(st, id))}
                  >
                    <T text={marked ? "Remove bookmark" : "Bookmark"}/>
                  </button>
                </div>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

export default function ReviewView() {
  const router = useRouter();
  const state = useStoredState();
  const hydrated = useHydrated();
  const mistakes = useMemo(() => mistakeIds(state.sessions), [state.sessions]);

  if (!hydrated) return <p className="muted"><T text="Loading…"/></p>;

  const practise = (ids: string[], label: string) => {
    const subjects = [...new Set(ids.map((id) => resolveQuestion(id)!.subject))] as SubjectId[];
    const id = startSession({
      label,
      track: trackOf(ids),
      subjects,
      questionIds: ids.slice(0, 150),
      timeLimitSec: null,
      study: true,
    });
    router.push(`/session/${id}`);
  };

  return (
    <div className="stack" style={{ gap: "var(--space-7)" }}>
      <section aria-labelledby="mistakes" className="stack">
        <div className="section-head">
          <h2 id="mistakes"><T text="Mistakes ("/>{mistakes.length}<T text=")"/></h2>
          {mistakes.length ? (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => practise(mistakes, `Mistakes review · ${plural(mistakes.length, "item")}`)}
            ><T text=" Practise all "/>{mistakes.length}
            </button>
          ) : null}
        </div>
        {mistakes.length ? (
          <ItemList ids={mistakes} bookmarks={state.bookmarks} />
        ) : (
          <p className="muted"><T text=" No mistakes recorded. Items you answer incorrectly in a submitted set will be listed here."/><T text={" "}/>
            <Link href="/practice"><T text="Start a set"/></Link><T text=". "/></p>
        )}
      </section>

      <section aria-labelledby="bookmarks" className="stack">
        <div className="section-head">
          <h2 id="bookmarks"><T text="Bookmarks ("/>{state.bookmarks.length}<T text=")"/></h2>
          {state.bookmarks.length ? (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => practise(state.bookmarks, `Bookmarks · ${plural(state.bookmarks.length, "item")}`)}
            ><T text=" Practise all "/>{state.bookmarks.length}
            </button>
          ) : null}
        </div>
        {state.bookmarks.length ? (
          <ItemList ids={state.bookmarks} bookmarks={state.bookmarks} />
        ) : (
          <p className="muted"><T text=" No bookmarks yet. Use “Bookmark” during a set or in the "/><Link href="/bank"><T text="question bank"/></Link><T text=". "/></p>
        )}
      </section>
    </div>
  );
}
