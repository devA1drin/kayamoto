import { describe, expect, it } from "vitest";
import { createSession, selectAnswer, submitSession } from "@/lib/quiz";
import {
  clearState,
  emptyState,
  loadState,
  MAX_STORED_SESSIONS,
  parseState,
  prune,
  removeSession,
  saveState,
  STORAGE_KEY,
  toggleBookmark,
  toggleHandsOnCheck,
  upsertSession,
  type KeyValueStore,
} from "@/lib/storage";

class MemoryStore implements KeyValueStore {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error("QuotaExceededError");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const session = (id: string, submittedAt: number | null = null) => {
  const s = createSession({
    id,
    label: id,
    track: "dict",
    subjects: ["networking"],
    questionIds: ["net-001", "net-002"],
    seed: 1,
    now: 1000,
    timeLimitSec: 600,
  });
  const answered = selectAnswer(s, 0, 1);
  return submittedAt === null ? answered : submitSession(answered, submittedAt);
};

describe("storage round trip", () => {
  it("saves and loads sessions, bookmarks and checklists", () => {
    const store = new MemoryStore();
    let st = emptyState();
    st = upsertSession(st, session("a", 2000));
    st = toggleBookmark(st, "net-003");
    st = toggleHandsOnCheck(st, "grade-sheet", 2);
    expect(saveState(store, st)).toBe(true);
    const loaded = loadState(store);
    expect(loaded).toEqual(prune(st));
    expect(loaded.sessions[0].answers).toEqual([1, null]);
  });

  it("reports a failed write instead of throwing", () => {
    const store = new MemoryStore();
    store.failWrites = true;
    expect(saveState(store, emptyState())).toBe(false);
  });

  it("clears everything under its key", () => {
    const store = new MemoryStore();
    saveState(store, toggleBookmark(emptyState(), "net-001"));
    clearState(store);
    expect(store.getItem(STORAGE_KEY)).toBeNull();
    expect(loadState(store)).toEqual(emptyState());
  });
});

describe("defensive parsing", () => {
  it("returns an empty state for missing, corrupt or foreign data", () => {
    expect(parseState(null)).toEqual(emptyState());
    expect(parseState("{not json")).toEqual(emptyState());
    expect(parseState(JSON.stringify({ version: 2, sessions: [] }))).toEqual(emptyState());
    expect(parseState(JSON.stringify([1, 2, 3]))).toEqual(emptyState());
  });

  it("drops sessions that reference unknown questions and bookmarks that no longer exist", () => {
    const good = session("good", 5000);
    const bad = { ...session("bad", 5000), questionIds: ["net-001", "zzz-999"] };
    const raw = JSON.stringify({ version: 1, sessions: [good, bad], bookmarks: ["net-001", "zzz-999", "net-001"], handsOn: {} });
    const st = parseState(raw);
    expect(st.sessions.map((s) => s.id)).toEqual(["good"]);
    expect(st.bookmarks).toEqual(["net-001"]);
  });

  it("repairs out-of-range answers, bad choice orders and bad flags", () => {
    const s = session("x");
    const raw = JSON.stringify({
      version: 1,
      sessions: [{ ...s, answers: [99, "1"], order: [[0, 0, 1, 2], s.order[1]], flagged: ["yes", true], current: 42 }],
      bookmarks: [],
      handsOn: { "grade-sheet": [1, 1, -2, "x", 3] },
    });
    const st = parseState(raw);
    const r = st.sessions[0];
    expect(r.answers).toEqual([null, null]);
    expect(r.order[0]).toEqual([0, 1, 2, 3]);
    expect(r.order[1]).toEqual(s.order[1]);
    expect(r.flagged).toEqual([false, true]);
    expect(r.current).toBe(1);
    expect(st.handsOn["grade-sheet"]).toEqual([1, 3]);
  });

  it("removes duplicate session ids, keeping the first", () => {
    const a = session("dup", 1);
    const b = { ...session("dup", 2), label: "second" };
    const st = parseState(JSON.stringify({ version: 1, sessions: [a, b], bookmarks: [], handsOn: {} }));
    expect(st.sessions).toHaveLength(1);
    expect(st.sessions[0].label).toBe("dup");
  });
});

describe("state transitions", () => {
  it("upserts sessions to the front without duplicates", () => {
    let st = upsertSession(emptyState(), session("a"));
    st = upsertSession(st, session("b"));
    st = upsertSession(st, { ...session("a"), label: "updated" });
    expect(st.sessions.map((s) => s.id)).toEqual(["a", "b"]);
    expect(st.sessions[0].label).toBe("updated");
    expect(removeSession(st, "a").sessions.map((s) => s.id)).toEqual(["b"]);
  });

  it("toggles bookmarks and hands-on checks", () => {
    let st = toggleBookmark(emptyState(), "net-001");
    expect(st.bookmarks).toEqual(["net-001"]);
    st = toggleBookmark(st, "net-001");
    expect(st.bookmarks).toEqual([]);
    st = toggleHandsOnCheck(st, "t", 3);
    st = toggleHandsOnCheck(st, "t", 1);
    expect(st.handsOn.t).toEqual([1, 3]);
    expect(toggleHandsOnCheck(st, "t", 3).handsOn.t).toEqual([1]);
  });

  it("keeps open sessions and caps submitted history", () => {
    let st = upsertSession(emptyState(), session("open"));
    for (let i = 0; i < MAX_STORED_SESSIONS + 10; i++) st = upsertSession(st, session(`s${i}`, 10_000 + i));
    const p = prune(st);
    expect(p.sessions.filter((s) => s.submittedAt !== null)).toHaveLength(MAX_STORED_SESSIONS);
    expect(p.sessions.some((s) => s.id === "open")).toBe(true);
    expect(p.sessions.some((s) => s.id === "s0")).toBe(false);
  });
});

describe("mock sessions in storage", () => {
  it("keeps the mock kind, and reads older saves without one", () => {
    const base = session("old");
    const mock = { ...session("m"), kind: "mock" as const };
    const state = parseState(JSON.stringify({ version: 1, sessions: [mock, base], bookmarks: [], handsOn: {} }));
    expect(state.sessions[0].kind).toBe("mock");
    expect("kind" in state.sessions[1]).toBe(false);
  });

  it("drops an unknown kind value", () => {
    const odd = { ...session("x"), kind: "exam" };
    const state = parseState(JSON.stringify({ version: 1, sessions: [odd], bookmarks: [], handsOn: {} }));
    expect(state.sessions[0].kind).toBeUndefined();
  });
});
