"use client";
import { T } from "@/components/features/LanguageProvider";


import Link from "next/link";
import { useId, useState } from "react";
import type { HandsOnArea, HandsOnAreaId, HandsOnDifficulty } from "@/content/types";
import { updateSettings, type CodeLang } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";
import styles from "./handson.module.css";

export interface MatrixRow {
  id: string;
  no: string;
  title: string;
  area: HandsOnAreaId | null;
  covers: Partial<Record<HandsOnAreaId, string[]>>;
  difficulty: HandsOnDifficulty;
  minutes: number;
  checks: number;
}

const LEVELS: { id: HandsOnDifficulty | "all"; label: string }[] = [
  { id: "all", label: "All levels" },
  { id: "warm-up", label: "Warm-up" },
  { id: "exam-level", label: "Exam-level" },
  { id: "capstone", label: "Capstone" },
];
const LEVEL_SHORT = { "warm-up": "WU", "exam-level": "EX", capstone: "CAP" } as const;
const LEVEL_LONG = { "warm-up": "Warm-up", "exam-level": "Exam-level", capstone: "Capstone" } as const;

const hours = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}` : `${m}m`);

export default function HandsOnMatrix({ areas, rows, languageNote }: { areas: HandsOnArea[]; rows: MatrixRow[]; languageNote: string }) {
  const [area, setArea] = useState<HandsOnAreaId | "all">("all");
  const [level, setLevel] = useState<HandsOnDifficulty | "all">("all");
  const state = useStoredState();
  const hydrated = useHydrated();
  const lang: CodeLang = state.settings.codeLang;
  const ids = useId();

  const shown = rows.filter((r) => (area === "all" || r.covers[area]?.length) && (level === "all" || r.difficulty === level));
  const primaryCount = (id: HandsOnAreaId) => rows.filter((r) => r.area === id).length;

  return (
    <section className={styles.matrixWrap} aria-labelledby={`${ids}-h`}>
      <div className={styles.sheetBar}>
        <h2 id={`${ids}-h`} className={styles.sheetTitle}><T text=" Sheet 1 — Coverage matrix "/></h2>
        <span className="control">
          {shown.length}<T text=" of "/>{rows.length}<T text=" exercises shown "/></span>
      </div>

      <div className={styles.filters} role="group" aria-label="Filter exercises">
        <label className={styles.filter}>
          <span className={styles.filterLabel}><T text="Area"/></span>
          <select value={area} onChange={(e) => setArea(e.target.value as HandsOnAreaId | "all")}>
            <option value="all"><T text="All areas"/></option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {String(a.no).padStart(2, "0")} {a.title}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.filter}>
          <span className={styles.filterLabel}><T text="Difficulty"/></span>
          <select value={level} onChange={(e) => setLevel(e.target.value as HandsOnDifficulty | "all")}>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset className={styles.filter}>
          <legend className={styles.filterLabel}><T text="Solution language"/></legend>
          <div className={styles.seg}>
            {(["java", "csharp"] as const).map((l) => (
              <label key={l} className={styles.segOpt}>
                <input
                  type="radio"
                  name={`${ids}-lang`}
                  value={l}
                  checked={lang === l}
                  disabled={!hydrated}
                  onChange={() => updateState((s) => updateSettings(s, { codeLang: l }))}
                />
                <span><T text={l === "java" ? "Java" : "C#"}/></span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className={styles.filterNote}>{languageNote}</p>
      </div>

      <div className={styles.scroller} role="region" aria-label="Coverage matrix, scrolls sideways" tabIndex={0}>
        <table className={styles.matrix}>
          <caption className="visually-hidden"><T text=" Exercises against the seven coverage areas. A filled mark is the exercise's primary area; a hollow mark means it also practises that area. "/></caption>
          <thead>
            <tr>
              <th scope="col" className={styles.colNo}><T text=" No. "/></th>
              <th scope="col" className={styles.colTitle}><T text=" Exercise "/></th>
              <th scope="col"><T text="Level"/></th>
              <th scope="col"><T text="Time"/></th>
              {areas.map((a) => (
                <th key={a.id} scope="col" className={`${styles.colArea} ${area === a.id ? styles.colOn : ""}`} title={a.title}>
                  <span aria-hidden="true">{String(a.no).padStart(2, "0")}</span>
                  <span className={styles.areaShort}>{a.title}</span>
                </th>
              ))}
              <th scope="col"><T text="Checks"/></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const done = hydrated ? (state.handsOn[r.id] ?? []).filter((i) => i < r.checks).length : null;
              return (
                <tr key={r.id} data-level={r.difficulty}>
                  <td className={styles.colNo}>{r.no}</td>
                  <th scope="row" className={styles.colTitle}>
                    <Link href={`/hands-on/${r.id}`}>{r.title}</Link>
                  </th>
                  <td>
                    <abbr title={LEVEL_LONG[r.difficulty]} className={styles.level}>
                      {LEVEL_SHORT[r.difficulty]}
                    </abbr>
                  </td>
                  <td className="num">{hours(r.minutes)}</td>
                  {areas.map((a) => {
                    const skills = r.covers[a.id];
                    const primary = r.area === a.id;
                    return (
                      <td key={a.id} className={`${styles.cell} ${area === a.id ? styles.colOn : ""}`} title={skills ? skills.join(", ") : undefined}>
                        {skills ? (
                          <>
                            <span aria-hidden="true" className={primary ? styles.markPrimary : styles.markAlso}>
                              <T text={primary ? "●" : "○"}/>
                            </span>
                            <span className="visually-hidden">
                              <T text={primary ? "Primary" : "Also"}/><T text=": "/>{skills.join(", ")}
                            </span>
                          </>
                        ) : (
                          <span className="visually-hidden"><T text="not covered"/></span>
                        )}
                      </td>
                    );
                  })}
                  <td className="num"><T text={done === null ? "…" : `${done}/${r.checks}`}/></td>
                </tr>
              );
            })}
            {shown.length === 0 ? (
              <tr>
                <td colSpan={5 + areas.length} className={styles.empty}><T text=" No exercise matches both filters. "/></td>
              </tr>
            ) : null}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={4}><T text=" Primary exercises per area "/></th>
              {areas.map((a) => (
                <td key={a.id} className="num">
                  {primaryCount(a.id)}
                </td>
              ))}
              <td />
            </tr>
            <tr>
              <th scope="row" colSpan={4}><T text=" Named in the 2023 FAQ copy "/></th>
              {areas.map((a) => (
                <td key={a.id}><T text={a.inFaq2023 ? "Yes" : "—"}/></td>
              ))}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className={styles.legend}>
        <span aria-hidden="true" className={styles.markPrimary}><T text=" ● "/></span><T text={" "}/><T text=" primary area "/><T text={" "}/>
        <span aria-hidden="true" className={styles.markAlso}><T text=" ○ "/></span><T text={" "}/><T text=" also practised WU warm-up · EX exam-level · CAP six-hour capstone · Checks = self-checks ticked on this device. Hover or focus a mark to see the sub-skills. "/></p>
    </section>
  );
}
