/**
 * Practice-session logic. Pure functions only — no React, no storage — so it can be
 * unit tested directly. Answers are stored as indices into the question's ORIGINAL
 * choices; `order` only controls display order.
 */
import { keepsOrder } from "@/content/choice-order";
import { cseFormat } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import type { Question, SubjectId, TrackId } from "@/content/types";
import { questionsForTrack, resolveQuestion } from "./bank";
import { generateSet, isGeneratedId } from "./generators";
import { createRng, shuffle } from "./rng";

export type SessionTrack = TrackId | "mixed";

export interface Session {
  id: string;
  label: string;
  track: SessionTrack;
  subjects: SubjectId[];
  questionIds: string[];
  /** Display permutation of choices per question (indices into original choices). */
  order: number[][];
  answers: (number | null)[];
  flagged: boolean[];
  current: number;
  startedAt: number;
  /** Seconds allowed, or null for untimed. */
  timeLimitSec: number | null;
  submittedAt: number | null;
  seed: number;
  /** "mock" for a full-length CSE mock; absent for ordinary practice sets (older saves have no kind). */
  kind?: "mock";
  /** Study-group room code when this attempt belongs to a shared room mock. */
  room?: string;
  /**
   * "study": instant feedback. Pressing Check locks an item and reveals its explanation.
   * Absent means exam mode (feedback only after submitting). Mocks are always exam mode.
   */
  mode?: "study";
  /** Study mode only: items whose answer has been checked (and is therefore locked). */
  checked?: boolean[];
}

export interface SelectOptions {
  track: TrackId;
  subjects: SubjectId[];
  count: number;
  seed: number;
  /** Add generated numerical drills to the pool (only applies if "numerical" is selected). */
  includeGenerated?: boolean;
}

export const MAX_SESSION = 150;

/** Number of hand-authored items available for a track + subject selection. */
export function availableCount(track: TrackId, subjects: SubjectId[]): number {
  return questionsForTrack(track, subjects).length;
}

/**
 * Pick `count` unique questions, balanced across the selected subjects.
 * Subjects are drawn round-robin so a 10-item set over 5 subjects gets 2 of each
 * (when available). Deterministic for a given seed.
 */
