import type { Metadata } from "next";
import Link from "next/link";
import Cite from "@/components/Cite";
import { HandsOnProgress } from "@/components/HandsOnChecklist";
import { handsOnTasks } from "@/content/handson";
import { formatMinutes } from "@/lib/format";
import styles from "./handson.module.css";

export const metadata: Metadata = {
  title: "DICT hands-on exercises",
  description: "Original programming briefs with requirements, sample input and output, rubrics and self-checks.",
};

const LEVEL_LABEL = { "warm-up": "Warm-up", core: "Core", capstone: "Capstone" } as const;

export default function HandsOnPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">DICT · hands-on stage</p>
        <h1>Hands-on exercises</h1>
        <p className="lede">
          Written briefs for practising application development away from the screen&apos;s answer key. Build each
          one in your own editor and language, then check your work against the rubric.
        </p>
        <p className="note">
          <strong>Self-assessed.</strong> This site does not compile, run or grade code. Rubric points are our own
          practice weighting, not DICT&apos;s scoring. The briefs are original and are not DICT examination tasks.
        </p>
        <Cite ids={["dict-faq-2023-copy"]} prefix="Hands-on areas from" />
      </header>

      <ul className="ruled-list">
        {handsOnTasks.map((t) => (
          <li key={t.id} className={styles.taskRow}>
            <div className="stack-sm">
              <div className="row">
                <span className="tag">{LEVEL_LABEL[t.level]}</span>
                <span className="small muted">{formatMinutes(t.suggestedMinutes * 60)}</span>
              </div>
              <h2 className={styles.taskTitle}>
                <Link href={`/hands-on/${t.id}`}>{t.title}</Link>
              </h2>
              <p className="small muted">{t.brief}</p>
              <div className="row">
                {t.focus.map((f) => (
                  <span key={f} className="tag tag--teal">
                    {f}
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.taskSide}>
              <HandsOnProgress taskId={t.id} total={t.selfChecks.length} />
              <Link className="btn btn--quiet btn--small" href={`/hands-on/${t.id}`}>
                Open brief
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
