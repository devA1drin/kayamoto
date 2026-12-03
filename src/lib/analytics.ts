/** Practice analytics derived from submitted sessions. Practice-based only: never an exam prediction. */
import type { SubjectId, TrackId } from "@/content/types";
import { resolveQuestion } from "./bank";
import { officialPaceSec, scoreSession, type Session } from "./quiz";

export interface TrendPoint { at: number; correct: number; total: number; pct: number }
export interface SubjectTrend { subject: SubjectId; points: TrendPoint[]; overallPct: number; recentPct: number; total: number }

const submitted = (sessions: Session[]) => sessions.filter((s) => s.submittedAt !== null && !s.id.startsWith("daily:")).sort((a, b) => a.submittedAt! - b.submittedAt!);

export function subjectTrends(sessions: Session[], maxPoints = 10): SubjectTrend[] {
  const by = new Map<SubjectId, TrendPoint[]>();
  for (const s of submitted(sessions)) {
    const per = new Map<SubjectId, { correct: number; total: number }>();
    s.questionIds.forEach((id, i) => {
      const q = resolveQuestion(id); if (!q) return;
      const g = per.get(q.subject) ?? { correct: 0, total: 0 };
      g.total++; if (s.answers[i] === q.answer) g.correct++;
      per.set(q.subject, g);
    });
    for (const [subject, g] of per) {
      const list = by.get(subject) ?? [];
      list.push({ at: s.submittedAt!, correct: g.correct, total: g.total, pct: Math.round((100 * g.correct) / g.total) });
      by.set(subject, list);
    }
  }
  return [...by.entries()].map(([subject, all]) => {
    const points = all.slice(-maxPoints);
    const sum = (l: TrendPoint[]) => l.reduce((a, p) => ({ c: a.c + p.correct, t: a.t + p.total }), { c: 0, t: 0 });
    const o = sum(all), r = sum(all.slice(-3));
    return { subject, points, overallPct: Math.round((100 * o.c) / o.t), recentPct: Math.round((100 * r.c) / r.t), total: o.t };
  }).sort((a, b) => a.recentPct - b.recentPct || b.total - a.total);
}

export interface PacePoint { id: string; label: string; at: number; secPerItem: number; officialSec: number | null; timed: boolean }

/** Seconds per item = elapsed time ÷ items in the set (sets left open for hours are skipped as unreliable). */
export function paceHistory(sessions: Session[], maxPoints = 12): PacePoint[] {
  return submitted(sessions).flatMap((s) => {
    const elapsed = (s.submittedAt! - s.startedAt) / 1000;
    if (elapsed <= 0 || elapsed > 6 * 3600) return [];
    const track: TrackId | null = s.track === "mixed" ? null : s.track;
    return [{ id: s.id, label: s.label, at: s.submittedAt!, secPerItem: Math.round(elapsed / s.questionIds.length), officialSec: track ? officialPaceSec(track) : null, timed: s.timeLimitSec !== null }];
  }).slice(-maxPoints);
}

export type ReadinessBand = "not-enough" | "below" | "borderline" | "above";
export interface Readiness { track: "cse-pro" | "cse-sub"; band: ReadinessBand; pct: number | null; basis: number; mocks: number }

/**
 * Practice readiness for a CSE level: accuracy across the most recent 300 answered-or-blank items
 * (full mocks count fully). Compared with 80% of items only as a rough practice yardstick —
 * CSC does not publish how raw scores convert to the 80.00 general rating.
 */
export function cseReadiness(sessions: Session[], track: "cse-pro" | "cse-sub"): Readiness {
  const list = submitted(sessions).filter((s) => s.track === track).reverse();
  let correct = 0, total = 0, mocks = 0;
  for (const s of list) {
    if (total >= 300) break;
    const sc = scoreSession(s);
    correct += sc.correct; total += sc.total;
    if (s.kind === "mock") mocks++;
  }
  if (total < 50) return { track, band: "not-enough", pct: total ? Math.round((100 * correct) / total) : null, basis: total, mocks };
  const pct = Math.round((100 * correct) / total);
  return { track, band: pct >= 85 ? "above" : pct >= 75 ? "borderline" : "below", pct, basis: total, mocks };
}
