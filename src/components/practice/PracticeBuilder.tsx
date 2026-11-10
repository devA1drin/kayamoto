"use client";
import { T } from "@/components/features/LanguageProvider";


import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { cseFormat } from "@/content/sources";
import { findSubject, getSubject, getTrack, isTrackId, tracks } from "@/content/taxonomy";
import type { SubjectId, TrackId } from "@/content/types";
import { formatMinutes, plural } from "@/lib/format";
import { availableCount, MAX_SESSION, officialPaceSec, selectQuestions } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { startSession } from "@/lib/session-actions";
import { updateSettings } from "@/lib/storage";
import { updateState, useStoredState } from "@/lib/store";
import styles from "./builder.module.css";

const COUNTS = [10, 20, 30, 50] as const;
type TimerMode = "off" | "official" | "custom";

function initialSubjects(track: TrackId, param: string | null): SubjectId[] {
  const all = getTrack(track).subjects;
  if (!param) return all;
  const wanted = param.split(",").filter((s) => findSubject(s) && all.includes(s as SubjectId));
  return wanted.length ? (wanted as SubjectId[]) : all;
}

export default function PracticeBuilder() {
  const params = useSearchParams();
  const router = useRouter();
  const formId = useId();

  const qTrack = params.get("track");
  const startTrack: TrackId = isTrackId(qTrack) ? qTrack : "cse-pro";
  const qCount = params.get("count");
  const qTimer = params.get("timer");

  const [track, setTrack] = useState<TrackId>(startTrack);
  const [selected, setSelected] = useState<SubjectId[]>(() => initialSubjects(startTrack, params.get("subject")));
  const [count, setCount] = useState<number | "all">(
    qCount === "all" ? "all" : COUNTS.includes(Number(qCount) as (typeof COUNTS)[number]) ? Number(qCount) : 10,
  );
  const [timer, setTimer] = useState<TimerMode>(
    qTimer === "official" && officialPaceSec(startTrack) ? "official" : qTimer === "custom" ? "custom" : "off",
  );
  const [customMin, setCustomMin] = useState(15);
  const [withGenerated, setWithGenerated] = useState(false);
  // null = follow the saved preference (Settings.studyMode) until the learner picks.
  const [feedbackPick, setFeedbackPick] = useState<"study" | "exam" | null>(null);
  const { settings } = useStoredState();
  const feedback = feedbackPick ?? (settings.studyMode ? "study" : "exam");

  const trackInfo = getTrack(track);
  const pace = officialPaceSec(track);
  const level = cseFormat.levels.find((l) => l.track === track);
  const generatedAllowed = track !== "dict" && selected.includes("numerical");
  const useGenerated = generatedAllowed && withGenerated;
  const authored = availableCount(track, selected);
  const maxItems = useGenerated ? MAX_SESSION : Math.min(authored, MAX_SESSION);
  const wanted = count === "all" ? maxItems : count;
  const finalCount = Math.min(wanted, maxItems);
  const timeLimitSec =
    timer === "off" ? null : timer === "official" && pace ? pace * finalCount : Math.max(1, customMin) * 60;

  const changeTrack = (t: TrackId) => {
    setTrack(t);
    setSelected(getTrack(t).subjects);
    if (!officialPaceSec(t) && timer === "official") setTimer("off");
  };

  const toggleSubject = (s: SubjectId) =>
    setSelected((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected.length || finalCount === 0) return;
    const seed = newSeed();
    const ids = selectQuestions({ track, subjects: selected, count: finalCount, seed, includeGenerated: useGenerated });
    const scope =
      selected.length === 1
        ? getSubject(selected[0]).short
        : selected.length === trackInfo.subjects.length
          ? "all subjects"
          : plural(selected.length, "subject");
    const id = startSession({
      label: `${trackInfo.name} · ${scope} · ${ids.length} items${timeLimitSec ? " · timed" : ""}`,
      track,
      subjects: selected,
      questionIds: ids,
      timeLimitSec,
      seed,
      study: feedback === "study",
    });
    updateState((st) => updateSettings(st, { studyMode: feedback === "study" }));
    router.push(`/session/${id}`);
  };

  return (
    <form className={styles.layout} onSubmit={start} aria-labelledby={`${formId}-h`}>
      <h2 id={`${formId}-h`} className="visually-hidden"><T text=" Practice set options "/></h2>
      <div className={styles.options}>
        <fieldset className={styles.block}>
          <legend className={styles.legend}><T text="1. Track"/></legend>
          <div className="segmented" role="radiogroup">
            {tracks.map((t) => (
              <label key={t.id}>
                <input
                  type="radio"
                  name="track"
                  value={t.id}
                  checked={track === t.id}
                  onChange={() => changeTrack(t.id)}
                />
                <span><T text={t.name}/></span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.block}>
          <legend className={styles.legend}><T text="2. Subjects"/></legend>
          <div className={styles.subjectGrid}>
            {trackInfo.subjects.map((sid) => {
              const s = getSubject(sid);
              const n = availableCount(track, [sid]);
              return (
                <label key={sid} className="check">
                  <input type="checkbox" checked={selected.includes(sid)} onChange={() => toggleSubject(sid)} />
                  <span>
                    {s.title}
                    <span className="small muted num"><T text=" · "/>{n}</span>
                    {s.coverageBasis === "supplementary" ? <span className="small muted"><T text=" · supplementary"/></span> : null}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="row small">
            <button type="button" className="linkish" onClick={() => setSelected(trackInfo.subjects)}><T text=" Select all "/></button>
            <button type="button" className="linkish" onClick={() => setSelected([])}><T text=" Clear "/></button>
          </div>
          {generatedAllowed ? (
            <label className="check small">
              <input type="checkbox" checked={withGenerated} onChange={(e) => setWithGenerated(e.target.checked)} />
              <span><T text=" Add generated numerical drills (percent, discount, sequences, work, ratio, interest, averages). They are built from tested templates and let you practise longer sets; they are not hand-written items. "/></span>
            </label>
          ) : null}
        </fieldset>

        <fieldset className={styles.block}>
          <legend className={styles.legend}><T text="3. Length"/></legend>
          <div className="segmented">
            {COUNTS.map((c) => (
              <label key={c}>
                <input
                  type="radio"
                  name="count"
                  checked={count === c}
                  disabled={c > maxItems && c !== 10}
                  onChange={() => setCount(c)}
                />
                <span>{c}</span>
              </label>
            ))}
            <label>
              <input type="radio" name="count" checked={count === "all"} onChange={() => setCount("all")} />
              <span><T text="All available ("/>{maxItems}<T text=")"/></span>
            </label>
          </div>
          {wanted > maxItems ? (
            <p className="small" role="status"><T text=" Only "/>{maxItems}<T text=" items match your selection, so the set will have "/>{maxItems}<T text=". "/></p>
          ) : null}
        </fieldset>

        <fieldset className={styles.block}>
          <legend className={styles.legend}><T text="4. Timing"/></legend>
          <div className="segmented">
            <label>
              <input type="radio" name="timer" checked={timer === "off"} onChange={() => setTimer("off")} />
              <span><T text="Untimed"/></span>
            </label>
            <label>
              <input
                type="radio"
                name="timer"
                checked={timer === "official"}
                disabled={!pace}
                onChange={() => setTimer("official")}
              />
              <span><T text="Official pace"/></span>
            </label>
            <label>
              <input type="radio" name="timer" checked={timer === "custom"} onChange={() => setTimer("custom")} />
              <span><T text="Custom"/></span>
            </label>
          </div>
          {timer === "custom" ? (
            <label className={`field ${styles.minutes}`}>
              <span className="field-label"><T text="Minutes"/></span>
              <input
                className="input"
                type="number"
                min={1}
                max={300}
                value={customMin}
                onChange={(e) => setCustomMin(Math.max(1, Math.min(300, Number(e.target.value) || 1)))}
              />
            </label>
          ) : null}
          <p className="small muted">
            <T text={pace
              ? `Official pace is about ${pace} seconds per item (${level?.timeLimit} ÷ ${level?.testProper} scored items).`
              : "No official time limit for the DICT diagnostic has been verified, so there is no official-pace option."}/><T text={" "}/><T text=" Timed sets keep counting if you leave the page and submit automatically at zero. "/></p>
        </fieldset>

        <fieldset className={styles.block}>
          <legend className={styles.legend}><T text="5. Feedback"/></legend>
          <div className="segmented">
            <label>
              <input
                type="radio"
                name="feedback"
                checked={feedback === "study"}
                onChange={() => setFeedbackPick("study")}
              />
              <span><T text="Check each answer"/></span>
            </label>
            <label>
              <input type="radio" name="feedback" checked={feedback === "exam"} onChange={() => setFeedbackPick("exam")} />
              <span><T text="Exam style"/></span>
            </label>
          </div>
          <p className="small muted">
            <T text={feedback === "study"
              ? "Press Check after each answer to lock it and see why it is right or wrong, with the tutor explaining."
              : "No feedback until you submit, like the real sitting. Explanations appear on the score sheet."}/>
          </p>
        </fieldset>
      </div>

      <aside className={styles.summary} aria-live="polite">
        <p className="eyebrow"><T text="This set"/></p>
        <p className={styles.bigCount}>
          <span className="num">{finalCount}</span><T text=" items "/></p>
        <dl className="dl-grid small">
          <dt><T text="Subjects"/></dt>
          <dd><T text={selected.length ? plural(selected.length, "subject") : "None selected"}/></dd>
          <dt><T text="Drawn from"/></dt>
          <dd>
            {authored}<T text=" hand-written"/><T text={useGenerated ? " + generated numerical" : ""}/>
          </dd>
          <dt><T text="Timing"/></dt>
          <dd><T text={timeLimitSec ? formatMinutes(timeLimitSec) : "Untimed"}/></dd>
          <dt><T text="Feedback"/></dt>
          <dd><T text={feedback === "study" ? "After each Check" : "After submitting"}/></dd>
        </dl>
        <p className={`small ${styles.reference}`}>
          <strong><T text="Official exam, for reference:"/></strong><T text={" "}/>
          <T text={level
            ? `${level.testProper} scored items + ${level.edq} EDQ, ${level.timeLimit}.`
            : "item count and time limit not verified."}/>
        </p>
        <button className="btn" type="submit" disabled={!selected.length || finalCount === 0}><T text=" Start set "/></button>
        {!selected.length ? <p className="small"><T text="Choose at least one subject."/></p> : null}
      </aside>
    </form>
  );
}