export function selectQuestions(opts: SelectOptions): string[] {
  const rng = createRng(opts.seed);
  const subjects = opts.subjects.length ? opts.subjects : getTrack(opts.track).subjects;
  const pools = new Map<SubjectId, string[]>();
  for (const s of subjects) {
    if (!getSubject(s).tracks.includes(opts.track)) continue;
    const ids = questionsForTrack(opts.track, [s]).map((q) => q.id);
    if (s === "numerical" && opts.includeGenerated) {
      ids.push(...generateSet(opts.seed, MAX_SESSION).map((q) => q.id));
    }
    if (ids.length) pools.set(s, shuffle(rng, ids));
  }
  const order = shuffle(rng, [...pools.keys()]);
  const picked: string[] = [];
  const target = Math.min(opts.count, MAX_SESSION);
  while (picked.length < target) {
    let progressed = false;
    for (const s of order) {
      const pool = pools.get(s)!;
      if (pool.length && picked.length < target) {
        picked.push(pool.pop()!);
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return shuffle(rng, picked);
}

// ── Full-length CSE mock ─────────────────────────────────────────────────

export type CseTrack = "cse-pro" | "cse-sub";

export interface MockPart {
  subject: SubjectId;
  count: number;
}

/**
 * Subject mix for the full-length mock. CSC does not publish per-subject item
 * counts, so this is the site's own practice distribution, not the official one.
 * Each blueprint totals the official number of scored items (test proper);
 * the 20 EDQ items are a personal-data questionnaire and are not simulated.
 */
export const MOCK_BLUEPRINT: Record<CseTrack, MockPart[]> = {
  "cse-pro": [
    { subject: "verbal-en", count: 30 },
    { subject: "verbal-fil", count: 25 },
    { subject: "numerical", count: 30 },
    { subject: "analytical", count: 30 },
    { subject: "general-info", count: 35 },
  ],
  "cse-sub": [
    { subject: "verbal-en", count: 30 },
    { subject: "verbal-fil", count: 25 },
    { subject: "numerical", count: 30 },
    { subject: "clerical", count: 30 },
    { subject: "general-info", count: 30 },
  ],
};

export const isCseTrack = (t: string): t is CseTrack => t === "cse-pro" || t === "cse-sub";

export function mockFormat(track: CseTrack) {
  const level = cseFormat.levels.find((l) => l.track === track)!;
  return {
    items: level.testProper,
    timeLimitSec: level.timeLimitMinutes * 60,
    timeLimit: level.timeLimit,
    edq: level.edq,
    bookletTotal: level.total,
  };
}

/** Subjects whose hand-written pool is smaller than the blueprint asks for. Empty = mock available. */
export function mockShortfalls(track: CseTrack): { subject: SubjectId; need: number; have: number }[] {
  return MOCK_BLUEPRINT[track]
    .map((p) => ({ subject: p.subject, need: p.count, have: questionsForTrack(track, [p.subject]).length }))
    .filter((x) => x.have < x.need);
}

/**
 * Pick a full-length mock: exactly the blueprint count per subject, hand-written
 * items only (no generated drills), no repeats. Items are grouped by part in
 * blueprint order, and items that share a passage or table stay together.
 */
export function selectMockQuestions(track: CseTrack, seed: number): string[] {
  if (mockShortfalls(track).length) throw new Error(`Not enough items for a ${track} mock`);
  const rng = createRng(seed);
  const out: string[] = [];
  for (const part of MOCK_BLUEPRINT[track]) {
    const picked = shuffle(rng, questionsForTrack(track, [part.subject])).slice(0, part.count);
    const groupKey = (q: Question) => q.passage ?? q.code ?? q.id;
    const firstSeen = new Map<string, number>();
    picked.forEach((q, i) => {
      if (!firstSeen.has(groupKey(q))) firstSeen.set(groupKey(q), i);
    });
    const ordered = picked
      .map((q, i) => ({ q, i, g: firstSeen.get(groupKey(q))! }))
      .sort((a, b) => a.g - b.g || a.i - b.i);
    out.push(...ordered.map((x) => x.q.id));
  }
  return out;
}


/** Choices labelled (A)…(D), or "None of these"-style options, must keep their printed order. */
export function keepsChoiceOrder(q: Question): boolean {
  return keepsOrder(q.choices);
}

export function choiceOrder(q: Question, rng: () => number): number[] {
  const idx = q.choices.map((_, i) => i);
  return keepsChoiceOrder(q) || isGeneratedId(q.id) ? idx : shuffle(rng, idx);
}

/**
 * Stable display order for browsing outside a session (bank, review lists).
 * Items were often written with the answer in the same position; this keeps
 * that pattern from showing while leaving stored answer indices untouched.
 */
export function displayOrder(q: Question): number[] {
  let h = 0;
  for (const ch of q.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return choiceOrder(q, createRng(h ^ 0x9e3779b9));
}

export interface CreateOptions {
  id: string;
  label: string;
  track: SessionTrack;
  subjects: SubjectId[];
  questionIds: string[];
  seed: number;
  now: number;
  timeLimitSec: number | null;
  kind?: "mock";
  /** Request instant-feedback study mode. Ignored for full-length mocks. */
  study?: boolean;
}

export function createSession(o: CreateOptions): Session {
  const rng = createRng(o.seed ^ 0x51ed27);
  const ids = [...new Set(o.questionIds)].filter((id) => resolveQuestion(id));
  return {
    id: o.id,
    label: o.label,
    track: o.track,
    subjects: o.subjects,
    questionIds: ids,
    order: ids.map((id) => choiceOrder(resolveQuestion(id)!, rng)),
    answers: ids.map(() => null),
    flagged: ids.map(() => false),
    current: 0,
    startedAt: o.now,
    timeLimitSec: o.timeLimitSec,
    submittedAt: null,
    seed: o.seed,
    ...(o.kind ? { kind: o.kind } : {}),
    ...(o.study && o.kind !== "mock" ? { mode: "study" as const, checked: ids.map(() => false) } : {}),
  };
}

const isOpen = (s: Session) => s.submittedAt === null;

/** True when the session gives instant feedback (never for mocks). */
export function isStudyMode(s: Session): boolean {
  return s.mode === "study" && s.kind !== "mock";
}

/** True when item `index` has been checked in study mode and can no longer change. */
export function isLocked(s: Session, index: number): boolean {
  return isStudyMode(s) && s.checked?.[index] === true;
}

/**
 * Whether the verdict and explanation for item `index` may be shown now:
 * after submitting (any mode), or after Check in study mode. Mocks stay silent until submit.
 */
export function feedbackVisible(s: Session, index: number): boolean {
  if (s.submittedAt !== null) return true;
  return isLocked(s, index);
}

/** Study mode: lock the current answer of item `index` and reveal feedback. Needs an answer. */
export function checkAnswer(s: Session, index: number): Session {
  if (!isOpen(s) || !isStudyMode(s) || index < 0 || index >= s.questionIds.length) return s;
  if (s.answers[index] === null || isLocked(s, index)) return s;
  const checked = (s.checked ?? s.questionIds.map(() => false)).slice();
  checked[index] = true;
  return { ...s, checked };
}

/** Number of checked items (study mode), for the progress line. */
export function checkedCount(s: Session): number {
  return isStudyMode(s) ? (s.checked ?? []).filter(Boolean).length : 0;
}

export function selectAnswer(s: Session, index: number, choice: number): Session {
  if (!isOpen(s) || index < 0 || index >= s.questionIds.length || isLocked(s, index)) return s;
  const q = resolveQuestion(s.questionIds[index]);
  if (!q || choice < 0 || choice >= q.choices.length) return s;
  const answers = s.answers.slice();
  answers[index] = choice;
  return { ...s, answers };
}

export function clearAnswer(s: Session, index: number): Session {
  if (!isOpen(s) || s.answers[index] === null || isLocked(s, index)) return s;
  const answers = s.answers.slice();
  answers[index] = null;
  return { ...s, answers };
}

export function clearAllAnswers(s: Session): Session {
  if (!isOpen(s)) return s;
  // Checked (locked) answers in study mode stay: their feedback has already been seen.
  return {
    ...s,
    answers: s.answers.map((a, i) => (isLocked(s, i) ? a : null)),
    flagged: s.flagged.map(() => false),
  };
}

export function toggleFlag(s: Session, index: number): Session {
  if (!isOpen(s) || index < 0 || index >= s.flagged.length) return s;
  const flagged = s.flagged.slice();
  flagged[index] = !flagged[index];
  return { ...s, flagged };
}

export function goTo(s: Session, index: number): Session {
  const clamped = Math.max(0, Math.min(s.questionIds.length - 1, index));
  return clamped === s.current ? s : { ...s, current: clamped };
}

export function submitSession(s: Session, now: number): Session {
  return isOpen(s) ? { ...s, submittedAt: now } : s;
}

/** Seconds remaining, or null when untimed. Never negative. */
export function timeRemaining(s: Session, now: number): number | null {
  if (s.timeLimitSec === null) return null;
  const end = s.startedAt + s.timeLimitSec * 1000;
  const ref = s.submittedAt ?? now;
  return Math.max(0, Math.round((end - ref) / 1000));
}

export function isExpired(s: Session, now: number): boolean {
  return isOpen(s) && s.timeLimitSec !== null && timeRemaining(s, now) === 0;
}

export interface SubjectScore {
  subject: SubjectId;
  correct: number;
  total: number;
}

export interface Score {
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  flagged: number;
  /** Percent of all items answered correctly, 0–100 (rounded). */
  percent: number;
  bySubject: SubjectScore[];
  bySkill: { subject: SubjectId; skill: string; correct: number; total: number }[];
}

export function scoreSession(s: Session): Score {
  const bySubject = new Map<SubjectId, SubjectScore>();
  const bySkill = new Map<string, { subject: SubjectId; skill: string; correct: number; total: number }>();
  let correct = 0;
  let answered = 0;
  s.questionIds.forEach((id, i) => {
    const q = resolveQuestion(id);
    if (!q) return;
    const a = s.answers[i];
    const ok = a !== null && a === q.answer;
    if (a !== null) answered++;
    if (ok) correct++;
    const sub = bySubject.get(q.subject) ?? { subject: q.subject, correct: 0, total: 0 };
    sub.total++;
    if (ok) sub.correct++;
    bySubject.set(q.subject, sub);
    const key = `${q.subject}/${q.skill}`;
    const sk = bySkill.get(key) ?? { subject: q.subject, skill: q.skill, correct: 0, total: 0 };
    sk.total++;
    if (ok) sk.correct++;
    bySkill.set(key, sk);
  });
  const total = s.questionIds.length;
  return {
    total,
    answered,
    correct,
    incorrect: answered - correct,
    unanswered: total - answered,
    flagged: s.flagged.filter(Boolean).length,
    percent: total ? Math.round((correct / total) * 100) : 0,
    bySubject: [...bySubject.values()],
    bySkill: [...bySkill.values()],
  };
}

export type Outcome = "correct" | "incorrect" | "unanswered";

export function outcomeAt(s: Session, index: number): Outcome {
  const q = resolveQuestion(s.questionIds[index]);
  const a = s.answers[index];
  if (a === null || !q) return "unanswered";
  return a === q.answer ? "correct" : "incorrect";
}

/**
 * Questions whose most recent submitted attempt was answered incorrectly.
 * Skipped items are not counted as mistakes. Returns ids, most recent first.
 */
export function mistakeIds(sessions: Session[]): string[] {
  const last = new Map<string, { at: number; outcome: Outcome }>();
  for (const s of sessions) {
    if (s.submittedAt === null) continue;
    s.questionIds.forEach((id, i) => {
      const outcome = outcomeAt(s, i);
      if (outcome === "unanswered") return;
      const prev = last.get(id);
      if (!prev || prev.at <= s.submittedAt!) last.set(id, { at: s.submittedAt!, outcome });
    });
  }
  return [...last.entries()]
    .filter(([, v]) => v.outcome === "incorrect")
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => id);
}

export interface TrackRecord {
  sessions: number;
  answered: number;
  correct: number;
  lastAt: number | null;
}

export function trackRecord(sessions: Session[], track: SessionTrack): TrackRecord {
  const done = sessions.filter((s) => s.submittedAt !== null && s.track === track);
  let answered = 0;
  let correct = 0;
  let lastAt: number | null = null;
  for (const s of done) {
    const sc = scoreSession(s);
    answered += sc.answered;
    correct += sc.correct;
    lastAt = Math.max(lastAt ?? 0, s.submittedAt!);
  }
  return { sessions: done.length, answered, correct, lastAt };
}

/** Accuracy per subject across all submitted sessions. */
export function subjectRecord(sessions: Session[]): Map<SubjectId, { correct: number; answered: number }> {
  const out = new Map<SubjectId, { correct: number; answered: number }>();
  for (const s of sessions) {
    if (s.submittedAt === null) continue;
    s.questionIds.forEach((id, i) => {
      const q = resolveQuestion(id);
      if (!q || s.answers[i] === null) return;
      const r = out.get(q.subject) ?? { correct: 0, answered: 0 };
      r.answered++;
      if (s.answers[i] === q.answer) r.correct++;
      out.set(q.subject, r);
    });
  }
  return out;
}

/**
 * Seconds per item at the official CSE pace: the published time limit divided by
 * the number of test-proper items. The time limit also covers the 20 EDQ items,
 * so this is a slight overestimate of the real pace — treat it as an upper bound.
 */
export function officialPaceSec(track: TrackId): number | null {
  const level = cseFormat.levels.find((l) => l.track === track);
  return level ? Math.round((level.timeLimitMinutes * 60) / level.testProper) : null;
}
