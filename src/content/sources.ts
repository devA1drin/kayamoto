import type { Source } from "./types";

/** Date the facts on this site were last checked against the sources below. */
export const LAST_VERIFIED = "2026-11-07";

export const sources: Source[] = [
  {
    id: "csc-ann-2026-03",
    title: "Examination Announcement No. 03, s. 2026 — Conduct of the 09 August 2026 CSE-PPT",
    publisher: "Civil Service Commission",
    url: "https://www.csc.gov.ph/phocadownload/userupload/erpo/announcements/2026/ExamAnn_2026_03_Conduct%20of%2009%20Aug%202026%20CSE-PPT_orig%20signed.pdf",
    kind: "official",
    documentDate: "2026",
    lastChecked: "2026-11-07",
    note: "Scope of both levels, the 80.00 general rating requirement, and the 2026 schedule.",
  },
  {
    id: "csc-adv-2026-10",
    title:
      "Examination Advisory No. 10, s. 2026 — School assignment and important reminders for examinees of the 09 August 2026 CSE-PPT",
    publisher: "Civil Service Commission",
    url: "https://csc.gov.ph/downloads/examination/category/552-2026?download=3801%3Aexamination-advisory-no-10-s-2026-school-assignment-and-important-reminders-for-examinees-of-the-09-august-2026-career-service-examination-pen-and-paper-test-cse-ppt",
    kind: "official",
    documentDate: "2026",
    lastChecked: "2026-11-07",
    note: "Item counts (test proper and EDQ) and time limits for each level.",
  },
  {
    id: "csc-news-2024",
    title: "CSC issues school assignments, reminders for 3 March examinees",
    publisher: "Civil Service Commission",
    url: "https://www.csc.gov.ph/csc-issues-school-assignments-reminders-for-3-march-examinees",
    kind: "official",
    documentDate: "2024",
    lastChecked: "2026-11-07",
    note: "Confirms the same 170-item / 3 h 10 min and 165-item / 2 h 40 min format in 2024.",
  },
  {
    id: "csc-edpse",
    title: "CSC grants eligibility to ICT specialists",
    publisher: "Civil Service Commission",
    url: "https://www.csc.gov.ph/csc-grants-eligibility-to-ict-specialists",
    kind: "official",
    documentDate: "Undated news item",
    lastChecked: "2026-11-07",
    note: "Electronic Data Processing Specialist Eligibility (EDPSE) for passers of the DICT proficiency examination; applies to IT-related positions.",
  },
  {
    id: "dict-faq-2023-copy",
    title: "2023 ICT Proficiency Certification Examination FAQs (file dated 14 Feb 2023)",
    publisher: "DICT document, third-party copy (CollegeSidekick)",
    url: "https://www.collegesidekick.com/study-docs/15184378",
    kind: "secondary-copy",
    documentDate: "2023-02-14",
    lastChecked: "2026-11-07",
    note: "We could not find this file on dict.gov.ph. It is treated as historical guidance only: two stages (written diagnostic, hands-on), topic coverage, languages. Confirm current rules with DICT.",
  },
  {
    id: "dict-fb-2025",
    title: "DICT official Facebook post on the ICT Proficiency examinations (2025)",
    publisher: "Department of Information and Communications Technology",
    url: "https://www.facebook.com/DICTgovph/posts/1044159214415373/",
    kind: "official",
    documentDate: "2025",
    lastChecked: "2026-11-07",
    note: "Announces registration for the diagnostic and hands-on examinations. Schedules are set per office; check DICT and its regional offices for the current round.",
  },
  {
    id: "user-outline",
    title: "Coverage outline supplied by the site owner (screenshots)",
    publisher: "Site owner",
    url: "",
    kind: "user-provided",
    documentDate: "Unknown",
    lastChecked: "2026-11-07",
    note: "Lists extra DICT topics such as ICT trends and detailed hands-on areas. Not verified against a DICT document; used only to shape supplementary practice.",
  },
];

export const sourceById = (id: string) => sources.find((s) => s.id === id);

/** Facts shown on track pages. Each fact must cite at least one source id. */
export const cseFormat = {
  levels: [
    {
      track: "cse-pro" as const,
      level: "Professional",
      testProper: 150,
      edq: 20,
      total: 170,
      timeLimit: "3 hours 10 minutes",
      timeLimitMinutes: 190,
      eligibility: "Second-level eligibility; also valid for first-level positions.",
    },
    {
      track: "cse-sub" as const,
      level: "Subprofessional",
      testProper: 145,
      edq: 20,
      total: 165,
      timeLimit: "2 hours 40 minutes",
      timeLimitMinutes: 160,
      eligibility: "First-level (clerical) positions only.",
    },
  ],
  passing: "A general rating of at least 80.00.",
  edqNote:
    "EDQ is the Examinee Descriptive Questionnaire — personal-data items, not scored questions.",
  conversionNote:
    "CSC does not publish how raw scores convert to the general rating, nor an item count per subject. A rating of 80.00 is not the same as answering 80% of items correctly.",
  sourceIds: ["csc-adv-2026-10", "csc-ann-2026-03", "csc-news-2024"],
};

export const dictFacts = {
  stages: [
    {
      name: "Diagnostic examination",
      kind: "Written",
      detail:
        "Written test covering programming and computing concepts (see coverage list below).",
    },
    {
      name: "Hands-on certification examination",
      kind: "Practical",
      detail:
        "The 2023 FAQ describes a six-hour simple application development task in the examinee's preferred language from an allowed list (C, C# or C++; Java; Visual Basic 6.0 / Visual Basic .NET).",
    },
  ],
  caveat:
    "DICT guidance we could read is a third-party copy of a 2023 FAQ. We have not verified an official item count, time limit or scoring scheme for the current diagnostic examination. Confirm registration, schedule and rules with DICT or your regional DICT office before you plan around any number.",
  eligibility:
    "Passers may apply to CSC for Electronic Data Processing Specialist Eligibility (EDPSE), which applies to IT-related positions.",
  sourceIds: ["dict-faq-2023-copy", "dict-fb-2025", "csc-edpse"],
};
