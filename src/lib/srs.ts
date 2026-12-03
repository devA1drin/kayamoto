/**
 * Spaced repetition derived from history alone (no extra storage, syncs with sessions).
 * An item enters the schedule when it is missed (wrong or blank in a submitted set) or bookmarked.
 * A miss resets it to stage 0. A correct answer given ON OR AFTER the due day moves it up one
 * stage; early correct answers do not count (no cramming). Intervals: 1, 3, 7, 21 days, then mastered.
 */
import { resolveQuestion } from "./bank";
import { manilaDay } from "./features";
import type { Session } from "./quiz";

export const SRS_INTERVALS = [1, 3, 7, 21] as const;
export const MASTERED_STAGE = SRS_INTERVALS.length;

export interface SrsItem {
  id: string;
  /** 0..3 = waiting on the 1/3/7/21-day review; 4 = mastered. */
  stage: number;
  /** Manila calendar day (YYYY-MM-DD) the item is due, or null once mastered. */
  dueDay: string | null;
  lastAt: number | null;
  reason: "missed" | "bookmarked";
}

const DAY = 86400000;
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + days * DAY).toISOString().slice(0, 10);
}

export function srsSchedule(sessions: Session[], bookmarks: string[]): SrsItem[] {
  const events = new Map<string, { at: number; correct: boolean }[]>();
  for (const s of sessions) {
    if (s.submittedAt === null) continue;
    s.questionIds.forEach((id, i) => {
      const q = resolveQuestion(id);
      if (!q) return;
      const list = events.get(id) ?? [];
      list.push({ at: s.submittedAt!, correct: s.answers[i] === q.answer });
      events.set(id, list);
    });
  }
  const items: SrsItem[] = [];
  const ids = new Set([...events.keys(), ...bookmarks.filter((b) => resolveQuestion(b))]);
  for (const id of ids) {
    const list = (events.get(id) ?? []).sort((a, b) => a.at - b.at);
    const bookmarked = bookmarks.includes(id);
    let inScope = false, stage = 0, lastAt: number | null = null, due: string | null = null, missed = false;
    for (const e of list) {
      if (!e.correct) { inScope = true; missed = true; stage = 0; lastAt = e.at; due = addDays(manilaDay(new Date(e.at)), SRS_INTERVALS[0]); continue; }
      if (!inScope) { lastAt = e.at; continue; }
      if (stage < MASTERED_STAGE && due !== null && manilaDay(new Date(e.at)) >= due) {
        stage += 1; lastAt = e.at;
        due = stage >= MASTERED_STAGE ? null : addDays(manilaDay(new Date(e.at)), SRS_INTERVALS[stage]);
      }
    }
    if (!inScope && bookmarked) {
      // A bookmark without a miss is due now, then follows the same ladder from its next correct review.
      inScope = true; stage = 0; due = lastAt === null ? "0000-00-00" : manilaDay(new Date(lastAt));
    }
    if (!inScope) continue;
    items.push({ id, stage, dueDay: due, lastAt, reason: missed ? "missed" : "bookmarked" });
  }
  return items.sort((a, b) => (a.dueDay ?? "9999").localeCompare(b.dueDay ?? "9999") || a.stage - b.stage || a.id.localeCompare(b.id));
}

export function dueItems(items: SrsItem[], today: string): SrsItem[] {
  return items.filter((i) => i.dueDay !== null && i.dueDay <= today);
}

/** Counts for today and the next `days` days (index 0 = due today, including overdue). */
export function upcomingCounts(items: SrsItem[], today: string, days = 7): number[] {
  const counts = new Array(days).fill(0);
  for (const i of items) {
    if (i.dueDay === null) continue;
    if (i.dueDay <= today) { counts[0]++; continue; }
    for (let d = 1; d < days; d++) if (i.dueDay === addDays(today, d)) counts[d]++;
  }
  return counts;
}
