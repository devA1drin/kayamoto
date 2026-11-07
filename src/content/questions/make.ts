import { keepsOrder } from "../choice-order";
import type { Difficulty, Question, SubjectId } from "../types";

type Extra = Pick<Question, "passage" | "code" | "codeLang">;

/** Small stable hash of an id, used to vary where the correct answer sits. */
function idHash(id: string): number {
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Items are written with the correct answer in any position. For free-order
 * choices the list is rotated by a stable amount derived from the id, so the
 * stored answer position varies across the bank (sessions shuffle again anyway).
 * Fixed-order choices — "(A) …", "None of these", "No error" — are left as written.
 */
function place(id: string, choices: string[], answer: number): { choices: string[]; answer: number } {
  if (keepsOrder(choices)) return { choices, answer };
  const n = choices.length;
  const k = idHash(id) % n;
  return {
    choices: choices.map((_, i) => choices[(i + k) % n]),
    answer: (answer - k + n) % n,
  };
}

/**
 * Compact constructor used by the larger question files. Language follows the
 * subject: Verbal (Filipino) items are "fil", everything else "en".
 */
export function itemsFor(subject: SubjectId) {
  return (
    id: string,
    skill: string,
    difficulty: Difficulty,
    prompt: string,
    choices: string[],
    answer: number,
    explanation: string,
    extra: Extra = {},
  ): Question => ({
    id,
    subject,
    skill,
    difficulty,
    lang: subject === "verbal-fil" ? "fil" : "en",
    ...extra,
    prompt,
    ...place(id, choices, answer),
    explanation,
  });
}
