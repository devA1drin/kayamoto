# Kaya Mo ’To

A study site for three Philippine examinations:

- **CSE Professional** — Career Service Examination, pen-and-paper, second level
- **CSE Subprofessional** — Career Service Examination, pen-and-paper, first level
- **DICT ICT Proficiency** — the written diagnostic exam and the hands-on exam

It has subject notes, a practice bank with explanations, timed or untimed practice sets, a full-length timed CSE mock, review of mistakes and bookmarks, and briefs for the DICT hands-on exam. Guest mode saves progress in browser `localStorage`. Optional Supabase Auth accounts sync private progress when a dedicated project is connected; no paid service is required. The hands-on workbench runs Java, C#, Python and JavaScript through the free shared Judge0 CE endpoint, with explicit consent.

> Kaya Mo ’To is an independent study aid. It is not affiliated with or endorsed by the Civil Service Commission (CSC) or the Department of Information and Communications Technology (DICT). Every practice item is original. None are actual or leaked exam questions.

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
| CSE Professional | 183 (shared 148 + Analytical 35) |
| CSE Subprofessional | 181 (shared 148 + Clerical 33) |
| DICT diagnostic | 67 |
| **Unique items in the bank** | **283** |

Shared CSE subjects count once, even though both levels use them: Verbal (English) 34, Verbal (Filipino) 33, Numerical 37, General Information 44. Level-specific: Analytical 35 (Professional), Clerical 33 (Subprofessional). DICT: Program simulation 9, Number systems 9, Data structures 8, SDLC 7, OOP 7, Networking 7, File access 6, Databases 9, ICT trends (supplementary) 5.

There are also:

- **15 subject lessons**, each with rules, tables, worked examples and common traps.
- **8 generated numerical templates**: percent, discount, arithmetic and geometric sequences, work rate, ratio, simple interest, and missing average. They are off by default, never used in the mock, and not counted above. Every template is checked against an independent formula over 400 seeds.
- **16 DICT hands-on exercises** (`/hands-on`), mapped to the seven coverage areas in the outline the site owner supplied: data manipulation, OOP, file handling, database manipulation, data structures and algorithms, control structures, and number systems. Each area has a warm-up and an exam-level exercise, and there are two six-hour capstones that cover all seven areas. Each spec sheet gives the scenario, requirements, input/output spec, a sample run, edge cases, a rubric tied to sub-skills (totalling 100), self-checks, an outline, hints, and reference solutions in Java and C# behind a reveal control. Database exercises use embedded SQLite. The outline is user-provided and unverified; the 2023 FAQ copy names only data manipulation, file handling and database manipulation. The lazy-loaded CodeMirror 6 workbench runs sample stdin and compares stdout; full rubric grading, generated files and database integration remain self-assessed.

## Study mode and tutor

- Short and custom CSE sets default to **Check each answer**. Checking locks the item and shows why the right answer is right; for items with a written per-option note, it also shows why the chosen option is wrong. You can turn this off in the builder (**Exam style**). Full mocks never show feedback before you submit.
- A small 3D proctor (three.js via `@react-three/fiber` and `@react-three/drei`, built from primitives, no external assets) nods on a correct answer, shakes its head and then explains on a wrong one. It loads lazily on the session page only, falls back to a still drawing without WebGL, and only swaps expressions under `prefers-reduced-motion`. You can hide it; the setting is saved. The explanation is always on the page as text too.
- **Read aloud** (off by default) uses the browser's speech synthesis and prefers Filipino or Philippine English voices when the device has them.

## Design

The site uses exam-booklet and government-form styling: paper textures made only with CSS, Archivo, Literata and JetBrains Mono through `next/font`, and a colour scheme for each track. CSE Professional is an ink-blue booklet with a seal. Subprofessional uses brick-coloured filing cards with index tabs. DICT uses terminal and blueprint styling.

The layout changes from page to page:

