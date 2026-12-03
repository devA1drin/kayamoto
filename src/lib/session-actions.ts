"use client";

import type { SubjectId } from "@/content/types";
import { createSession, type SessionTrack } from "./quiz";
import { newSeed } from "./rng";
import { upsertSession } from "./storage";
import { updateState } from "./store";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().slice(0, 12);
  return Math.random().toString(36).slice(2, 14);
}

export interface StartOptions {
  label: string;
  track: SessionTrack;
  subjects: SubjectId[];
  questionIds: string[];
  timeLimitSec: number | null;
  seed?: number;
  kind?: "mock";
  /** Instant-feedback study mode (ignored for mocks). */
  study?: boolean;
  /** Study-group room code (shared timed mock). */
  room?: string;
}

/** Create a session, persist it, and return its id. */
export function startSession(o: StartOptions): string {
  const session = createSession({
    id: newId(),
    label: o.label,
    track: o.track,
    subjects: o.subjects,
    questionIds: o.questionIds,
    seed: o.seed ?? newSeed(),
    now: Date.now(),
    timeLimitSec: o.timeLimitSec,
    kind: o.kind,
    study: o.study,
  });
  const stored = o.room ? { ...session, room: o.room } : session;
  updateState((s) => upsertSession(s, stored));
  return session.id;
}
