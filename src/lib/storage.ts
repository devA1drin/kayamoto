/**
 * Local persistence. Everything is stored in this browser's localStorage under one
 * versioned key; nothing is sent to a server. Reads are defensive: malformed or
 * foreign data is dropped rather than crashing the app.
 */
import { isTrackId, findSubject } from "@/content/taxonomy";
import type { SubjectId } from "@/content/types";
import { resolveQuestion } from "./bank";
import type { Session } from "./quiz";

export const STORAGE_KEY = "civil-and-code:v1";
export const MAX_STORED_SESSIONS = 150;

export interface StoredState {
  version: 1;
  dailyDays:string[];
  sessions: Session[];
  bookmarks: string[];
  /** Hands-on task id → indices of self-check items the user ticked. */
  handsOn: Record<string, number[]>;
  /** Display preferences. Older saves have none; defaults apply. */
  settings: Settings;
  codeDrafts: Record<string, CodeDraft>;
  /** Private lesson notes and highlighted passages, keyed by subject id. */
  notes: Record<string, LessonNote>;
}

export interface LessonNote {
  text: string;
  /** Exact passages the learner highlighted (each ≤ 500 characters). */
  highlights: string[];
  updatedAt: number;
}
export const MAX_NOTE_CHARS = 20000;
export const MAX_HIGHLIGHTS = 50;

export type RunLanguage = "java" | "csharp" | "python" | "javascript";
export interface CodeDraft {
  code: string;
  updatedAt: number;
  passed: boolean;
}

export interface Settings {
  /** Show the 3D tutor beside study-mode feedback. */
  tutor: boolean;
  /** Read explanations aloud with the browser's speech synthesis. Off by default. */
  readAloud: boolean;
  /** Default new short and custom sets to instant-feedback study mode. */
  studyMode: boolean;
  /** Language shown first for hands-on reference solutions. */
  codeLang: CodeLang;
}

export type CodeLang = "java" | "csharp";

export const defaultSettings = (): Settings => ({ tutor: true, readAloud: false, studyMode: true, codeLang: "java" });

export const emptyState = (): StoredState => ({
  version: 1,
  dailyDays:[],
  sessions: [],
  bookmarks: [],
  handsOn: {},
  settings: defaultSettings(),
  codeDrafts: {},
  notes: {},
});

function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  return {
    tutor: typeof r.tutor === "boolean" ? r.tutor : d.tutor,
    readAloud: typeof r.readAloud === "boolean" ? r.readAloud : d.readAloud,
    studyMode: typeof r.studyMode === "boolean" ? r.studyMode : d.studyMode,
    codeLang: r.codeLang === "java" || r.codeLang === "csharp" ? r.codeLang : d.codeLang,
  };
}

export function updateSettings(state: StoredState, patch: Partial<Settings>): StoredState {
  return { ...state, settings: { ...state.settings, ...patch } };
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function sanitizeSession(raw: unknown): Session | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (typeof s.id !== "string" || !Array.isArray(s.questionIds)) return null;
  if (!(s.track === "mixed" || isTrackId(s.track))) return null;
  const ids = (s.questionIds as unknown[]).filter((x): x is string => typeof x === "string");
  if (ids.length === 0 || ids.length !== s.questionIds.length) return null;
  // A session referring to a question that no longer exists cannot be scored honestly.
  if (!ids.every((id) => resolveQuestion(id))) return null;
  const n = ids.length;
  const answers = Array.isArray(s.answers) ? s.answers : [];
  const flagged = Array.isArray(s.flagged) ? s.flagged : [];
  const order = Array.isArray(s.order) ? s.order : [];
  const cleanAnswers = ids.map((id, i) => {
    const a = answers[i];
    const q = resolveQuestion(id)!;
    return isNum(a) && Number.isInteger(a) && a >= 0 && a < q.choices.length ? a : null;
  });
  const cleanOrder = ids.map((id, i) => {
    const q = resolveQuestion(id)!;
    const o = order[i];
    const valid =
      Array.isArray(o) &&
      o.length === q.choices.length &&
      [...o].sort((a, b) => a - b).every((v, j) => v === j);
    return valid ? (o as number[]) : q.choices.map((_, j) => j);
  });
  if (!isNum(s.startedAt)) return null;
  return {
    id: s.id,
    label: typeof s.label === "string" ? s.label : "Practice set",
    track: s.track as Session["track"],
    subjects: (Array.isArray(s.subjects) ? s.subjects : []).filter(
      (x): x is SubjectId => typeof x === "string" && !!findSubject(x),
    ),
    questionIds: ids,
    order: cleanOrder,
    answers: cleanAnswers,
    flagged: ids.map((_, i) => flagged[i] === true),
    current: isNum(s.current) ? Math.max(0, Math.min(n - 1, Math.floor(s.current))) : 0,
    startedAt: s.startedAt,
    timeLimitSec: isNum(s.timeLimitSec) && s.timeLimitSec > 0 ? s.timeLimitSec : null,
    submittedAt: isNum(s.submittedAt) ? s.submittedAt : null,
    seed: isNum(s.seed) ? s.seed : 0,
    ...(s.kind === "mock" ? { kind: "mock" as const } : {}),
    ...(typeof s.room === "string" && /^[A-HJ-NP-Z2-9]{6}$/.test(s.room) ? { room: s.room } : {}),
    ...(s.mode === "study" && s.kind !== "mock"
      ? {
          mode: "study" as const,
          // A check only counts if there is an answer to lock.
          checked: ids.map((_, i) => Array.isArray(s.checked) && s.checked[i] === true && cleanAnswers[i] !== null),
        }
      : {}),
  };
}

