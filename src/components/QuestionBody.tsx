
import { T } from "@/components/features/LanguageProvider";
import LocalizedExplanation from "./features/LocalizedExplanation";
import type { Question } from "@/content/types";
import styles from "./Question.module.css";

/** Passage, code/table block and prompt — shared by the runner, results and bank views. */
export default function QuestionBody({ q, headingId }: { q: Question; headingId?: string }) {
  return (
    <div className={styles.body} lang={q.lang === "fil" ? "fil" : undefined}>
      {q.passage ? (
        <blockquote className={styles.passage}>
          <span className={`eyebrow ${styles.passageLabel}`}>{q.lang === "fil" ? "Basahin" : "Read"}</span>
          {q.passage}
        </blockquote>
      ) : null}
      {q.code ? (
        <div className={styles.codeWrap}>
          {q.codeLang ? <span className="eyebrow">{q.codeLang}</span> : null}
          <pre className="code-block">
            <code>{q.code}</code>
          </pre>
        </div>
      ) : null}
      <p className={styles.prompt} id={headingId}>
        {q.prompt}
      </p>
    </div>
  );
}

export const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Static choice list with the correct answer and (optionally) the learner's pick marked. */
export function ChoiceReview({
  q,
  order,
  picked,
}: {
  q: Question;
  order?: number[];
  picked?: number | null;
}) {
  const ord = order ?? q.choices.map((_, i) => i);
  return (
    <ol className={styles.choices}>
      {ord.map((orig, pos) => {
        const isCorrect = orig === q.answer;
        const isPicked = picked === orig;
        const cls = isCorrect ? styles.correct : isPicked ? styles.picked : "";
        return (
          <li key={orig} className={`${styles.choice} ${cls}`}>
            <span className={styles.letter}>{LETTERS[pos]}</span>
            <span>{q.choices[orig]}</span>
            <span className={`${styles.mark} ${isCorrect ? styles.markGood : styles.markBad}`}>
              <T text={isCorrect && isPicked ? "Your answer · correct" : isCorrect ? "Correct answer" : isPicked ? "Your answer" : ""}/>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Explanation({ q }: { q: Question }) {
  return (
    <div className={styles.explain}>
      <LocalizedExplanation text={q.explanation} originalFil={q.lang==="fil"}/>
    </div>
  );
}
