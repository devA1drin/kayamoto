"use client";
import { T } from "@/components/features/LanguageProvider";


import dynamic from "next/dynamic";
import { useEffect, useEffectEvent, useState } from "react";
import { updateSettings } from "@/lib/storage";
import { updateState, useStoredState } from "@/lib/store";
import { useReducedMotion, useWebGL } from "./env";
import { speak, speechAvailable } from "./speech";
import type { TutorMood, TutorPhase } from "./TutorScene";
import styles from "./tutor.module.css";

/** The 3D scene is split into its own chunk and only loaded in the browser when shown. */
const TutorScene = dynamic(() => import("./TutorScene"), {
  ssr: false,
  loading: () => <TutorStill mood="idle" />,
});

const ACCENT: Record<string, string> = {
  "cse-pro": "#2a4677",
  "cse-sub": "#9a3a1f",
  dict: "#2a5f55",
  mixed: "#34405a",
};

export interface TutorLine {
  /** Changes for every new verdict (e.g. `${questionId}:${attempt}`). */
  key: string;
  mood: Exclude<TutorMood, "idle">;
  /** What the tutor says in the bubble and reads aloud. */
  say: string;
  lang: "en" | "fil";
}

/**
 * Tutor beside the feedback. The full explanation is always rendered as normal
 * text by the caller; the bubble is a visual echo (aria-hidden) and the verdict
 * is announced by the caller's live region.
 */
export default function Tutor({ line, track }: { line: TutorLine | null; track: string }) {
  const { settings } = useStoredState();
  const reduced = useReducedMotion();
  const webgl = useWebGL();
  const [phase, setPhase] = useState<TutorPhase>("rest");
  const [typed, setTyped] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [eventNo, setEventNo] = useState(0);
  const [seenKey, setSeenKey] = useState<string | null>(null);

  // New verdict: restart the reaction (state adjusted during render, not in an effect).
  if (line && line.key !== seenKey) {
    setSeenKey(line.key);
    setPhase("react");
    setTyped(reduced ? line.say.length : 0);
    setEventNo((n) => n + 1);
  }

  // React for a moment, then explain.
  useEffect(() => {
    if (phase !== "react") return;
    const h = window.setTimeout(() => setPhase("explain"), reduced ? 0 : line?.mood === "wrong" ? 2100 : 1400);
    return () => window.clearTimeout(h);
  }, [phase, reduced, line?.mood, eventNo]);

  // Type the bubble out while explaining (instant when motion is reduced).
  const total = line?.say.length ?? 0;
  useEffect(() => {
    if (phase !== "explain" || typed >= total) return;
    const h = window.setTimeout(() => setTyped((n) => Math.min(total, n + 3)), 28);
    return () => window.clearTimeout(h);
  }, [phase, typed, total]);

  // Read aloud when enabled, once per verdict.
  const startSpeech = useEffectEvent(() => {
    if (!line || !settings.readAloud) return () => {};
    return speak(line.say, line.lang, () => setSpeaking(true), () => setSpeaking(false));
  });
  useEffect(() => {
    if (phase !== "explain") return;
    const stop = startSpeech();
    return () => {
      stop();
      setSpeaking(false);
    };
  }, [phase, eventNo]);

  if (!settings.tutor) {
    return (
      <div className={styles.hidden}>
        <button
          type="button"
          className="btn btn--quiet btn--small"
          onClick={() => updateState((s) => updateSettings(s, { tutor: true }))}
        ><T text=" Show tutor "/></button>
      </div>
    );
  }

  const mood: TutorMood = line?.mood ?? "idle";
  const typing = phase === "explain" && typed < total;
  const talking = speaking || typing;
  const shown = line ? line.say.slice(0, phase === "react" && !reduced ? 0 : typed) : "";

  return (
    <aside className={styles.tutor} data-mood={mood} aria-label="Tutor">
      <div className={styles.stage}>
        {webgl ? (
          <TutorScene
            mood={mood}
            phase={line ? phase : "rest"}
            talking={talking}
            accent={ACCENT[track] ?? ACCENT.mixed}
            reduced={reduced}
            eventKey={eventNo}
          />
        ) : (
          <TutorStill mood={mood} />
        )}
      </div>
      <div className={styles.bubble} aria-hidden="true">
        {line ? (
          <p lang={line.lang === "fil" ? "fil" : undefined}>
            {shown}
            {typing ? <span className={styles.caret} /> : null}
          </p>
        ) : (
          <p className={styles.waiting}><T text="Choose an answer, then press Check. I will tell you why."/></p>
        )}
      </div>
      <div className={styles.controls}>
        {speechAvailable() ? (
          <button
            type="button"
            className="btn btn--quiet btn--small"
            aria-pressed={settings.readAloud}
            onClick={() => updateState((s) => updateSettings(s, { readAloud: !s.settings.readAloud }))}
          ><T text=" Read aloud: "/><T text={settings.readAloud ? "on" : "off"}/>
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--quiet btn--small"
          onClick={() => updateState((s) => updateSettings(s, { tutor: false }))}
        ><T text=" Hide tutor "/></button>
      </div>
    </aside>
  );
}

/** Static fallback drawing (no WebGL, or while the 3D chunk loads). */
export function TutorStill({ mood }: { mood: TutorMood }) {
  return (
    <svg viewBox="0 0 160 160" className={styles.still} role="img" aria-label="Tutor illustration">
      <rect x="38" y="104" width="84" height="56" rx="18" fill="var(--accent)" />
      <path d="M72 104 L80 124 L88 104 Z" fill="#f3f1ea" />
      <circle cx="80" cy="70" r="34" fill="#c08e6c" />
      <path d="M46 66 A34 34 0 0 1 114 66 Q100 50 80 50 Q60 50 46 66 Z" fill="#211b18" />
      <circle cx="68" cy="72" r="9" fill="none" stroke="#1b1f27" strokeWidth="2" />
      <circle cx="92" cy="72" r="9" fill="none" stroke="#1b1f27" strokeWidth="2" />
      <line x1="77" y1="72" x2="83" y2="72" stroke="#1b1f27" strokeWidth="2" />
      <circle cx="68" cy="72" r="2.6" fill="#1b1f27" />
      <circle cx="92" cy="72" r="2.6" fill="#1b1f27" />
      {mood === "wrong" ? (
        <>
          <line x1="61" y1="59" x2="73" y2="61" stroke="#211b18" strokeWidth="2.4" />
          <line x1="87" y1="61" x2="99" y2="59" stroke="#211b18" strokeWidth="2.4" />
          <line x1="72" y1="90" x2="88" y2="89" stroke="#5e2f28" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="61" y1="58" x2="73" y2="58" stroke="#211b18" strokeWidth="2.4" />
          <line x1="87" y1="58" x2="99" y2="58" stroke="#211b18" strokeWidth="2.4" />
          <path
            d={mood === "correct" ? "M70 87 Q80 96 90 87" : "M72 89 Q80 92 88 89"}
            fill="none"
            stroke="#5e2f28"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
