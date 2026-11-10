"use client";
import { T } from "@/components/features/LanguageProvider";


import Link from "next/link";
import { useAccount } from "@/components/account/AccountProvider";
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
  const {user}=useAccount();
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
  const results = (user?questionBank:["verbal-en","verbal-fil","numerical","analytical","clerical","general-info","program-simulation","databases"].map(subject=>questionBank.find(q=>q.subject===subject)!)).filter((q) => {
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
      {!user&&<p className="note"><T text="Public preview: 8 sample questions, without answers. "/><Link href="/account?next=%2Fbank"><T text="Sign in for the full question bank"/></Link><T text="."/></p>}
      <div className={styles.filters} role="search">
        <label className="field">
          <span className="field-label"><T text="Search"/></span>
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
          <span className="field-label"><T text="Track"/></span>
          <select className="select" value={track} onChange={(e) => setParam("track", e.target.value)}>
            <option value=""><T text="All tracks"/></option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                <T text={t.name}/>
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label"><T text="Subject"/></span>
          <select className="select" value={subject} onChange={(e) => setParam("subject", e.target.value)}>
            <option value=""><T text="All subjects"/></option>
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        {subject ? (
          <label className="field">
            <span className="field-label"><T text="Skill"/></span>
            <select className="select" value={skill} onChange={(e) => setParam("skill", e.target.value)}>
              <option value=""><T text="All skills"/></option>
              {getSubject(subject).skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="field">
          <span className="field-label"><T text="Difficulty"/></span>
          <select className="select" value={difficulty} onChange={(e) => setParam("level", e.target.value)}>
            <option value=""><T text="Any"/></option>
            <option value="easy"><T text="Easy"/></option>
            <option value="medium"><T text="Medium"/></option>
            <option value="hard"><T text="Hard"/></option>
          </select>
        </label>
      </div>

      <div className="row small" aria-live="polite">
        <span className="num">
          {results.length}<T text=" of "/>{questionBank.length}<T text=" items "/></span>
        {filtersActive ? (
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setQuery("");
              router.replace(pathname, { scroll: false });
            }}
          ><T text=" Reset filters "/></button>
        ) : null}
      </div>

      {results.length === 0 ? (
        <p className="muted"><T text="No items match. Try fewer words or a different subject."/></p>
      ) : (
        <div className={styles.ledgerWrap}>
          <div className={styles.ledgerHead} aria-hidden="true">
            <span><T text="Ln"/></span>
            <span><T text="Item"/></span>
            <span><T text="Subj."/></span>
            <span><T text="Skill"/></span>
            <span><T text="Lvl"/></span>
            <span><T text="Prompt (open a line for answer and explanation)"/></span>
            <span><T text="Mark"/></span>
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
                        <span className="visually-hidden"><T text="Difficulty: "/></span>
                        {q.difficulty === "easy" ? "E" : q.difficulty === "medium" ? "M" : "H"}
                      </span>
                      <span className={styles.sumPrompt} lang={q.lang === "fil" ? "fil" : undefined}>
                        {q.prompt.split("\n")[0]}
                      </span>
                    </summary>
                    <div className={styles.open}>
                      <QuestionBody q={q} />
                      {user&&<ChoiceReview q={q} order={displayOrder(q)} />}
                      {user&&<Explanation q={q} />}
                      <div className="row small muted"><T text=" Applies to: "/>{getSubject(q.subject).tracks.map((t) => getTrack(t).name).join(", ")}
                      </div>
                    </div>
                  </details>
                  <button
                    type="button"
                    className={styles.mark}
                    aria-pressed={marked}
                    aria-label={`${marked ? "Remove bookmark from" : "Bookmark"} item ${q.id}`}
                    disabled={!user} onClick={() => updateState((st) => toggleBookmark(st, q.id))}
                  >
                    <T text={marked ? "Marked" : "Mark"}/>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {results.length > limit ? (
        <button type="button" className="btn btn--quiet" onClick={() => setLimit((l) => l + PAGE)}><T text=" Show "/>{Math.min(PAGE, results.length - limit)}<T text=" more "/></button>
      ) : null}
    </div>
  );
}
