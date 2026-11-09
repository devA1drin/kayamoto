import type { Question } from "./types";

/**
 * Per-option notes: why a specific wrong choice is wrong. Keyed by question id,
 * then by the exact choice text (choice positions are shuffled, text is stable).
 * Written only where the reason is clear; other items fall back to the general
 * explanation. tests/content.test.ts checks every key matches a wrong choice.
 */
export const whyWrong: Record<string, Record<string, string>> = {
  // ── Verbal Ability (English) ──
  "ven-001": {
    confidential: "Nothing in the sentence says the report was secret; members skipped it because of its length.",
    inaccurate: "The clue is that members read only the summary — a sign of length, not of errors.",
    late: "Timing is not mentioned. Reading only the summary points to too many words.",
  },
  "ven-002": {
    ancient: "Ancient means very old; ephemeral describes something that lasts only a short time.",
    transparent: "Transparent means see-through or open; it has nothing to do with duration.",
    essential: "Essential means necessary. Ephemeral is about how briefly something lasts.",
  },
  "ven-003": {
    timid: "Timid means shy. The opposite of candid (frank, open) is holding back — guarded.",
    cheerful: "Cheerful describes mood, not openness, so it is not an opposite of candid.",
    honest: "Honest is close to candid in meaning — a synonym, not an antonym.",
  },
  "ven-004": {
    aggravate: "Aggravate means to make worse. The word 'but' signals the plan was meant to do the opposite.",
    document: "Documenting delays would not contrast with 'it only made them worse'.",
    celebrate: "Nobody plans to celebrate delays; the sentence needs a word for reducing them.",
  },
  "ven-005": {
    was: "With neither…nor, the verb agrees with the nearer subject, 'clerks', which is plural.",
    is: "'Is' is singular and present; the nearer subject 'clerks' is plural.",
    "has been": "'Has' is singular; the verb must agree with the plural 'clerks'.",
  },
  "ven-006": {
    conclusive: "Conclusive evidence would settle the matter, so the panel would not need more documents.",
    abundant: "If evidence were abundant, asking for more documents would not follow.",
    convincing: "Convincing evidence would let the panel decide; asking for more shows it was not.",
  },
  "ven-007": {
    "(A) Each of the applicants":
      "'Each of the applicants' is correct; the problem is the verb that follows, which must be singular.",
    "(C) the required documents": "This part is correct. The error is 'have', which should be 'has' to agree with 'each'.",
    "(D) No error": "There is an error: 'each' is singular, so it takes 'has submitted'.",
  },
  "ven-008": {
    "(A) The data clerk,": "The subject is fine. Phrases like 'along with' do not make it plural, so the verb must be 'was'.",
    "(B) along with her two assistants,": "The phrase is correct as written; it just does not change the singular subject.",
    "(D) No error": "There is an error: the subject 'clerk' is singular, so 'were' should be 'was'.",
  },
  "ven-009": {
    "(B) the head of the office,": "This part is fine. The error is the verb in the contrary-to-fact 'if' clause.",
    "(C) I would approve the request": "'Would approve' is the correct form for this kind of conditional.",
    "(D) No error": "Formal English uses 'If I were' for an unreal condition, so (A) is an error.",
  },
  "ven-010": {
    "(B) the memo": "'The memo' is correct. The error is the pronoun after the preposition 'between'.",
    "(C) is difficult to follow": "Subject and verb agree here. The error is 'I', which should be 'me'.",
    "(D) No error": "'Between' is a preposition, so it takes the object pronoun: 'between you and me'.",
  },
  "ven-011": {
    "Walking to the office, the rain soaked my documents.": "Dangling modifier: this says the rain was walking.",
    "Walking to the office, my documents were soaked by the rain.":
      "Dangling modifier: this says the documents were walking.",
    "The rain, walking to the office, soaked my documents.": "This openly makes the rain the walker.",
  },
  "ven-012": {
    "The job requires typing, filing, and to answer calls.": "'To answer' breaks the -ing pattern of the list.",
    "The job requires to type, filing, and answering calls.": "'To type' does not match 'filing' and 'answering'.",
    "The job requires typing, to file, and answering calls.": "'To file' breaks the -ing pattern.",
  },
  "ven-013": {
    "The office opens at eight, applicants should come early.":
      "A comma alone cannot join two complete sentences (a comma splice).",
    "The office opens at eight applicants should come early.": "Two sentences run together with no punctuation.",
    "The office opens, at eight applicants, should come early.": "The commas split the sentences in the wrong places.",
  },
  "ven-014": {
    "Q-R-P-S": "S introduces the topic ('three steps'), so it must come first, not last.",
    "S-R-Q-P": "'Then' (R) cannot come before 'First' (Q).",
    "Q-S-R-P": "The step 'First' cannot come before the sentence that introduces the steps.",
  },
  "ven-015": {
    "Q-P-R-S": "'As a result' (P) needs the sensors' readings (R) before it to make sense.",
    "R-Q-P-S": "'These sensors' (R) refers back to sensors already introduced in Q.",
    "S-Q-R-P": "S is a summary ('in short'), so it belongs at the end.",
  },
  "ven-018": {
    "removing the rule": "The rule stays; the phrase is about making its cost lighter.",
    "delaying the deadline": "Nothing about timing is mentioned; 'burden' refers to the cost.",
    "hiding the expense": "Softening a burden lessens it; it does not conceal it.",
  },
  "ven-019": {
    "long and detailed": "A one-word 'No.' is the opposite of long and detailed.",
    "polite and warm": "Nothing in 'No.' suggests warmth; terse means short to the point of curt.",
    uncertain: "'No.' is definite, not uncertain.",
  },

  // ── Numerical Ability ──
  "num-001": {
    "5/7": "This adds tops and bottoms (3+2)/(4+3). Fractions need a common denominator first.",
    "1 1/12": "13/12 would need 9/12 + 4/12; but 2/3 = 8/12, not 4/12.",
    "1 1/2": "1 1/2 = 18/12, one twelfth too many: 9/12 + 8/12 = 17/12.",
  },
  "num-002": {
    "0.01": "Too many places: 25 × 4 = 100 with three decimal places is 0.100 = 0.1.",
    "1.0": "This ignores the decimal places. 0.25 × 0.4 is less than 0.4.",
    "0.001": "The three places apply to 100, giving 0.100, not to 1.",
  },
  "num-003": {
    "64": "64 is only 10% of 640. 15% adds another 5% (32).",
    "84": "84 is not 0.15 × 640. 10% = 64 and 5% = 32, so 96.",
    "106": "Too high: 15% of 640 is 64 + 32 = 96.",
  },
  "num-004": {
    "0": "Work left to right for × and ÷: 48 ÷ 6 = 8, × 2 = 16; then 16 + 9 − 4 = 21.",
    "25": "This skips the final − 4: 16 + 9 = 25, then 25 − 4 = 21.",
    "9": "This multiplies 6 × 2 first. Division and multiplication go left to right: 48 ÷ 6 first.",
  },
  "num-005": {
    "5/8": "5/8 = 0.625, which is less than 13/20 = 0.65.",
    "0.6": "0.6 is the smallest of the four values.",
    "62%": "62% = 0.62, which is less than 0.65.",
  },
  "num-006": {
    "38": "The gaps grow by 2 (4, 6, 8, 10), so the next gap is 12, not 8.",
    "40": "This repeats the last gap of 10. The gaps increase: next is 12.",
    "44": "This adds 14; the next gap in 4, 6, 8, 10 is 12.",
  },
  "num-007": {
    "0": "Each term is divided by 3, not reduced by 3: 3 ÷ 3 = 1.",
    "1/3": "That is two steps ahead: 3 ÷ 3 = 1, then 1 ÷ 3 = 1/3.",
    "-3": "The pattern divides by 3; it never subtracts.",
  },
  "num-008": {
    "13": "The pattern alternates +3, −1. After 12 comes −1, giving 11.",
    "14": "After +3 to reach 12, the next step is −1.",
    "15": "This adds 3 again; the steps alternate +3 and −1.",
  },
  "num-009": {
    "30": "These are perfect squares (1², 2², … 5²); the next is 6² = 36.",
    "35": "6² is 36, not 35.",
    "49": "49 is 7², which skips 6².",
  },
  "num-010": {
    "25": "The gaps double (1, 2, 4, 8), so the next gap is 16, not 8.",
    "31": "The next gap is 16: 17 + 16 = 33.",
    "34": "This doubles 17. The rule is to add a doubling gap: 17 + 16 = 33.",
  },
  "num-011": {
    "₱650": "20% of ₱850 is ₱170, not ₱200.",
    "₱700": "₱850 − ₱170 = ₱680, not ₱700.",
    "₱830": "This takes off ₱20, not 20%.",
  },
  "num-012": {
    "1.5 hours": "This halves B's time as if A were as fast as B. Add rates: 1/6 + 1/3 = 1/2 per hour.",
    "4.5 hours": "Averaging the times ignores that working together is faster than either alone.",
    "9 hours": "Adding the times gives longer than either alone; together must be faster than 3 hours.",
  },
  "num-013": {
    "70 km/h": "240 ÷ 3.2 h is 75, not 70.",
    "72 km/h": "12 minutes is 0.2 h, so the time is 3.2 h: 240 ÷ 3.2 = 75.",
    "80 km/h": "This ignores the 12 minutes: 240 ÷ 3 = 80.",
  },
  "num-014": {
    "10": "Mother 30; in 12 years 42 and 22 — not twice as old.",
    "14": "Mother 42; in 12 years 54 and 26 — not twice as old.",
    "18": "Mother 54; in 12 years 66 and 30 — not twice as old.",
  },
  "num-015": {
    "₱16,000": "That is the smaller share (4 parts of ₱4,000).",
    "₱18,000": "That is an equal split; the ratio is 4 : 5, not 1 : 1.",
    "₱22,500": "This uses 5/8; the total has 4 + 5 = 9 parts.",
  },
  "num-016": {
    "85": "Scoring the target average again is not enough: she needs 340 − 250 = 90.",
    "88": "82 + 90 + 78 + 88 = 338, two short of 340.",
    "92": "That overshoots: 250 + 92 = 342, an average of 85.5.",
  },
  "num-017": {
    "₱1,080": "Interest = 20,000 × 0.06 × 9/12 = ₱900.",
    "₱1,200": "That is a full year's interest; 9 months is 9/12 of a year.",
    "₱10,800": "This treats 9 months as 9 years.",
  },
  "num-018": {
    "20%": "This divides by the new price. Percent increase uses the original: 200 ÷ 800.",
    "80%": "800 is the original price, not a percent of change.",
    "200%": "₱200 is the increase in pesos; as a percent of ₱800 it is 25%.",
  },
  "num-019": {
    "24": "24 is the smallest of the three (24 + 26 + 28).",
    "26": "26 is the middle number (78 ÷ 3).",
    "30": "26 + 28 + 30 = 84, not 78.",
  },
};

/** The note for picking `choice` (original index) on `q`, if one has been written. */
export function wrongNote(q: Question, choice: number): string | undefined {
  if (choice === q.answer) return undefined;
  return whyWrong[q.id]?.[q.choices[choice]];
}