- **Track pages:** a two-page booklet spread for Professional, a tabbed filing drawer for Subprofessional, and a stage diagram with a snippet grid for DICT.
- **Question bank:** a ledger.
- **Lessons:** long-read articles with margin notes.
- **Results:** a score sheet.
- **Sources:** a citation register with an errata slip.
- **Hands-on:** spec sheets.

## Hands-on reference solutions

The sources are in `handson-solutions/<id>/` (`Main.java`, `Program.cs`, `sample.in`, `sample.out`, plus optional fixtures and expected files).

1. Run `./scripts-verify.sh` (it needs JDK 21, the .NET 8 SDK, and `sqlite-jdbc` with `slf4j-api` in `/tmp/hs-lib`). It compiles every solution in both languages and diffs the output against the sample.
2. Run `node scripts/gen-handson.mjs` to regenerate `src/content/handson-solutions.generated.ts`.

## Full-length CSE mock (`/mock`)

| | Professional | Subprofessional |
|---|---|---|
| Items in the mock (all different) | 150 | 145 |
| Time limit | 190 min (3 h 10 min) | 160 min (2 h 40 min) |
| Verbal (English) | 30 | 30 |
| Verbal (Filipino) | 25 | 25 |
| Numerical | 30 | 30 |
| Analytical / Clerical | 30 | 30 |
| General Information | 35 | 30 |

- **Why not 170 / 165?** Those are the totals for the whole examination. Each includes 20 items of the Examinee Descriptive Questionnaire (EDQ), a questionnaire about the examinee that is not scored. The mock simulates only the scored items. It does not reproduce the EDQ and never asks for personal details.
- The subject mix is the site's own practice distribution (`MOCK_BLUEPRINT` in `src/lib/quiz.ts`). CSC does not publish per-subject counts.
- Each mock draws fresh hand-written items, grouped part by part, keeping items that share a passage or table together. The bank has more items than each mock needs, so mocks vary, but later mocks repeat some items.
- The result is a raw percent correct, not a CSC general rating.
- Shorter or custom sets (10, 20, 30, 50 or all available items up to 150; untimed, official pace or custom time) are still available in the practice builder.

## Run locally

Requires Node.js 22.x (the version pinned for production).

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
| `npm test` | Vitest: content validation, generators, quiz logic, study mode, storage, hands-on coverage |
| `npm run test:content` | Only the content and generator checks |
| `npm run test:navigation` | Headless Chromium: all 13 links at 375px/1280px, menu toggle, same-page close and Escape/focus |
| `npm run test:auth-notice` | Headless Chromium with mocked Auth responses: confirmation notice, resend/cooldown, safe errors and callbacks; sends no emails |
| `npm run test:counters` | Browser counter QA: same-browser daily dedupe and hashed-only requests; use `MOCK_COUNTERS=1` for local no-write checks |
| `npm run check` | Lint, typecheck and test |

The optional browser regression requires Python's `playwright` package and Chrome (`python3 -m pip install playwright`, then `python3 -m playwright install chrome`). Start the production server, then run `BASE_URL=http://localhost:3000 npm run test:navigation`. `QA_OUTPUT` selects the screenshot/JSON directory. The browser uses a new guest context, never an existing signed-in profile.

The responsive masthead deliberately outranks the shared `.btn` display rule: Menu is hidden above 900px, while the full navigation stays visible. On mobile, toggle/Escape/link clicks close it, including links to the current page. Escape returns focus to the toggle.

## Deploy to Vercel

Guest mode needs no environment variables or database. Account sync requires the two public Supabase variables described below; no server secret is used.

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
    mock/                 Full-length CSE mock: format, practice mix, start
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

New items can use the compact `itemsFor(subject)` helper in `questions/make.ts`. Choices are shuffled per set unless they carry labels such as `(A)` or include "None of these", "No error", "Walang mali", "Cannot be determined" or "Hindi binanggit". Those keep their order (`src/content/choice-order.ts`).

When exam rules change, update `src/content/sources.ts`: the facts, the URLs, and `LAST_VERIFIED`.

