import type { Subject, SubjectId, Track, TrackId } from "./types";

const CSE_SRC = ["csc-ann-2026-03", "csc-adv-2026-10"];
const DICT_SRC = ["dict-faq-2023-copy"];

export const subjects: Subject[] = [
  {
    id: "verbal-en",
    title: "Verbal Ability — English",
    short: "Verbal (English)",
    tracks: ["cse-pro", "cse-sub"],
    givenIn: "English",
    scope:
      "Word meaning, sentence completion, error recognition, sentence structure, paragraph organization, reading comprehension.",
    skills: [
      { id: "word-meaning", label: "Word meaning" },
      { id: "sentence-completion", label: "Sentence completion" },
      { id: "error-recognition", label: "Error recognition" },
      { id: "sentence-structure", label: "Sentence structure" },
      { id: "paragraph-organization", label: "Paragraph organization" },
      { id: "reading-comprehension", label: "Reading comprehension" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "verbal-fil",
    title: "Verbal Ability — Filipino",
    short: "Verbal (Filipino)",
    tracks: ["cse-pro", "cse-sub"],
    givenIn: "Filipino",
    scope:
      "Kahulugan ng salita, pagbuo ng pangungusap, pagtukoy ng mali, kayarian ng pangungusap, pagsasaayos ng talata, pag-unawa sa binasa.",
    skills: [
      { id: "word-meaning", label: "Kahulugan ng salita at idyoma" },
      { id: "sentence-completion", label: "Pagbuo ng pangungusap" },
      { id: "error-recognition", label: "Pagtukoy ng mali" },
      { id: "sentence-structure", label: "Kayarian ng pangungusap" },
      { id: "paragraph-organization", label: "Pagsasaayos ng talata" },
      { id: "reading-comprehension", label: "Pag-unawa sa binasa" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "numerical",
    title: "Numerical Ability",
    short: "Numerical",
    tracks: ["cse-pro", "cse-sub"],
    givenIn: "English",
    scope: "Basic operations, number sequence, word problems.",
    skills: [
      { id: "basic-operations", label: "Basic operations" },
      { id: "number-sequence", label: "Number sequence" },
      { id: "word-problems", label: "Word problems" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "analytical",
    title: "Analytical Ability",
    short: "Analytical",
    tracks: ["cse-pro"],
    givenIn: "English",
    scope:
      "Word analogy, symbolic logic / abstract reasoning, identifying assumptions and drawing conclusions, data interpretation.",
    skills: [
      { id: "word-analogy", label: "Word analogy" },
      { id: "logic", label: "Logic and abstract reasoning" },
      { id: "assumptions-conclusions", label: "Assumptions and conclusions" },
      { id: "data-interpretation", label: "Data interpretation" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "clerical",
    title: "Clerical Ability",
    short: "Clerical",
    tracks: ["cse-sub"],
    givenIn: "English",
    scope: "Filing, spelling.",
    skills: [
      { id: "filing", label: "Filing" },
      { id: "spelling", label: "Spelling" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "general-info",
    title: "General Information",
    short: "General Info",
    tracks: ["cse-pro", "cse-sub"],
    givenIn: "English",
    scope:
      "Philippine Constitution; Code of Conduct and Ethical Standards for Public Officials and Employees (RA 6713); peace and human rights issues and concepts; environment management and protection.",
    skills: [
      { id: "constitution", label: "Philippine Constitution" },
      { id: "ra-6713", label: "RA 6713" },
      { id: "human-rights", label: "Peace and human rights" },
      { id: "environment", label: "Environment" },
    ],
    coverageBasis: "official",
    sourceIds: CSE_SRC,
  },
  {
    id: "program-simulation",
    title: "Program Simulation",
    short: "Program simulation",
    tracks: ["dict"],
    givenIn: "Code / pseudocode",
    scope: "Tracing code by hand and predicting output.",
    skills: [
      { id: "tracing", label: "Tracing" },
      { id: "loops", label: "Loops" },
      { id: "control-flow", label: "Control flow" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "number-systems",
    title: "Number Systems",
    short: "Number systems",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Binary, octal, decimal and hexadecimal representation and conversion.",
    skills: [
      { id: "conversion", label: "Conversion" },
      { id: "binary-arithmetic", label: "Binary arithmetic" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "data-structures",
    title: "Data Structures",
    short: "Data structures",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Arrays, stacks, queues, linked lists, trees, searching.",
    skills: [
      { id: "linear", label: "Linear structures" },
      { id: "trees", label: "Trees" },
      { id: "complexity", label: "Complexity" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "sdlc",
    title: "Software Development Life Cycle",
    short: "SDLC",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Phases, process models, testing and maintenance.",
    skills: [
      { id: "phases", label: "Phases and models" },
      { id: "testing", label: "Testing" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "oop",
    title: "Object-Oriented Programming",
    short: "OOP",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Encapsulation, inheritance, polymorphism, abstraction.",
    skills: [
      { id: "principles", label: "Principles" },
      { id: "code-reading", label: "Reading OOP code" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "networking",
    title: "Networking Concepts",
    short: "Networking",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Models, protocols, addressing, topologies.",
    skills: [
      { id: "models-protocols", label: "Models and protocols" },
      { id: "addressing", label: "Addressing" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "file-access",
    title: "File Access Methods",
    short: "File access",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Sequential, direct and indexed access; file operations.",
    skills: [
      { id: "methods", label: "Access methods" },
      { id: "operations", label: "File operations" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "databases",
    title: "Database Concepts",
    short: "Databases",
    tracks: ["dict"],
    givenIn: "—",
    scope: "Relational model, keys, normalization, SQL, transactions.",
    skills: [
      { id: "relational", label: "Relational model" },
      { id: "sql", label: "SQL" },
    ],
    coverageBasis: "secondary",
    sourceIds: DICT_SRC,
  },
  {
    id: "ict-trends",
    title: "ICT Trends and Policy",
    short: "ICT trends",
    tracks: ["dict"],
    givenIn: "—",
    scope:
      "Cloud, security and Philippine ICT laws. Supplementary — not in the 2023 coverage list we could read.",
    skills: [
      { id: "trends", label: "Trends" },
      { id: "law", label: "Philippine ICT law" },
    ],
    coverageBasis: "supplementary",
    sourceIds: ["user-outline"],
  },
];

export const tracks: Track[] = [
  {
    id: "cse-pro",
    slug: "cse-professional",
    name: "CSE Professional",
    short: "Professional",
    body: "Civil Service Commission",
    summary:
      "Pen-and-paper Career Service Examination for second-level eligibility. Adds Analytical Ability to the shared subjects.",
    subjects: ["verbal-en", "verbal-fil", "numerical", "analytical", "general-info"],
  },
  {
    id: "cse-sub",
    slug: "cse-subprofessional",
    name: "CSE Subprofessional",
    short: "Subprofessional",
    body: "Civil Service Commission",
    summary:
      "Pen-and-paper Career Service Examination for first-level eligibility. Adds Clerical Ability to the shared subjects.",
    subjects: ["verbal-en", "verbal-fil", "numerical", "clerical", "general-info"],
  },
  {
    id: "dict",
    slug: "dict",
    name: "DICT ICT Proficiency",
    short: "DICT",
    body: "Department of Information and Communications Technology",
    summary:
      "Two stages: a written diagnostic examination on computing concepts, then a hands-on application development examination.",
    subjects: [
      "program-simulation",
      "number-systems",
      "data-structures",
      "sdlc",
      "oop",
      "networking",
      "file-access",
      "databases",
      "ict-trends",
    ],
  },
];

export const trackIds: TrackId[] = tracks.map((t) => t.id);

export function getTrack(id: TrackId): Track {
  const t = tracks.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown track ${id}`);
  return t;
}

export const trackBySlug = (slug: string) => tracks.find((t) => t.slug === slug);

export function isTrackId(v: unknown): v is TrackId {
  return typeof v === "string" && (trackIds as string[]).includes(v);
}

export function getSubject(id: SubjectId): Subject {
  const s = subjects.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown subject ${id}`);
  return s;
}

export const findSubject = (id: string) => subjects.find((s) => s.id === id);

export function skillLabel(subject: SubjectId, skill: string): string {
  return getSubject(subject).skills.find((s) => s.id === skill)?.label ?? skill;
}
