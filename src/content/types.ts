/**
 * Content model for Civil & Code.
 *
 * Everything the app teaches or tests lives in typed data under src/content.
 * Add questions by appending to the files in src/content/questions; the
 * validation suite (tests/content.test.ts) will fail if an item is malformed.
 */

export type TrackId = "cse-pro" | "cse-sub" | "dict";

export type SubjectId =
  // Civil Service Examination
  | "verbal-en"
  | "verbal-fil"
  | "numerical"
  | "analytical"
  | "clerical"
  | "general-info"
  // DICT ICT proficiency — diagnostic (written) coverage
  | "program-simulation"
  | "number-systems"
  | "data-structures"
  | "sdlc"
  | "oop"
  | "networking"
  | "file-access"
  | "databases"
  | "ict-trends";

export type Difficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fil";

export interface Question {
  /** Stable, unique id. Never reuse an id once published (progress refers to it). */
  id: string;
  subject: SubjectId;
  /** Sub-skill within the subject, e.g. "word-meaning". Must be listed in the subject's skills. */
  skill: string;
  difficulty: Difficulty;
  lang: Language;
  /** Optional shared reading passage shown above the prompt. */
  passage?: string;
  /** Optional code or pseudocode block shown above the prompt (monospace, preserved whitespace). */
  code?: string;
  /** Language label for the code block, e.g. "Java" or "Pseudocode". */
  codeLang?: string;
  prompt: string;
  choices: string[];
  /** Zero-based index into choices. */
  answer: number;
  explanation: string;
}

export interface Skill {
  id: string;
  label: string;
}

export interface Subject {
  id: SubjectId;
  title: string;
  short: string;
  tracks: TrackId[];
  /** Language(s) the official scope says the part is given in. */
  givenIn: string;
  /** Wording of the coverage, taken from the cited source. */
  scope: string;
  skills: Skill[];
  /**
   * "official" — named in a cited official/primary document.
   * "secondary" — named only in a secondary copy of an official document.
   * "supplementary" — not in any verified coverage list; included as extra study.
   */
  coverageBasis: "official" | "secondary" | "supplementary";
  sourceIds: string[];
}

export interface Track {
  id: TrackId;
  slug: string;
  name: string;
  short: string;
  body: string;
  summary: string;
  subjects: SubjectId[];
}

export interface LessonSection {
  heading: string;
  paragraphs?: string[];
  points?: string[];
  table?: { head: string[]; rows: string[][] };
}

export interface WorkedExample {
  problem: string;
  steps: string[];
  answer: string;
}

export interface Lesson {
  subject: SubjectId;
  summary: string;
  sections: LessonSection[];
  examples: WorkedExample[];
  pitfalls: string[];
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** "official": published by CSC or DICT on their own channel.
   *  "secondary-copy": a copy of an official document hosted by a third party.
   *  "user-provided": material supplied by the site owner (e.g. a screenshot), not verified. */
  kind: "official" | "secondary-copy" | "user-provided";
  documentDate: string;
  lastChecked: string;
  note: string;
}

export interface RubricRow {
  criterion: string;
  points: number;
  lookFor: string;
}

export interface HandsOnTask {
  id: string;
  title: string;
  focus: string[];
  suggestedMinutes: number;
  level: "warm-up" | "core" | "capstone";
  brief: string;
  requirements: string[];
  sampleInput: string;
  sampleOutput: string;
  rubric: RubricRow[];
  selfChecks: string[];
  notes: string[];
}
