import type { Question } from "../types";

const S = "analytical" as const;

const SPENDING_TABLE = `Office supplies spending, by quarter (₱)
Q1  12,000
Q2  15,000
Q3   9,000
Q4  14,000`;

export const analytical: Question[] = [
  {
    id: "ana-001",
    subject: S,
    skill: "word-analogy",
    difficulty: "easy",
    lang: "en",
    prompt: "THERMOMETER : TEMPERATURE :: ODOMETER : ______",
    choices: ["speed", "distance", "fuel", "time"],
    answer: 1,
    explanation:
      "Instrument : what it measures. A thermometer measures temperature; an odometer measures distance travelled. Speed is measured by a speedometer.",
  },
  {
    id: "ana-002",
    subject: S,
    skill: "word-analogy",
    difficulty: "easy",
    lang: "en",
    prompt: "AUTHOR : NOVEL :: COMPOSER : ______",
    choices: ["orchestra", "instrument", "symphony", "audience"],
    answer: 2,
    explanation: "Creator : work created. A composer creates a symphony. An orchestra performs it.",
  },
  {
    id: "ana-003",
    subject: S,
    skill: "word-analogy",
    difficulty: "easy",
    lang: "en",
    prompt: "PETAL : FLOWER :: PAGE : ______",
    choices: ["book", "word", "paper", "library"],
    answer: 0,
    explanation: "Part : whole. A petal is part of a flower; a page is part of a book.",
  },
  {
    id: "ana-004",
    subject: S,
    skill: "word-analogy",
    difficulty: "medium",
    lang: "en",
    prompt: "SPARK : FIRE :: VIRUS : ______",
    choices: ["doctor", "medicine", "infection", "cell"],
    answer: 2,
    explanation: "Cause : effect. A spark can start a fire; a virus can cause an infection.",
  },
  {
    id: "ana-005",
    subject: S,
    skill: "word-analogy",
    difficulty: "medium",
    lang: "en",
    prompt: "3 : 27 :: 5 : ______",
    choices: ["15", "25", "75", "125"],
    answer: 3,
    explanation: "The second number is the cube of the first: 3³ = 27, 5³ = 125.",
  },
  {
    id: "ana-006",
    subject: S,
    skill: "logic",
    difficulty: "medium",
    lang: "en",
    prompt:
      "All auditors are accountants. Some accountants are lawyers. Which conclusion necessarily follows?",
    choices: [
      "Some auditors are lawyers.",
      "No auditor is a lawyer.",
      "All lawyers are accountants.",
      "None of these conclusions necessarily follows.",
    ],
    answer: 3,
    explanation:
      "The lawyers who are accountants might or might not include auditors. Nothing forces an overlap, and nothing rules one out, so no listed conclusion is certain.",
  },
  {
    id: "ana-007",
    subject: S,
    skill: "logic",
    difficulty: "easy",
    lang: "en",
    prompt: "If the report is late, the team is penalized. The team was not penalized. What follows?",
    choices: [
      "The report was late.",
      "The report was not late.",
      "The team will be penalized next time.",
      "Nothing can be concluded.",
    ],
    answer: 1,
    explanation:
      "This is modus tollens: if P then Q; not Q; therefore not P. Had the report been late, a penalty would have followed.",
  },
  {
    id: "ana-008",
    subject: S,
    skill: "logic",
    difficulty: "medium",
    lang: "en",
    prompt: "If it rains, the ceremony is moved indoors. The ceremony was moved indoors. What follows?",
    choices: [
      "It rained.",
      "It did not rain.",
      "It may or may not have rained.",
      "The ceremony was cancelled.",
    ],
    answer: 2,
    explanation:
      "Concluding 'it rained' affirms the consequent, a fallacy. The ceremony could have moved indoors for another reason, such as heat.",
  },
  {
    id: "ana-009",
    subject: S,
    skill: "logic",
    difficulty: "easy",
    lang: "en",
    prompt: "If CAT is coded as DBU, how is DOG coded?",
    choices: ["EPH", "CNF", "EOH", "DPH"],
    answer: 0,
    explanation: "Each letter moves one place forward: C→D, A→B, T→U. So D→E, O→P, G→H: EPH.",
  },
  {
    id: "ana-010",
    subject: S,
    skill: "logic",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Ana is taller than Ben. Carlo is shorter than Ben. Dina is taller than Ana. Who is the shortest?",
    choices: ["Ana", "Ben", "Carlo", "Dina"],
    answer: 2,
    explanation: "Order from tallest: Dina > Ana > Ben > Carlo. Carlo is the shortest.",
  },
  {
    id: "ana-011",
    subject: S,
    skill: "logic",
    difficulty: "hard",
    lang: "en",
    prompt:
      "Four folders A, B, C and D are stacked. A is on top. B is directly above D. C is not at the bottom. Which folder is at the bottom?",
    choices: ["A", "B", "C", "D"],
    answer: 3,
    explanation:
      "A is first. B and D must be adjacent with B above. Positions 2–3 would leave C at the bottom, which is not allowed. So the order is A, C, B, D — D is at the bottom.",
  },
  {
    id: "ana-012",
    subject: S,
    skill: "assumptions-conclusions",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Statement: \"The city should build protected bike lanes to reduce traffic congestion.\" Which assumption does the speaker make?",
    choices: [
      "Everyone in the city owns a bicycle.",
      "Some people would cycle instead of drive if safe lanes existed.",
      "Cars will be banned from the city.",
      "Bike lanes cost nothing to build.",
    ],
    answer: 1,
    explanation:
      "The argument only works if lanes change some people's behaviour. It does not need everyone to own a bike or the lanes to be free.",
  },
  {
    id: "ana-013",
    subject: S,
    skill: "assumptions-conclusions",
    difficulty: "easy",
    lang: "en",
    prompt:
      "Every employee who completed the training received a certificate. Liza, an employee, did not receive a certificate. Which conclusion is valid?",
    choices: [
      "Liza did not complete the training.",
      "Liza failed the training.",
      "Liza completed the training but lost the certificate.",
      "The certificates were delayed.",
    ],
    answer: 0,
    explanation:
      "Completing the training guarantees a certificate, so no certificate means she did not complete it (modus tollens). Why she did not complete it — failing, not enrolling — cannot be determined.",
  },
  {
    id: "ana-014",
    subject: S,
    skill: "assumptions-conclusions",
    difficulty: "medium",
    lang: "en",
    prompt:
      "\"Since the new queuing system was installed, average waiting time at the cashier fell from 40 to 15 minutes.\" Which statement, if true, most weakens the claim that the system caused the drop?",
    choices: [
      "Staff were trained on the system before launch.",
      "The number of clients fell by half in the same period because a new branch opened nearby.",
      "Clients said they liked the new screens.",
      "The system was expensive.",
    ],
    answer: 1,
    explanation:
      "A drop in clients offers another explanation for shorter waits. The other options do not give an alternative cause.",
  },
  {
    id: "ana-015",
    subject: S,
    skill: "data-interpretation",
    difficulty: "medium",
    lang: "en",
    code: SPENDING_TABLE,
    codeLang: "Table",
    prompt: "What percent of the year's spending occurred in Q2?",
    choices: ["25%", "28%", "30%", "35%"],
    answer: 2,
    explanation: "Total = 12,000 + 15,000 + 9,000 + 14,000 = 50,000. 15,000 ÷ 50,000 = 0.30 = 30%.",
  },
  {
    id: "ana-016",
    subject: S,
    skill: "data-interpretation",
    difficulty: "easy",
    lang: "en",
    code: SPENDING_TABLE,
    codeLang: "Table",
    prompt: "In which quarter did spending fall the most compared with the previous quarter?",
    choices: ["Q1", "Q2", "Q3", "Q4"],
    answer: 2,
    explanation: "Q2→Q3 fell by 6,000. Q1→Q2 and Q3→Q4 were increases. Q1 has no previous quarter in the table.",
  },
  {
    id: "ana-017",
    subject: S,
    skill: "data-interpretation",
    difficulty: "medium",
    lang: "en",
    code: SPENDING_TABLE,
    codeLang: "Table",
    prompt: "What was the average quarterly spending?",
    choices: ["₱12,000", "₱12,500", "₱13,000", "₱14,000"],
    answer: 1,
    explanation: "50,000 ÷ 4 = 12,500.",
  },
];