## Data and privacy

- Guest progress retains the legacy key (`civil-and-code:v1`) for compatibility. Each signed-in account uses a separate local key. Account syncing uploads only that account’s progress; a first-login prompt offers to merge guest work. Newest code wins; attempt IDs deduplicate; revision checks reconcile concurrent saves. Unbookmarking and unticking use a three-way merge so removals are not silently resurrected.
- Stored data is validated on load. Malformed entries, or entries that refer to items that no longer exist, are dropped.
- The About page shows what is stored. It can download the data as JSON or clear it after a confirmation.
- The 150 most recent submitted sets are kept.

## Known limitations

- The mock's subject mix and part order are the site's own; CSC does not publish a per-subject distribution. Short practice sets balance subjects round-robin.
- The bank is finite (183 / 181 items per CSE level), so repeated mocks will reuse items.
- DICT facts rely on a third-party copy of a 2023 FAQ. The current item count, time limit and scoring were not verified.
- Hands-on sample stdout is checked by a free shared Judge0 CE sandbox, not by this Vercel server. Passing samples is not full grading. The reference solutions were also verified offline with `scripts-verify.sh`. The hands-on coverage outline is user-provided and unverified.
- Per-option "why this is wrong" notes exist only for the first verbal (English) and numerical items; other items fall back to the general explanation.
- The 3D tutor chunk is about 0.9 MB raw / 240 KB gzip. It loads only when a study-mode session shows the tutor.
- Timed sets use wall-clock time, so the clock keeps running if you close the tab.
- Guest progress stays in that browser; signed-in accounts can sync across devices. JSON export is available, but general JSON-file import is not.
- Filing items follow one stated convention. Agencies may use their own records-management rules.
- Under Cache Components, an unknown track, lesson or exercise URL shows the not-found page with `noindex`, but the HTTP status is 200 because the response is streamed.

## Content provenance

All practice items, lessons and hands-on briefs were written for this project. Legal facts cite the 1987 Constitution, RA 6713 and the other statutes named in each explanation. Check those against the primary texts when the law changes. No third-party reviewer content was copied.


## Hosted URL and optional accounts

Preferred URL: https://kayamoto.vercel.app. The original civil-and-code-reviewer.vercel.app alias remains attached to the same project.

### Runner choice and limits (checked November 10, 2026)

- Public Piston execution returned **401, whitelist required**. No signup or key was attempted.
- `https://ce.judge0.com/submissions?base64_encoded=false&wait=true` executed real Java and C# snippets without a key. Browser-origin requests returned `Access-Control-Allow-Origin: *`. The official Python client documents this unauthenticated tier but does **not recommend it for production reliability**. Treat it as a best-effort educational lab, not an examination service.
- Java/C# run as real sandboxed programs, not translations. Extra Python/JavaScript modes are optional practice; they do not change DICT’s exam language guidance.
- Code goes browser → authenticated same-origin proxy → Judge0, never executes on the application server. It is third-party processing: users must consent before each browsing session’s first run. Do not enter sensitive data. Shared quotas/availability may change without notice; source remains saved locally on error.
- CPU 3s, wall 8s, memory 128 MB, source/stdin 64K characters, client wait 30s. `Stop waiting` aborts the client request, not a sandbox already executing. Sample comparison normalizes CRLF and final newlines only. Fixture files are zipped with submissions. Generated files and SQLite JDBC/provider availability are not verified; use the supplied local setup for database exercises.
- CheerpJ is feasible for Java, but a second .NET WASM/compiler toolchain adds large downloads and licensing/integration complexity. A single verified hosted CE runner supports both examination languages without keys or paid infrastructure. A private, institution-owned sandbox would be preferable for reliable high-volume use.

### Supabase connection

