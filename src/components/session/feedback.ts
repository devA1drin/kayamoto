import type { Question } from "@/content/types";
import { wrongNote } from "@/content/why-wrong";

export interface Verdict {
  correct: boolean;
  /** Short announcement for the live region. */
  announce: string;
  /** Why the picked option is wrong, when a specific note exists. */
  note?: string;
  /** What the tutor says (bubble + read aloud). */
  say: string;
}

/** Build the verdict text for picking `picked` (original choice index) on `q`. */
/** Quote a choice inside a sentence without doubling its own final stop ("rain.”." → "rain.”"). */
const quoted = (text: string) => (/[.!?]$/.test(text) ? `“${text}”` : `“${text}”.`);

export function verdictFor(q: Question, picked: number, letterOf: (orig: number) => string): Verdict {
  const fil = q.lang === "fil";
  const right = q.choices[q.answer];
  if (picked === q.answer) {
    return {
      correct: true,
      announce: fil ? `Tama. Ang sagot ay ${letterOf(q.answer)}.` : `Correct. The answer is ${letterOf(q.answer)}.`,
      say: `${fil ? "Tama." : "Correct."} ${q.explanation}`,
    };
  }
  const note = wrongNote(q, picked);
  const chose = q.choices[picked];
  const lead = fil
    ? `Hindi pa tama. Pinili mo ang ${letterOf(picked)}, ${quoted(chose)}`
    : `Not quite. You chose ${letterOf(picked)}, ${quoted(chose)}`;
  const answer = fil ? `Ang tamang sagot ay ${letterOf(q.answer)}, ${quoted(right)}` : `The answer is ${letterOf(q.answer)}, ${quoted(right)}`;
  return {
    correct: false,
    announce: fil
      ? `Mali. Ang tamang sagot ay ${letterOf(q.answer)}.`
      : `Incorrect. The correct answer is ${letterOf(q.answer)}.`,
    note,
    say: [lead, note, answer, q.explanation].filter(Boolean).join(" "),
  };
}
