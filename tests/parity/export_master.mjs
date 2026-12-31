// Exports the Next.js (master) content and deterministic selections for parity checks.
// Usage: node export_master.mjs <master-checkout-dir> <out-dir>
import { writeFileSync } from "node:fs";
import path from "node:path";
const out = path.resolve(process.argv[2]);
const { questionBank } = await import("@/content/questions/index");
const gen = await import("@/lib/generators");
const { whyWrong } = await import("@/content/why-wrong");
const { filipino } = await import("@/lib/translations");
const { lessons } = await import("@/content/lessons");
const src = await import("@/content/sources");
const ho = await import("@/content/handson");
const { handsOnSolutions } = await import("@/content/handson-solutions.generated");
const { glossary } = await import("@/content/glossary");
const tax = await import("@/content/taxonomy");
const quiz = await import("@/lib/quiz");
const generated = {};
for (const t of gen.templateIds) for (let s = 0; s < 400; s++) generated[`g:${t}:${s}`] = gen.generateById(`g:${t}:${s}`).question;
const sets = {};
for (const seed of [1, 42, 1234, 99999, 2147483647]) sets[seed] = gen.generateSet(seed, 150).map((q) => q.id);
const mocks = {};
for (const t of ["cse-pro", "cse-sub"]) for (const s of [1, 7, 42, 1234, 555555, 99999, 2147483647]) mocks[`${t}:${s}`] = quiz.selectMockQuestions(t, s);
const practice = {};
const cases = [["cse-pro", [], 10], ["cse-pro", ["numerical"], 20], ["cse-pro", ["numerical"], 150], ["cse-sub", ["numerical", "clerical"], 30], ["dict", [], 25], ["cse-pro", ["verbal-en", "analytical"], 15]];
for (const [t, subs, count] of cases) for (const seed of [1, 42, 1234, 987654]) for (const g of [true, false])
  practice[`${t}|${subs.join(",")}|${count}|${seed}|${g}`] = quiz.selectQuestions({ track: t, subjects: subs, count, seed, includeGenerated: g });
const order = {};
for (const q of questionBank) order[q.id] = { order: quiz.displayOrder(q), keep: quiz.keepsChoiceOrder(q) };
for (const t of gen.templateIds) for (let s = 0; s < 20; s++) { const q = gen.generateById(`g:${t}:${s}`).question; order[q.id] = { order: quiz.displayOrder(q), keep: quiz.keepsChoiceOrder(q) }; }
writeFileSync(path.join(out, "master.json"), JSON.stringify({
  questionBank, generated, sets, mocks, practice, order, whyWrong, filipino, lessons,
  sources: src.sources, cseFormat: src.cseFormat, dictFacts: src.dictFacts, lastVerified: src.LAST_VERIFIED,
  handsOnAreas: ho.handsOnAreas, handsOnTasks: ho.handsOnTasks, handsOnSolutions, glossary,
  subjects: tax.subjects, tracks: tax.tracks, templateIds: gen.templateIds,
}));
console.log("exported master content to", out);