Dedicated project `cysxptdzjskgzbrbsrtc` (`kayamoto`) was provisioned in RubikswithChess at a confirmed $0/month, region `ap-southeast-1` (Singapore). No unrelated project was modified. The account migration is applied; all five public tables have RLS. The latest security advisors report no table/RLS/function findings, with an existing Auth warning that leaked-password protection is disabled. `supabase/tests/owner_isolation.sql` passes owner insert/read/update, cross-user read/update/insert denial, session revocation and cascading account deletion using rollback-only synthetic database fixtures. It does not claim an email signup/login API test.

These **public** Vercel environment variables are configured for production and preview:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (preferred; legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` accepted)

Never add a service-role/secret key to the frontend. Auth uses cookie-backed `@supabase/ssr` PKCE and Supabase-managed email/password or magic links; legacy implicit email callbacks remain supported. Set Site URL to `https://kayamoto.vercel.app` and allow `https://kayamoto.vercel.app/account` (plus the original alias `/account` if desired). Hosted projects normally require email confirmation; the default mail sender may be limited to organization members, so public signup may require configuring SMTP. Google is deliberately omitted because it needs OAuth credentials.

`account_progress` stores a versioned snapshot with optimistic revision checks; `cse_results`, `mock_attempts`, `question_progress` and `hands_on_code` provide ledgers. All five tables use owner-only RLS with both `USING` and `WITH CHECK`. Client pass flags are self-reported practice status, not trusted certification. Account deletion uses a no-argument invoker wrapper into an unexposed, session-validated definer function; it revokes auth sessions first and deletes the user with cascading data cleanup. No admin key is needed by the web app.

If environment variables are absent, `/account` explicitly shows setup pending and disables auth submissions. Public lessons and sample previews remain usable; practice and code runs stay locked. Real email signup/login and magic-link delivery still require the owner’s email/SMTP setup and redirect configuration; do not interpret database-role tests as email-delivery verification.

**Remaining hosted Auth configuration:** the installed connector has no Auth configuration write operation, and the local Supabase CLI is not signed in (`AccessTokenRequiredError`). In https://supabase.com/dashboard/project/cysxptdzjskgzbrbsrtc/auth/url-configuration set Site URL to `https://kayamoto.vercel.app`; allow `https://kayamoto.vercel.app/account`, `https://civil-and-code-reviewer.vercel.app/account`, and the two domain roots. Keep email confirmation enabled. No personal access token was extracted or asked for in chat. A test signup needs an owner-approved email address; no invented recipient is used.


### Email confirmation feedback

After a successful signup (when email confirmation is required) or magic-link send, a focused booklet-style status notice names the recipient and asks them to check their inbox, spam/junk folder and Gmail Promotions tab. The notice offers a 60-second resend cooldown and a different-email action. Signup resend uses `auth.resend({type: 'signup', email, options: {emailRedirectTo}})`; magic-link resend uses `signInWithOtp`. Failed requests show human-written error messages, never raw SMTP/API details or a false “sent” notice. A successful API response means the request was accepted; it does not prove inbox delivery. This UI change does not alter SMTP or Supabase Auth settings.

The browser handles `/account` code, token-hash and implicit-token callbacks explicitly, once per page load, then validates the new session and confirmed email with Auth before showing “Email confirmed, you're signed in.” Callback secrets are removed from the address. PKCE codes still need the verifier from the initiating browser; expired or invalid links show a safe retry message.

For UI-only QA, build with the public Supabase variables, start the production server and run `BASE_URL=http://localhost:3000 npm run test:auth-notice`. Python Playwright/Chrome prerequisites are the same as navigation QA. Every Supabase request is intercepted and mocked, so the test creates no real users, sends no emails and writes no cloud progress. `QA_OUTPUT` selects the screenshots and JSON report directory. These checks cover rendering and API contracts, not real SMTP delivery.


### Privacy-safe public counters

The Study desk and footer show real aggregate visitor/account numbers from Supabase; loading/failure hides the counters, and there is no seeded starting number. Measurement starts November 10, 2026, not the site's original launch. Unique visitors mean browser installations, not people. A random UUID stays in `localStorage` under `kaya:visitor:v1`; the browser sends only a namespaced SHA-256 hash once per Manila day. Cookies/credentials, account sessions, email, page URLs, IP addresses and user agents are not saved in this register. Infrastructure providers may still maintain their ordinary operational HTTP logs. Clearing storage or using another browser counts separately; automated browsers can also count. These are not fraud-proof or historical reach estimates.

`private.site_visitor_days` stores only `(visitor_hash, day)` with a composite primary key. RLS and an explicit deny policy plus revoked table privileges prevent direct access. `record_site_visit` is server-idempotent per hash/day, validates 64-character hashes and uses the database's Manila day, not a caller-supplied date. Public invoker RPCs delegate to narrowly granted SECURITY DEFINER functions in the unexposed private schema, all with empty search paths. `get_site_counters` returns only all-time unique browsers, today's unique browsers, current `auth.users` count (including unconfirmed signups), and measurement dates. Deleted accounts are excluded; no emails or user IDs are returned. Raw page-open totals are deliberately omitted: browser-days must not be mislabelled as page views. The client uses anonymous RPC requests without attaching an account JWT.

`supabase/tests/site_counters.sql` verifies deduplication and denied table/Auth access with rollback-only fixtures; it leaves no fake visitor records behind. Vercel Web Analytics was not enabled: the connector exposes no Analytics enable switch, and current documentation says Pro events are usage-billed. No potentially paid add-on or analytics collection was activated.

Counter browser QA uses the same Python Playwright/Chrome setup. Local checks: `MOCK_COUNTERS=1 BASE_URL=http://localhost:3000 npm run test:counters`. Live mode without that flag deliberately counts one real QA browser, verifies reload does not add another unique visitor, and repeats the same hash once to prove server-side idempotency. Screenshots/report go to `QA_OUTPUT`.


## Official-source bulletin board

`/news` and latest-three strips on the desk and track pages use server-side RSS/HTML fetching. The Cache Components data cache revalidates after 10,800 seconds (about three hours on the next visit). A free daily Vercel cron at 9 AM Asia/Manila invalidates and warms the same cache. `/api/cron/news` requires the production-only sensitive `CRON_SECRET` bearer value and fails closed if missing; `/api/news` is a public read-only diagnostic of cached public news.

CSC official news/examination listings and CSC, DICT and ILCDB RSS are attempted. Labelled Google News RSS queries restricted to `csc.gov.ph`/`dict.gov.ph` and genuine subdomains provide a fallback. Indexed entries must identify an allowed official source host. Google links are explicitly labelled redirects to the original, not direct agency URLs; index dates may differ from agency publication dates. The source disclosure records outages and retrieved counts. Headlines are not rewritten. Only an official feed/listing's own short excerpt is shown, never a generated summary or Google description. Missing/older dates stay honestly labelled. Default filtering is exam-related; all-agency mode includes other retrieved agency items.

No Supabase persistence or service-role key is used for news: ISR is the approved no-secret fallback. Public fetches have eight-second timeouts, streamed two-megabyte limits, strict source/link validation, and no private Google decoding APIs. Outages do not fabricate replacement notices. The refresh secret is not committed or exposed to browsers. Parser tests use real saved RSS/error fixtures plus a clearly synthetic Joomla contract fixture. `npm run test:news-mock` verifies the news UI/API and both mock regressions at mobile/desktop widths.

### Mock regressions

The mock page previously nested Cite's `<p>` inside a paragraph, causing HTML parser repair and React hydration #418. The citation now follows the paragraph as a sibling. The six-column answer sheet uses `minmax(0,1fr)` plus zero button padding/min-width so three-digit labels cannot force the grid wider than its sidebar.


## Account-required study tools (November 2026)
- Next 16 proxy and independent server layouts validate Supabase users (not merely decoded sessions). Practice/session/mock/drill/review/history require sign-in. Daily answers and Judge0 proxy runs also validate server-side. Public lessons, sample bank without answers, news, sources, checklist and leaderboard viewing remain open.
- Supabase SSR cookies/PKCE support safe same-origin `next` return paths. Existing browser guest progress is retained and offered for explicit merge after sign-in. New registrations require a unique, case-insensitive, profanity-filtered username; existing accounts choose one in Account. Profile rows are owner-only; public identity is exposed only for opted-in leaderboard entries through a bounded aggregate RPC.
- Weak-topic drills rank completed-history subtopics by accuracy (unanswered counts as missed). Daily question selection is stable by sorted question ID and Asia/Manila date; streak dates persist independently of the 150-attempt pruning limit and sync in the private account snapshot. Sharing uses native share or clipboard; `/daily/opengraph-image` generates a real OG card.
- EN/FIL chrome and instructions use deliberately written translations. Original question stems/choices and official news headlines are never translated. Four reviewed English explanations are translated, existing Filipino explanations remain Filipino, and other explanations explicitly fall back to English. Lesson/source/reference prose remains in its original language.
- Public-only PWA cache: app shell, all subject lessons and preview question-bank scripts. Never caches account/protected pages or API responses. Offline new-exam/private navigation goes to `/offline`; existing account edits queue locally and the existing sync handler retries on reconnect. News, sign-in, daily answering and external code execution need a connection.
- Organization board is explicitly opt-in and self-reported practice, not official exam grades or verified school membership. Week boundary is Monday 00:00 Asia/Manila. Raw membership/profile/score tables have owner-only RLS; public RPC returns only opted-in usernames, display names and weekly totals. Opt-out deletes membership and cascades score entries; private attempts remain.
- `/exam-day` has checkable local persistence and print output. Current CSC prohibited-device rules cite Advisory 19 (2026); ID/pen/time guidance cites the 2026 regional notice. Historical 2024 dress guidance is explicitly unverified for the next sitting. DICT exam-day ID, reporting time and equipment rules are unverified and presented only as questions to confirm with the administering office. The full CSC PDF download was blocked; the accepted-ID examples are from its official indexed text, with the direct PDF link and caveat.

### Verification and deploy packaging
`tests/features.test.ts` covers auth boundaries, deterministic dates, durable streak merge, weakness ranking, moderation and cache boundaries. `supabase/tests/community_profiles.sql` tests real hosted RLS/trigger/RPC contracts inside a rolled-back transaction (no accounts/emails retained). `tests/browser_features.py` tests real signed-out gates, username availability, language persistence, sharing/OG, public RPC, checklist and network-disabled offline reload. It never signs into a real account or sends confirmation emails/code runs; authenticated browser workflows require a real test account supplied securely.

The production source upload uses this exact commit’s `git archive` ZIP plus identical package/lock files and `tools/vercel-unpack.mjs` and the cron configuration as a five-file bootstrap. Vercel runs `npm ci --include=dev && node tools/vercel-unpack.mjs`, then the ordinary `npm run build`. The archive is SHA1-verified by the upload API; unpacking rejects traversal and oversized archives. All tracked source is restored before the Next build; environment files are never archived/uploaded. This avoids hundreds of separate connector uploads without using alternate credentials or deployment APIs.

Email links use the fixed `/account` callback, compatible with an exact redirect allowlist. The initiating browser remembers a sanitized return path (no tokens) for at most 24 hours, clears it after returning, and waits for username setup/guest merge before redirecting. Open PKCE confirmation links in the initiating browser. Real SMTP delivery and a real signed-in browser session have not been tested.

Filipino localization now has 783 reviewed dictionary entries, including every static/conditional `T` UI string across server and client pages, native confirmation prompts, auth notices and exam instructions. An AST-based regression test prevents missing static UI translations. Official news headlines, exam names/identifiers, question/choice content, code and compiler output remain original. Reviewed explanation translations are used where available; otherwise the explanation explicitly falls back to English. Original lesson/reference prose remains in its source language.
