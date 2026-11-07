import { questionBank } from "@/content/questions";
import { getSubject, getTrack } from "@/content/taxonomy";
import type { Question, SubjectId, TrackId } from "@/content/types";
import { generateById } from "./generators";

const byId = new Map(questionBank.map((q) => [q.id, q]));

/** Resolve a stored id to a question: hand-authored first, then generated drills. */
export function resolveQuestion(id: string): Question | undefined {
  return byId.get(id) ?? generateById(id)?.question;
}

export function questionsForSubject(subject: SubjectId): Question[] {
  return questionBank.filter((q) => q.subject === subject);
}

export function questionsForTrack(track: TrackId, subjects?: SubjectId[]): Question[] {
  const allowed = new Set(subjects?.length ? subjects : getTrack(track).subjects);
  return questionBank.filter(
    (q) => allowed.has(q.subject) && getSubject(q.subject).tracks.includes(track),
  );
}

export function tracksForQuestion(q: Question): TrackId[] {
  return getSubject(q.subject).tracks;
}

export function countBySubject(): Record<SubjectId, number> {
  const out = {} as Record<SubjectId, number>;
  for (const q of questionBank) out[q.subject] = (out[q.subject] ?? 0) + 1;
  return out;
}

export function countBySkill(subject: SubjectId): Record<string, number> {
  const out: Record<string, number> = {};
  for (const q of questionsForSubject(subject)) out[q.skill] = (out[q.skill] ?? 0) + 1;
  return out;
}

export { questionBank };
