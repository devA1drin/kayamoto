"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { displayOrder } from "@/lib/quiz";
import QuestionBody, { ChoiceReview, Explanation } from "@/components/QuestionBody";
import { findSubject, getSubject, getTrack, isTrackId, skillLabel, subjects, tracks } from "@/content/taxonomy";
import type { Difficulty, SubjectId } from "@/content/types";
import { questionBank } from "@/lib/bank";
import { toggleBookmark } from "@/lib/storage";
import { updateState, useStoredState } from "@/lib/store";
import styles from "./bank.module.css";

const PAGE = 25;

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const searchable = new Map(
  questionBank.map((q) => [
    q.id,
    normalize([q.id, q.prompt, q.passage ?? "", q.code ?? "", ...q.choices, q.explanation].join(" ")),
  ]),
);

export default function BankBrowser() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { bookmarks } = useStoredState();

  const track = isTrackId(params.get("track")) ? params.get("track")! : "";
  const subjectParam = params.get("subject") ?? "";
  const subject = findSubject(subjectParam) ? (subjectParam as SubjectId) : "";
  const difficulty = (["easy", "medium", "hard"].includes(params.get("level") ?? "") ? params.get("level") : "") as
    | Difficulty
    | "";
  const skill = params.get("skill") ?? "";

  const [query, setQuery] = useState(params.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);
  const [limit, setLimit] = useState(PAGE);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "track" || key === "subject") next.delete("skill");
    if (key === "track" && value && subject && !getSubject(subject).tracks.includes(value as never)) {
      next.delete("subject");
    }
    setLimit(PAGE);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const subjectOptions = subjects.filter((s) => !track || s.tracks.includes(track as never));

  // Small bank (~200 items): filtering on each render is cheap, and the React Compiler memoizes it.
  const terms = normalize(deferredQuery).split(/\s+/).filter(Boolean);
  const results = questionBank.filter((q) => {
    const s = getSubject(q.subject);
    if (track && !s.tracks.includes(track as never)) return false;
    if (subject && q.subject !== subject) return false;
    if (skill && q.skill !== skill) return false;
    if (difficulty && q.difficulty !== difficulty) return false;
    if (terms.length) {
      const hay = searchable.get(q.id)!;
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const filtersActive = Boolean(track || subject || skill || difficulty || query);

  return (
    <div className="stack">
      <div className={styles.filters} role="search">
        <label className="field">
          <span className="field-label">Search</span>
          <input
            className="input"
            type="search"
            value={query}
            placeholder="Words in the item, choices or explanation"
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">Track</span>
          <select className="select" value={track} onChange={(e) => setParam("track", e.target.value)}>
            <option value="">All tracks</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Subject</span>
          <select className="select" value={subject} onChange={(e) => setParam("subject", e.target.value)}>
            <option value="">All subjects</option>
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        {subject ? (
          <label className="field">
            <span className="field-label">Skill</span>
            <select className="select" value={skill} onChange={(e) => setParam("skill", e.target.value)}>
              <option value="">All skills</option>
              {getSubject(subject).skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="field">
          <span className="field-label">Difficulty</span>
          <select className="select" value={difficulty} onChange={(e) => setParam("level", e.target.value)}>
            <option value="">Any</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
      </div>

      <div className="row small" aria-live="polite">
        <span className="num">
          {results.length} of {questionBank.length} items
        </span>
        {filtersActive ? (
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setQuery("");
              router.replace(pathname, { scroll: false });
            }}
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {results.length === 0 ? (
        <p className="muted">No items match. Try fewer words or a different subject.</p>
      ) : (
        <div className={styles.ledgerWrap}>
          <div className={styles.ledgerHead} aria-hidden="true">
            <span>Ln</span>
            <span>Item</span>
            <span>Subj.</span>
            <span>Skill</span>
            <span>Lvl</span>
            <span>Prompt (open a line for answer and explanation)</span>
            <span>Mark</span>
          </div>
          <ol className={styles.ledger}>
            {results.slice(0, limit).map((q, i) => {
              const marked = bookmarks.includes(q.id);
              return (
                <li key={q.id} className={styles.item} data-marked={marked || undefined}>
                  <span className={styles.ln} aria-hidden="true">
                    {String(i + 1).padStart(3, "0")}
                  </span>
                  <details className={styles.details}>
                    <summary className={styles.summary}>
                      <span className={styles.cId}>{q.id}</span>
                      <span className={styles.cSubj}>{getSubject(q.subject).short}</span>
                      <span className={styles.cSkill}>{skillLabel(q.subject, q.skill)}</span>
                      <span className={styles.cLvl} data-level={q.difficulty}>
                        <span className="visually-hidden">Difficulty: </span>
                        {q.difficulty === "easy" ? "E" : q.difficulty === "medium" ? "M" : "H"}
                      </span>
                      <span className={styles.sumPrompt} lang={q.lang === "fil" ? "fil" : undefined}>
                        {q.prompt.split("\n")[0]}
                      </span>
                    </summary>
                    <div className={styles.open}>
                      <QuestionBody q={q} />
                      <ChoiceReview q={q} order={displayOrder(q)} />
                      <Explanation q={q} />
                      <div className="row small muted">
                        Applies to: {getSubject(q.subject).tracks.map((t) => getTrack(t).name).join(", ")}
                      </div>
                    </div>
                  </details>
                  <button
                    type="button"
                    className={styles.mark}
                    aria-pressed={marked}
                    aria-label={`${marked ? "Remove bookmark from" : "Bookmark"} item ${q.id}`}
                    onClick={() => updateState((st) => toggleBookmark(st, q.id))}
                  >
                    {marked ? "Marked" : "Mark"}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {results.length > limit ? (
        <button type="button" className="btn btn--quiet" onClick={() => setLimit((l) => l + PAGE)}>
          Show {Math.min(PAGE, results.length - limit)} more
        </button>
      ) : null}
    </div>
  );
}