export function parseState(raw: string | null): StoredState {
  if (!raw) return emptyState();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyState();
  }
  if (!data || typeof data !== "object" || (data as { version?: unknown }).version !== 1) {
    return emptyState();
  }
  const d = data as Record<string, unknown>;
  const sessions = (Array.isArray(d.sessions) ? d.sessions : [])
    .map(sanitizeSession)
    .filter((s): s is Session => s !== null);
  const seen = new Set<string>();
  const uniqueSessions = sessions.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
  const bookmarks = [
    ...new Set(
      (Array.isArray(d.bookmarks) ? d.bookmarks : []).filter(
        (x): x is string => typeof x === "string" && !!resolveQuestion(x),
      ),
    ),
  ];
  const handsOn: Record<string, number[]> = {};
  if (d.handsOn && typeof d.handsOn === "object") {
    for (const [k, v] of Object.entries(d.handsOn as Record<string, unknown>)) {
      if (Array.isArray(v)) handsOn[k] = [...new Set(v.filter((x): x is number => isNum(x) && x >= 0))];
    }
  }
  const codeDrafts: Record<string, CodeDraft> = {};
  if (d.codeDrafts && typeof d.codeDrafts === "object") {
    for (const [key, value] of Object.entries(d.codeDrafts)) {
      if (!/^[a-z0-9-]+:(java|csharp|python|javascript)$/.test(key) || !value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      if (typeof v.code !== "string" || v.code.length > 64000 || !isNum(v.updatedAt)) continue;
      codeDrafts[key] = { code: v.code, updatedAt: v.updatedAt, passed: v.passed === true };
    }
  }
  const notes: Record<string, LessonNote> = {};
  if (d.notes && typeof d.notes === "object") {
    for (const [key, value] of Object.entries(d.notes as Record<string, unknown>)) {
      if (!findSubject(key) || !value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      if (typeof v.text !== "string" || !isNum(v.updatedAt)) continue;
      const highlights = Array.isArray(v.highlights) ? [...new Set(v.highlights.filter((h): h is string => typeof h === "string" && h.trim().length > 0 && h.length <= 500))].slice(0, MAX_HIGHLIGHTS) : [];
      notes[key] = { text: v.text.slice(0, MAX_NOTE_CHARS), highlights, updatedAt: v.updatedAt };
    }
  }
  return { notes, version: 1, dailyDays:[...new Set((Array.isArray(d.dailyDays)?d.dailyDays:[]).filter((v):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)))].sort().slice(-5000), sessions: uniqueSessions, bookmarks, handsOn, settings: sanitizeSettings(d.settings), codeDrafts };
}

/** Keep every open session plus the most recent submitted ones. */
export function prune(state: StoredState): StoredState {
  const open = state.sessions.filter((s) => s.submittedAt === null);
  const done = state.sessions
    .filter((s) => s.submittedAt !== null)
    .sort((a, b) => b.submittedAt! - a.submittedAt!)
    .slice(0, MAX_STORED_SESSIONS);
  return { ...state, sessions: [...open, ...done] };
}

export function loadState(store: KeyValueStore): StoredState {
  try {
    return parseState(store.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
}

/** Returns false if the browser refused the write (quota, private mode). */
export function saveState(store: KeyValueStore, state: StoredState): boolean {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(prune(state)));
    return true;
  } catch {
    return false;
  }
}

export function clearState(store: KeyValueStore): void {
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

// ── State transitions (pure) ──────────────────────────────────────────

export function upsertSession(state: StoredState, session: Session): StoredState {
  const others = state.sessions.filter((s) => s.id !== session.id);
  return { ...state, sessions: [session, ...others] };
}

export function removeSession(state: StoredState, id: string): StoredState {
  return { ...state, sessions: state.sessions.filter((s) => s.id !== id) };
}

export function toggleBookmark(state: StoredState, questionId: string): StoredState {
  const has = state.bookmarks.includes(questionId);
  return {
    ...state,
    bookmarks: has ? state.bookmarks.filter((b) => b !== questionId) : [questionId, ...state.bookmarks],
  };
}

export function toggleHandsOnCheck(state: StoredState, taskId: string, index: number): StoredState {
  const current = state.handsOn[taskId] ?? [];
  const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort((a, b) => a - b);
  return { ...state, handsOn: { ...state.handsOn, [taskId]: next } };
}

export function saveNote(state: StoredState, subject: string, patch: Partial<Omit<LessonNote, "updatedAt">>, now = Date.now()): StoredState {
  const old = state.notes[subject] ?? { text: "", highlights: [], updatedAt: 0 };
  const next: LessonNote = {
    text: (patch.text ?? old.text).slice(0, MAX_NOTE_CHARS),
    highlights: [...new Set((patch.highlights ?? old.highlights).map((h) => h.trim()).filter((h) => h && h.length <= 500))].slice(0, MAX_HIGHLIGHTS),
    updatedAt: now,
  };
  const notes = { ...state.notes };
  if (!next.text.trim() && !next.highlights.length) delete notes[subject];
  else notes[subject] = next;
  return { ...state, notes };
}
