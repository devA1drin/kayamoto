/**
 * Content checks shared by the test suite and `npm run check:content`.
 * Returns a list of human-readable problems; an empty list means the bank is valid.
 */
import { handsOnTasks } from "@/content/handson";
import { lessons } from "@/content/lessons";
import { questionBank } from "@/content/questions";
import { sources } from "@/content/sources";
import { subjects, tracks } from "@/content/taxonomy";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function validateContent(): string[] {
  const problems: string[] = [];
  const subjectIds = new Set(subjects.map((s) => s.id));
  const sourceIds = new Set(sources.map((s) => s.id));
  const seenIds = new Set<string>();
  const seenItems = new Set<string>();

  for (const q of questionBank) {
    const where = `question ${q.id}`;
    if (!/^[a-z]{3}-\d{3}$/.test(q.id)) problems.push(`${where}: id must look like "abc-001"`);
    if (seenIds.has(q.id)) problems.push(`${where}: duplicate id`);
    seenIds.add(q.id);

    if (!subjectIds.has(q.subject)) problems.push(`${where}: unknown subject ${q.subject}`);
    const subject = subjects.find((s) => s.id === q.subject);
    if (subject && !subject.skills.some((sk) => sk.id === q.skill)) {
      problems.push(`${where}: skill "${q.skill}" is not listed for ${q.subject}`);
    }
    if (q.subject === "verbal-fil" && q.lang !== "fil") problems.push(`${where}: Filipino subject must have lang "fil"`);
    if (q.subject !== "verbal-fil" && q.lang !== "en") problems.push(`${where}: only Verbal (Filipino) uses lang "fil"`);

    if (q.choices.length < 3 || q.choices.length > 5) problems.push(`${where}: needs 3–5 choices`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) {
      problems.push(`${where}: answer index ${q.answer} is out of range`);
    }
    const normalized = q.choices.map(norm);
    if (new Set(normalized).size !== normalized.length) problems.push(`${where}: duplicate choices`);
    if (q.choices.some((c) => !c.trim())) problems.push(`${where}: empty choice`);
    if (q.prompt.trim().length < 8) problems.push(`${where}: prompt too short`);
    if (q.explanation.trim().length < 20) problems.push(`${where}: explanation too short`);
    if (q.code !== undefined && !q.code.trim()) problems.push(`${where}: empty code block`);

    const fingerprint = norm([q.passage ?? "", q.code ?? "", q.prompt, ...q.choices].join("|"));
    if (seenItems.has(fingerprint)) problems.push(`${where}: duplicates another item's content`);
    seenItems.add(fingerprint);
  }

  for (const s of subjects) {
    for (const src of s.sourceIds) if (!sourceIds.has(src)) problems.push(`subject ${s.id}: unknown source ${src}`);
    if (!questionBank.some((q) => q.subject === s.id)) problems.push(`subject ${s.id}: has no questions`);
    if (!lessons.some((l) => l.subject === s.id)) problems.push(`subject ${s.id}: has no lesson`);
    for (const t of s.tracks) {
      if (!tracks.find((x) => x.id === t)?.subjects.includes(s.id)) {
        problems.push(`subject ${s.id}: claims track ${t} but the track does not list it`);
      }
    }
  }
  for (const t of tracks) {
    for (const sid of t.subjects) {
      if (!subjects.find((s) => s.id === sid)?.tracks.includes(t.id)) {
        problems.push(`track ${t.id}: lists ${sid} but the subject does not apply to it`);
      }
    }
  }

  const taskIds = new Set<string>();
  for (const t of handsOnTasks) {
    if (taskIds.has(t.id)) problems.push(`hands-on ${t.id}: duplicate id`);
    taskIds.add(t.id);
    if (!t.requirements.length || !t.selfChecks.length || !t.rubric.length) {
      problems.push(`hands-on ${t.id}: needs requirements, rubric and self-checks`);
    }
    if (!t.sampleInput.trim() || !t.sampleOutput.trim()) problems.push(`hands-on ${t.id}: needs sample input and output`);
    if (t.rubric.reduce((n, r) => n + r.points, 0) !== 100) problems.push(`hands-on ${t.id}: rubric must total 100`);
  }

  for (const s of sources) {
    if (s.kind !== "user-provided" && !/^https:\/\//.test(s.url)) problems.push(`source ${s.id}: needs an https URL`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.lastChecked)) problems.push(`source ${s.id}: lastChecked must be YYYY-MM-DD`);
  }

  return problems;
}
