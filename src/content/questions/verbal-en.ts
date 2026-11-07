import type { Question } from "../types";

const S = "verbal-en" as const;

const PASSAGE_WATER = `Many local governments now require new buildings to collect rainwater. Supporters argue that stored rainwater reduces the demand on piped supply during the dry months and lessens street flooding during heavy downpours, because roofs no longer send all their runoff straight to the drains. Critics do not dispute these benefits; their concern is cost. A collection tank adds to construction expenses, and small builders say the requirement falls hardest on them. Some cities have answered with a tax credit that covers part of the tank's price, an approach that keeps the rule while softening its burden.`;

export const verbalEnglish: Question[] = [
  {
    id: "ven-001",
    subject: S,
    skill: "word-meaning",
    difficulty: "easy",
    lang: "en",
    prompt:
      "The committee's report was so VERBOSE that most members only read the summary. VERBOSE most nearly means:",
    choices: ["confidential", "inaccurate", "wordy", "late"],
    answer: 2,
    explanation:
      "Verbose means using more words than needed. The clue is that members skipped to the summary — the report was too long, not secret or wrong.",
  },
  {
    id: "ven-002",
    subject: S,
    skill: "word-meaning",
    difficulty: "medium",
    lang: "en",
    prompt: "Choose the word closest in meaning to EPHEMERAL.",
    choices: ["short-lived", "ancient", "transparent", "essential"],
    answer: 0,
    explanation:
      "Ephemeral describes something that lasts a very short time, such as a trend or a mayfly's life. 'Ancient' is close to its opposite.",
  },
  {
    id: "ven-003",
    subject: S,
    skill: "word-meaning",
    difficulty: "medium",
    lang: "en",
    prompt: "Choose the word most nearly OPPOSITE in meaning to CANDID.",
    choices: ["timid", "cheerful", "honest", "guarded"],
    answer: 3,
    explanation:
      "Candid means frank and open. Its opposite is guarded — careful not to reveal much. 'Honest' is a synonym; 'timid' and 'cheerful' describe unrelated traits.",
  },
  {
    id: "ven-004",
    subject: S,
    skill: "sentence-completion",
    difficulty: "easy",
    lang: "en",
    prompt:
      "The new procedure was meant to ______ the delays at the records section, but it only made them worse.",
    choices: ["aggravate", "alleviate", "document", "celebrate"],
    answer: 1,
    explanation:
      "The word 'but … only made them worse' signals contrast: the intention was the opposite of worsening. Alleviate (to lessen) fits; aggravate means to worsen.",
  },
  {
    id: "ven-005",
    subject: S,
    skill: "sentence-completion",
    difficulty: "medium",
    lang: "en",
    prompt: "Neither the supervisor nor the clerks ______ aware of the revised schedule.",
    choices: ["was", "is", "were", "has been"],
    answer: 2,
    explanation:
      "With 'neither … nor', the verb agrees with the nearer subject. 'Clerks' is plural, so the verb is 'were'.",
  },
  {
    id: "ven-006",
    subject: S,
    skill: "sentence-completion",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Because the evidence was ______, the panel asked for additional documents before deciding.",
    choices: ["conclusive", "inconclusive", "abundant", "convincing"],
    answer: 1,
    explanation:
      "The panel needed more documents, so the evidence did not settle the question — it was inconclusive. 'Conclusive' or 'abundant' evidence would not require more.",
  },
  {
    id: "ven-007",
    subject: S,
    skill: "error-recognition",
    difficulty: "easy",
    lang: "en",
    prompt:
      "Identify the part with an error: \"Each of the applicants (A) / have submitted (B) / the required documents (C).\" If there is none, choose D.",
    choices: ["(A) Each of the applicants", "(B) have submitted", "(C) the required documents", "(D) No error"],
    answer: 1,
    explanation:
      "The subject is 'Each', which is singular; 'of the applicants' is only a modifier. The verb should be 'has submitted'.",
  },
  {
    id: "ven-008",
    subject: S,
    skill: "error-recognition",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Identify the part with an error: \"The data clerk, (A) / along with her two assistants, (B) / were commended for accuracy (C).\" If there is none, choose D.",
    choices: ["(A) The data clerk,", "(B) along with her two assistants,", "(C) were commended for accuracy", "(D) No error"],
    answer: 2,
    explanation:
      "Phrases such as 'along with', 'as well as' and 'together with' do not make the subject plural. The subject is 'the data clerk', so the verb should be 'was commended'.",
  },
  {
    id: "ven-009",
    subject: S,
    skill: "error-recognition",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Identify the part with an error: \"If I was (A) / the head of the office, (B) / I would approve the request (C).\" If there is none, choose D.",
    choices: ["(A) If I was", "(B) the head of the office,", "(C) I would approve the request", "(D) No error"],
    answer: 0,
    explanation:
      "This is a hypothetical (contrary-to-fact) condition, which takes the subjunctive 'were': 'If I were the head of the office…'.",
  },
  {
    id: "ven-010",
    subject: S,
    skill: "error-recognition",
    difficulty: "easy",
    lang: "en",
    prompt:
      "Identify the part with an error: \"Between you and I, (A) / the memo (B) / is difficult to follow (C).\" If there is none, choose D.",
    choices: ["(A) Between you and I,", "(B) the memo", "(C) is difficult to follow", "(D) No error"],
    answer: 0,
    explanation:
      "'Between' is a preposition, so it takes object pronouns: 'between you and me'.",
  },
  {
    id: "ven-011",
    subject: S,
    skill: "sentence-structure",
    difficulty: "medium",
    lang: "en",
    prompt: "Which sentence is correctly constructed?",
    choices: [
      "Walking to the office, the rain soaked my documents.",
      "While I was walking to the office, the rain soaked my documents.",
      "Walking to the office, my documents were soaked by the rain.",
      "The rain, walking to the office, soaked my documents.",
    ],
    answer: 1,
    explanation:
      "The other options contain dangling or misplaced modifiers: they make 'the rain' or 'my documents' the one walking. Only 'While I was walking to the office…' names the person who is walking.",
  },
  {
    id: "ven-012",
    subject: S,
    skill: "sentence-structure",
    difficulty: "easy",
    lang: "en",
    prompt: "Which sentence shows correct parallel structure?",
    choices: [
      "The job requires typing, filing, and to answer calls.",
      "The job requires to type, filing, and answering calls.",
      "The job requires typing, to file, and answering calls.",
      "The job requires typing, filing, and answering calls.",
    ],
    answer: 3,
    explanation:
      "Items in a series should share the same grammatical form. The correct version uses three -ing forms: typing, filing, answering.",
  },
  {
    id: "ven-013",
    subject: S,
    skill: "sentence-structure",
    difficulty: "medium",
    lang: "en",
    prompt: "Which of the following is punctuated correctly?",
    choices: [
      "The office opens at eight, applicants should come early.",
      "The office opens at eight; applicants should come early.",
      "The office opens at eight applicants should come early.",
      "The office opens, at eight applicants, should come early.",
    ],
    answer: 1,
    explanation:
      "Two independent clauses cannot be joined by a comma alone (comma splice) or by nothing (run-on). A semicolon, a period, or a comma plus a conjunction ('so') is correct.",
  },
  {
    id: "ven-014",
    subject: S,
    skill: "paragraph-organization",
    difficulty: "medium",
    lang: "en",
    prompt:
      "Arrange the sentences into a logical paragraph.\nP: Finally, submit the form and keep the claim stub.\nQ: First, secure the application form from the front desk.\nR: Then, fill it out completely and attach two ID photos.\nS: Applying for the certificate takes three steps.",
    choices: ["S-Q-R-P", "Q-R-P-S", "S-R-Q-P", "Q-S-R-P"],
    answer: 0,
    explanation:
      "S introduces the topic, then the transition words give the order: First (Q), Then (R), Finally (P).",
  },
  {
    id: "ven-015",
    subject: S,
    skill: "paragraph-organization",
    difficulty: "hard",
    lang: "en",
    prompt:
      "Arrange the sentences into a logical paragraph.\nP: As a result, residents downstream received warnings hours earlier than before.\nQ: The town installed river-level sensors along the upper basin last year.\nR: These sensors send readings to the disaster office every ten minutes.\nS: Early warning, in short, depends as much on data as on sirens.",
    choices: ["Q-P-R-S", "R-Q-P-S", "Q-R-P-S", "S-Q-R-P"],
    answer: 2,
    explanation:
      "Q introduces the sensors; R ('These sensors') must follow Q; P gives the result ('As a result'); S ('in short') concludes.",
  },
  {
    id: "ven-016",
    subject: S,
    skill: "reading-comprehension",
    difficulty: "medium",
    lang: "en",
    passage: PASSAGE_WATER,
    prompt: "Which statement best expresses the main idea of the passage?",
    choices: [
      "Rainwater collection is useless during the rainy season.",
      "Rainwater rules bring accepted benefits, and the debate is about who bears the cost.",
      "Small builders oppose all building regulations.",
      "Tax credits are the main cause of street flooding.",
    ],
    answer: 1,
    explanation:
      "The passage states the benefits, notes that critics 'do not dispute these benefits', and centres the disagreement on cost and its burden.",
  },
  {
    id: "ven-017",
    subject: S,
    skill: "reading-comprehension",
    difficulty: "medium",
    lang: "en",
    passage: PASSAGE_WATER,
    prompt: "According to the passage, how does rainwater collection reduce street flooding?",
    choices: [
      "It widens the city's drainage pipes.",
      "It replaces piped water during the dry months.",
      "Roofs no longer send all their runoff directly to the drains.",
      "It lowers construction costs for small builders.",
    ],
    answer: 2,
    explanation:
      "The second sentence explains the mechanism: roofs 'no longer send all their runoff straight to the drains'. Replacing piped water in the dry months is a different benefit.",
  },
  {
    id: "ven-018",
    subject: S,
    skill: "reading-comprehension",
    difficulty: "hard",
    lang: "en",
    passage: PASSAGE_WATER,
    prompt: "As used in the last sentence, 'softening its burden' most nearly means:",
    choices: ["removing the rule", "making the cost easier to bear", "delaying the deadline", "hiding the expense"],
    answer: 1,
    explanation:
      "The tax credit 'covers part of the tank's price' while the rule stays. So the burden is lessened, not removed.",
  },
];
