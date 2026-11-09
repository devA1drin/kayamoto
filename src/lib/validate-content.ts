/**
 * Content checks shared by the test suite and `npm run check:content`.
 * Returns a list of human-readable problems; an empty list means the bank is valid.
 */
import { handsOnAreas, handsOnTasks } from "@/content/handson";
import { handsOnSolutions } from "@/content/handson-solutions.generated";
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
  const areaSkills = new Map(handsOnAreas.map((a) => [a.id as string, new Set(a.subSkills)]));
  for (const t of handsOnTasks) {
    const where = `hands-on ${t.id}`;
    if (taskIds.has(t.id)) problems.push(`${where}: duplicate id`);
    taskIds.add(t.id);
    const required = { requirements: t.requirements, inputSpec: t.inputSpec, outputSpec: t.outputSpec, edgeCases: t.edgeCases, rubric: t.rubric, selfChecks: t.selfChecks, outline: t.outline, hints: t.hints };
    for (const [k, v] of Object.entries(required)) if (!v.length) problems.push(`${where}: needs ${k}`);
    if (!t.title.trim() || !t.scenario.trim() || t.minutes <= 0) problems.push(`${where}: needs title, scenario and a time box`);
    if (t.difficulty === "capstone" ? t.area !== null || t.minutes !== 360 : t.area === null) {
      problems.push(`${where}: capstones span all areas in 6 h; other exercises need one primary area`);
    }
    if (t.area && !t.covers[t.area]?.length) problems.push(`${where}: must list sub-skills for its primary area`);
    for (const [area, skills] of Object.entries(t.covers)) {
      const known = areaSkills.get(area);
      if (!known) problems.push(`${where}: unknown area ${area}`);
      else for (const sk of skills ?? []) if (!known.has(sk)) problems.push(`${where}: "${sk}" is not a sub-skill of ${area}`);
    }
    for (const row of t.rubric) {
      if (!row.skills.length) problems.push(`${where}: rubric row "${row.criterion}" must name the sub-skills it assesses`);
      for (const ref of row.skills) {
        const [area, sk] = ref.split(":");
        if (!t.covers[area as keyof typeof t.covers]?.includes(sk)) problems.push(`${where}: rubric skill ${ref} is not in covers`);
      }
    }
    if (t.rubric.reduce((n, r) => n + r.points, 0) !== 100) problems.push(`${where}: rubric must total 100`);
    const sol = handsOnSolutions[t.id];
    if (!sol) problems.push(`${where}: no reference solution`);
    else {
      if (!sol.java.includes("class Main") || !sol.csharp.includes("static void Main")) problems.push(`${where}: needs Java and C# solutions`);
      if (!sol.sampleInput.trim() || !sol.sampleOutput.trim()) problems.push(`${where}: needs sample input and output`);
    }
    if (t.area === "database" || t.difficulty === "capstone") {
      if (!t.database) problems.push(`${where}: database exercises must name the embedded engine`);
    }
  }
  for (const id of Object.keys(handsOnSolutions)) if (!taskIds.has(id)) problems.push(`hands-on solution ${id}: no matching exercise`);
  for (const a of handsOnAreas) {
    const own = handsOnTasks.filter((t) => t.area === a.id);
    if (own.length < 2) problems.push(`hands-on area ${a.id}: needs at least 2 exercises`);
    if (!own.some((t) => t.difficulty === "warm-up") || !own.some((t) => t.difficulty === "exam-level")) {
      problems.push(`hands-on area ${a.id}: needs a warm-up and an exam-level exercise`);
    }
  }
  if (handsOnTasks.filter((t) => t.difficulty === "capstone").length < 2) problems.push("hands-on: needs 2 capstones");

  for (const s of sources) {
    if (s.kind !== "user-provided" && !/^https:\/\//.test(s.url)) problems.push(`source ${s.id}: needs an https URL`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.lastChecked)) problems.push(`source ${s.id}: lastChecked must be YYYY-MM-DD`);
  }

  return problems;
}
