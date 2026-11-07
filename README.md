# Civil & Code

A study site for three Philippine examinations:

- **CSE Professional** — Career Service Examination, pen-and-paper, second level
- **CSE Subprofessional** — Career Service Examination, pen-and-paper, first level
- **DICT ICT Proficiency** — the written diagnostic exam and the hands-on exam

It has subject notes, a practice bank with explanations, timed or untimed practice sets, review of mistakes and bookmarks, and briefs for the DICT hands-on exam. There are no accounts, no server, and no paid services. Progress is saved in the browser's `localStorage`.

> Civil & Code is an independent study aid. It is not affiliated with or endorsed by the Civil Service Commission (CSC) or the Department of Information and Communications Technology (DICT). Every practice item is original. None are actual or leaked exam questions.

## Exam facts used (checked 2026-11-07)

| | Professional | Subprofessional |
|---|---|---|
| Scored items (test proper) | 150 | 145 |
| Examinee Descriptive Questionnaire (EDQ, not scored) | 20 | 20 |
| Total booklet items | 170 | 165 |
| Time limit | 3 h 10 min | 2 h 40 min |
| Passing | general rating of at least 80.00 | same |

Sources are CSC Examination Advisory No. 10, s. 2026, Examination Announcement No. 03, s. 2026, and a 2024 CSC news release. CSC does not publish a raw-score-to-rating conversion or an item count per subject, so the site gives neither.

**DICT:** the exam has two stages, a written diagnostic and a hands-on application-development exam. Coverage, the six-hour hands-on length, and the allowed languages come from a **third-party copy** of a 2023 DICT FAQ. We could not find that file on dict.gov.ph. The site labels these facts as historical guidance and tells users to confirm with DICT. It does not give an item count, a time limit, or score weights for the diagnostic because none were verified. "ICT trends" is marked supplementary because it is not in the 2023 list.

All URLs and dates are in `src/content/sources.ts` and appear on the `/sources` page.

## Content

| Track | Hand-written items |
|---|---|
| CSE Professional | 101 (shared 84 + Analytical 17) |
| CSE Subprofessional | 101 (shared 84 + Clerical 17) |
| DICT diagnostic | 67 |
| **Unique items in the bank** | **185** |

By subject: Verbal (English) 18, Verbal (Filipino) 17, Numerical 19, Analytical 17, Clerical 17, General Information 30, Program simulation 9, Number systems 9, Data structures 8, SDLC 7, OOP 7, Networking 7, File access 6, Databases 9, ICT trends (supplementary) 5.

There are also:

- **15 subject lessons**, each with rules, tables, worked examples and common traps.
- **8 generated numerical templates**: percent, discount, arithmetic and geometric sequences, work rate, ratio, simple interest, and missing average. They are off by default. Users can add them to Numerical sets for longer practice. Every template is checked against an independent formula over 400 seeds.
- **7 hands-on briefs** for the DICT practical. Each has requirements, sample input and output, a rubric totalling 100 points, and self-checks. The site does not run or grade code. These are self-assessed.

A full-length CSE simulation needs 150 or 145 unique items in the official mix, and the bank does not have that yet. The UI says so and offers timed sets at the official pace instead: about 76 s per item for Professional and 66 s for Subprofessional.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Generate route types and run `tsc --noEmit` |
| `npm test` | Vitest: content validation, generators, quiz logic, storage |
| `npm run test:content` | Only the content and generator checks |
| `npm run check` | Lint, typecheck and test |

## Deploy to Vercel

The project needs no environment variables, database or secrets.

1. Push this folder to a Git repository.
2. On Vercel, choose **Add New → Project** and import the repository. The framework preset is detected as Next.js. Keep the default build command (`next build`) and output.
3. Deploy.

You can also deploy with the CLI: `npx vercel` for a preview and `npx vercel --prod` for production.

## Project structure

```
src/
  app/                    Routes (App Router)
    page.tsx              Study desk (dashboard)
    tracks/[slug]/        Track overview: format, coverage, practice entry points
    learn/[subject]/      Subject notes
    practice/             Practice-set builder
    session/[id]/         Runner and results for one set (client-side, from localStorage)
    bank/                 Searchable question bank
    review/               Mistakes and bookmarks
    history/              Past sets
    hands-on/             DICT hands-on catalogue and briefs
    sources/              Sources, formats and corrections
    about/                About, privacy and data controls
  components/             UI components (CSS Modules + globals.css tokens)
  content/                All study content as typed data
    types.ts              Content model
    taxonomy.ts           Tracks, subjects, skills, coverage basis
    sources.ts            Source documents and verified exam facts
    questions/*.ts        Practice items by subject
    lessons-*.ts          Subject notes
    handson.ts            Hands-on briefs
  lib/
    quiz.ts               Selection, scoring, timer, mistakes (pure functions)
    generators.ts         Seeded numerical templates
    storage.ts            Versioned, defensive localStorage format
    store.ts              React binding (useSyncExternalStore)
    validate-content.ts   Content rules used by the tests
tests/                    Vitest suites
```

## Adding questions

1. Open the file for the subject in `src/content/questions/`.
2. Add a `Question` with a new id that follows the file's pattern (for example `num-020`). Never reuse or rename a published id, because saved progress points to it.
3. Set `skill` to one of the subject's skills in `taxonomy.ts`, `answer` to the zero-based index of the correct choice, and write an explanation that shows the reasoning.
4. Run `npm run test:content`. It fails if an id is duplicated, an answer index is out of range, choices repeat, an explanation is missing, a skill is unknown, or an item duplicates another.

Choices are shuffled per set unless they carry labels such as `(A)` or include "None of these", "No error" or "Walang mali". Those keep their order.

When exam rules change, update `src/content/sources.ts`: the facts, the URLs, and `LAST_VERIFIED`.

## Data and privacy

- Everything is stored under one key (`civil-and-code:v1`) in `localStorage`, on that device only. Nothing is synced or uploaded.
- Stored data is validated on load. Malformed entries, or entries that refer to items that no longer exist, are dropped.
- The About page shows what is stored. It can download the data as JSON or clear it after a confirmation.
- The 150 most recent submitted sets are kept.

## Known limitations

- The bank does not have enough items for a full-length CSE simulation. Per-subject balance is round-robin, not the official distribution, which CSC does not publish.
- DICT facts rely on a third-party copy of a 2023 FAQ. The current item count, time limit and scoring were not verified.
- Hands-on exercises are self-assessed. No code is compiled or run.
- Timed sets use wall-clock time, so the clock keeps running if you close the tab.
- Progress does not move between browsers or devices except by the JSON download, and there is no import yet.
- Filing items follow one stated convention. Agencies may use their own records-management rules.
- Under Cache Components, an unknown track, lesson or exercise URL shows the not-found page with `noindex`, but the HTTP status is 200 because the response is streamed.

## Content provenance

All practice items, lessons and hands-on briefs were written for this project. Legal facts cite the 1987 Constitution, RA 6713 and the other statutes named in each explanation. Check those against the primary texts when the law changes. No third-party reviewer content was copied.
