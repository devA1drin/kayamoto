"use client";

import Link from "next/link";
import type { AreaRecordGroup } from "./groups";
import { toggleHandsOnCheck } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";
import styles from "./handson.module.css";

/** Per-area self-assessment, stored under "area:<id>" keys in the same local hands-on map. */
export default function AreaRecord({ groups }: { groups: AreaRecordGroup[] }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  return (
    <section className={styles.record} aria-labelledby="area-record-h">
      <div className={styles.sheetBar}>
        <h2 id="area-record-h" className={styles.sheetTitle}>
          Sheet 2 — Area record
        </h2>
        <span className="control">Saved on this device only</span>
      </div>
      <p className={styles.recordLede}>
        Tick an exercise when you built it from the brief without opening the reference, inside its time box. Be strict:
        this record is only useful if it is honest.
      </p>
      <ol className={styles.recordGrid}>
        {groups.map((g) => {
          const ticked = new Set(state.handsOn[g.key] ?? []);
          const done = g.exercises.filter((_, i) => ticked.has(i)).length;
          return (
            <li key={g.key} className={styles.recordCard}>
              <div className={styles.recordHead}>
                <span className={styles.recordNo} aria-hidden="true">
                  {g.no}
                </span>
                <h3 className={styles.recordTitle}>{g.title}</h3>
                <span className={styles.recordCount} aria-live="polite">
                  {hydrated ? `${done}/${g.exercises.length}` : "…"}
                </span>
              </div>
              <p className={styles.recordSkills}>
                {g.subSkills.join(" · ")}
                {g.subSkillsOurs ? " (our breakdown)" : ""}
                {g.key !== "area:capstone" ? (g.inFaq2023 ? " — named in 2023 FAQ" : " — from your outline only") : ""}
              </p>
              <ul className={styles.recordList}>
                {g.exercises.map((ex, i) => (
                  <li key={ex.id}>
                    <label className="check">
                      <input
                        type="checkbox"
                        disabled={!hydrated}
                        checked={ticked.has(i)}
                        onChange={() => updateState((s) => toggleHandsOnCheck(s, g.key, i))}
                      />
                      <span>
                        Built <Link href={`/hands-on/${ex.id}`}>{ex.title}</Link> unaided{" "}
                        <span className="small muted">({ex.level})</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
