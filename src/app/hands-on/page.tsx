
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import Cite from "@/components/Cite";
import AreaRecord from "@/components/handson/AreaRecord";
import { toGroups } from "@/components/handson/groups";
import HandsOnMatrix, { type MatrixRow } from "@/components/handson/HandsOnMatrix";
import styles from "@/components/handson/handson.module.css";
import { capstoneTasks, HANDS_ON_COVERAGE_NOTE, handsOnAreas, handsOnTasks, LANGUAGE_NOTE, specNo, tasksForArea } from "@/content/handson";

export const metadata: Metadata = {
  title: "DICT hands-on exercises by coverage area",
  description:
    "Original programming exercises mapped to seven hands-on coverage areas, with specs, sample runs, rubrics, self-checks and Java and C# reference solutions.",
};

export default function HandsOnPage() {
  const rows: MatrixRow[] = handsOnTasks.map((t) => ({
    id: t.id,
    no: specNo(t.id),
    title: t.title,
    area: t.area,
    covers: t.covers,
    difficulty: t.difficulty,
    minutes: t.minutes,
    checks: t.selfChecks.length,
  }));

  return (
    <div className={`page ${styles.page}`} data-track="dict">
      <header className={styles.head}>
        <div className={styles.headBar}>
          <span><T text="$ ls hands-on --by=coverage"/></span>
          <span>{handsOnTasks.length}<T text=" specs · 7 areas · self-assessed"/></span>
        </div>
        <div className={styles.headBody}>
          <p className={styles.kicker}><T text="DICT · Stage 2 practice"/></p>
          <h1 className={styles.title}><T text="Hands-on exercises, mapped to coverage"/></h1>
          <p className={styles.lede}><T text=" Each spec sheet is a console program to build in your own editor: a scenario, exact input and output, a sample run, edge cases, a rubric tied to sub-skills, and reference solutions in Java and C# you can reveal when you are done. "/></p>
          <dl className={styles.headFacts}>
            <div>
              <dt><T text="Per area"/></dt>
              <dd>
                {handsOnAreas.map((a) => tasksForArea(a.id).length).join(" / ")}<T text=" exercises (warm-up + exam-level) "/></dd>
            </div>
            <div>
              <dt><T text="Capstones"/></dt>
              <dd>{capstoneTasks().length}<T text=" six-hour rehearsals across all areas"/></dd>
            </div>
            <div>
              <dt><T text="Grading"/></dt>
              <dd><T text="None automatic. You score yourself."/></dd>
            </div>
          </dl>
        </div>
      </header>

      <aside className={styles.honesty} aria-label="About this coverage list">
        <p className={styles.honestyTag}><T text="Read first"/></p>
        <div className="stack-sm">
          <p>
            <strong><T text="User-provided coverage."/></strong> {HANDS_ON_COVERAGE_NOTE}
          </p>
          <p>
            <strong><T text="Self-assessed."/></strong><T text=" This site can run sample code through Judge0 with your consent; full rubrics remain self-assessed. Rubric points are our own practice weighting, not DICT scoring. Exercises are original and are not DICT examination tasks. Fare tables, fees and contribution rates inside them are made up for practice. "/></p>
          <Cite ids={["user-outline", "dict-faq-2023-copy"]} prefix="Coverage from" />
        </div>
      </aside>

      <HandsOnMatrix areas={handsOnAreas} rows={rows} languageNote={LANGUAGE_NOTE} />

      <AreaRecord groups={toGroups(handsOnAreas, handsOnTasks)} />

      <p className="small muted"><T text=" Reference solutions were compiled and run against each sample on Java 21 and .NET 8 when this site was built. Your environment at the exam may differ; see "/><Link href="/sources"><T text="Sources"/></Link><T text=" for what we could and could not verify. "/></p>
    </div>
  );
}
