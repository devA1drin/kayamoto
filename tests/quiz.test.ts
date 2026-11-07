import { describe, expect, it } from "vitest";
import { getTrack } from "@/content/taxonomy";
import { questionsForTrack, resolveQuestion } from "@/lib/bank";
import { isGeneratedId } from "@/lib/generators";
import {
  availableCount,
  choiceOrder,
  clearAllAnswers,
  clearAnswer,
  createSession,
  goTo,
  isExpired,
  keepsChoiceOrder,
  MOCK_BLUEPRINT,
  mockFormat,
  mistakeIds,
  officialPaceSec,
  scoreSession,
  selectAnswer,
  selectMockQuestions,
  selectQuestions,
  submitSession,
  timeRemaining,
  toggleFlag,
  trackRecord,
  type Session,
} from "@/lib/quiz";
import { cseFormat } from "@/content/sources";
import { createRng } from "@/lib/rng";

const T0 = 1_750_000_000_000;

function make(ids: string[], extra: Partial<Parameters<typeof createSession>[0]> = {}): Session {
  return createSession({
    id: "s1",
    label: "Test",
    track: "cse-pro",
    subjects: [],
    questionIds: ids,
    seed: 7,
    now: T0,
    timeLimitSec: null,
    ...extra,
  });
}

const answerOf = (id: string) => resolveQuestion(id)!.answer;
const wrongOf = (id: string) => (answerOf(id) + 1) % resolveQuestion(id)!.choices.length;

describe("selectQuestions", () => {
  it("returns unique ids from the requested track only", () => {
    const ids = selectQuestions({ track: "cse-sub", subjects: [], count: 40, seed: 1 });
    expect(ids).toHaveLength(40);
    expect(new Set(ids).size).toBe(40);
    for (const id of ids) {
      const q = resolveQuestion(id)!;
      expect(getTrack("cse-sub").subjects).toContain(q.subject);
      expect(q.subject).not.toBe("analytical");
    }
  });

  it("balances across subjects round-robin", () => {
    const subjects = getTrack("cse-pro").subjects;
    const ids = selectQuestions({ track: "cse-pro", subjects, count: 10, seed: 3 });
    const per = new Map<string, number>();
    for (const id of ids) per.set(resolveQuestion(id)!.subject, (per.get(resolveQuestion(id)!.subject) ?? 0) + 1);
    expect([...per.values()]).toEqual(subjects.map(() => 2));
  });

  it("is deterministic for a seed and differs across seeds", () => {
    const a = selectQuestions({ track: "dict", subjects: [], count: 15, seed: 99 });
    expect(selectQuestions({ track: "dict", subjects: [], count: 15, seed: 99 })).toEqual(a);
    expect(selectQuestions({ track: "dict", subjects: [], count: 15, seed: 100 })).not.toEqual(a);
  });

  it("never exceeds the available bank or repeats to fill a request", () => {
    const n = availableCount("cse-pro", ["analytical"]);
    const ids = selectQuestions({ track: "cse-pro", subjects: ["analytical"], count: 999, seed: 5 });
    expect(ids).toHaveLength(n);
    expect(new Set(ids).size).toBe(n);
  });

  it("ignores subjects that do not belong to the track", () => {
    const ids = selectQuestions({ track: "cse-pro", subjects: ["clerical"], count: 10, seed: 5 });
    expect(ids).toEqual([]);
  });

  it("adds generated drills only when asked and only for numerical", () => {
    const plain = selectQuestions({ track: "cse-pro", subjects: ["numerical"], count: 60, seed: 8 });
    expect(plain.some(isGeneratedId)).toBe(false);
    expect(plain).toHaveLength(questionsForTrack("cse-pro", ["numerical"]).length);
    const mixed = selectQuestions({
      track: "cse-pro",
      subjects: ["numerical"],
      count: 60,
      seed: 8,
      includeGenerated: true,
    });
    expect(mixed).toHaveLength(60);
    expect(new Set(mixed).size).toBe(60);
    expect(mixed.some(isGeneratedId)).toBe(true);
    const verbal = selectQuestions({
      track: "cse-pro",
      subjects: ["verbal-en"],
      count: 60,
      seed: 8,
      includeGenerated: true,
    });
    expect(verbal.some(isGeneratedId)).toBe(false);
  });
});

describe("choice order", () => {
  it("is a permutation of the original indices", () => {
    const rng = createRng(1);
    for (const q of questionsForTrack("cse-pro")) {
      const o = choiceOrder(q, rng);
      expect([...o].sort()).toEqual(q.choices.map((_, i) => i));
    }
  });

  it("keeps labelled (A)–(D) and 'None of these' items in printed order", () => {
    const q = resolveQuestion("ven-007")!;
    expect(keepsChoiceOrder(q)).toBe(true);
    expect(choiceOrder(q, createRng(3))).toEqual([0, 1, 2, 3]);
    expect(keepsChoiceOrder(resolveQuestion("ana-006")!)).toBe(true);
  });
});

describe("session lifecycle", () => {
  const ids = ["num-001", "num-002", "gen-001", "ana-001"];

  it("creates an empty session and drops unknown or duplicate ids", () => {
    const s = make([...ids, "num-001", "does-not-exist"]);
    expect(s.questionIds).toEqual(ids);
    expect(s.answers).toEqual([null, null, null, null]);
    expect(s.flagged).toEqual([false, false, false, false]);
    expect(s.order).toHaveLength(4);
  });

  it("records, changes and clears answers immutably", () => {
    const s0 = make(ids);
    const s1 = selectAnswer(s0, 0, 2);
    expect(s0.answers[0]).toBeNull();
    expect(s1.answers[0]).toBe(2);
    const s2 = selectAnswer(s1, 0, 1);
    expect(s2.answers[0]).toBe(1);
    expect(clearAnswer(s2, 0).answers[0]).toBeNull();
  });

  it("rejects out-of-range answers and indices", () => {
    const s = make(ids);
    expect(selectAnswer(s, 0, 9)).toBe(s);
    expect(selectAnswer(s, 0, -1)).toBe(s);
    expect(selectAnswer(s, 10, 0)).toBe(s);
  });

  it("toggles flags and clamps navigation", () => {
    let s = make(ids);
    s = toggleFlag(s, 1);
    expect(s.flagged[1]).toBe(true);
    s = toggleFlag(s, 1);
    expect(s.flagged[1]).toBe(false);
    expect(goTo(s, 99).current).toBe(3);
    expect(goTo(s, -5).current).toBe(0);
  });

  it("clears all answers and flags but keeps the items", () => {
    let s = make(ids);
    s = selectAnswer(toggleFlag(s, 2), 0, 1);
    const c = clearAllAnswers(s);
    expect(c.answers.every((a) => a === null)).toBe(true);
    expect(c.flagged.every((f) => !f)).toBe(true);
    expect(c.questionIds).toEqual(ids);
  });

  it("locks answers after submission", () => {
    const s = submitSession(selectAnswer(make(ids), 0, 0), T0 + 5000);
    expect(s.submittedAt).toBe(T0 + 5000);
    expect(selectAnswer(s, 0, 1)).toBe(s);
    expect(clearAnswer(s, 0)).toBe(s);
    expect(toggleFlag(s, 0)).toBe(s);
    expect(clearAllAnswers(s)).toBe(s);
    expect(submitSession(s, T0 + 9999).submittedAt).toBe(T0 + 5000);
  });
});

describe("scoring", () => {
  it("counts correct, incorrect and unanswered, by subject and skill", () => {
    const ids = ["num-001", "num-002", "gen-001", "ana-001"];
    let s = make(ids);
    s = selectAnswer(s, 0, answerOf("num-001"));
    s = selectAnswer(s, 1, wrongOf("num-002"));
    s = selectAnswer(s, 3, answerOf("ana-001"));
    s = toggleFlag(s, 2);
    const sc = scoreSession(s);
    expect(sc).toMatchObject({ total: 4, answered: 3, correct: 2, incorrect: 1, unanswered: 1, flagged: 1, percent: 50 });
    const num = sc.bySubject.find((b) => b.subject === "numerical")!;
    expect(num).toEqual({ subject: "numerical", correct: 1, total: 2 });
    expect(sc.bySubject.find((b) => b.subject === "general-info")).toEqual({
      subject: "general-info",
      correct: 0,
      total: 1,
    });
    expect(sc.bySkill.reduce((n, k) => n + k.total, 0)).toBe(4);
  });

  it("scores the original answer index regardless of display order", () => {
    const s0 = make(["gen-004"], { seed: 12345 });
    const s = selectAnswer(s0, 0, answerOf("gen-004"));
    expect(scoreSession(s).correct).toBe(1);
  });

  it("scores generated drills", () => {
    const id = "g:percent:77";
    const s = selectAnswer(make([id]), 0, resolveQuestion(id)!.answer);
    expect(scoreSession(s).correct).toBe(1);
  });
});

describe("timer", () => {
  it("reports remaining time and expiry", () => {
    const s = make(["num-001"], { timeLimitSec: 60 });
    expect(timeRemaining(s, T0)).toBe(60);
    expect(timeRemaining(s, T0 + 45_000)).toBe(15);
    expect(timeRemaining(s, T0 + 90_000)).toBe(0);
    expect(isExpired(s, T0 + 59_000)).toBe(false);
    expect(isExpired(s, T0 + 60_000)).toBe(true);
  });

  it("freezes at submission and is null when untimed", () => {
    const s = submitSession(make(["num-001"], { timeLimitSec: 60 }), T0 + 20_000);
    expect(timeRemaining(s, T0 + 999_000)).toBe(40);
    expect(isExpired(s, T0 + 999_000)).toBe(false);
    expect(timeRemaining(make(["num-001"]), T0 + 5)).toBeNull();
  });

  it("derives the official pace from the CSC time limits", () => {
    expect(officialPaceSec("cse-pro")).toBe(76); // 190 min / 150 items
    expect(officialPaceSec("cse-sub")).toBe(66); // 160 min / 145 items
    expect(officialPaceSec("dict")).toBeNull();
  });
});

describe("mistakes and records", () => {
  const id = "num-003";
  const at = (t: number, choice: number | null, sid: string) => {
    let s = make([id], { id: sid });
    if (choice !== null) s = selectAnswer(s, 0, choice);
    return submitSession(s, t);
  };

  it("lists an item whose latest attempt was wrong", () => {
    expect(mistakeIds([at(T0 + 1, wrongOf(id), "a")])).toEqual([id]);
  });

  it("removes an item once answered correctly later", () => {
    expect(mistakeIds([at(T0 + 1, wrongOf(id), "a"), at(T0 + 2, answerOf(id), "b")])).toEqual([]);
  });

  it("uses submission time, not array order", () => {
    expect(mistakeIds([at(T0 + 2, answerOf(id), "b"), at(T0 + 1, wrongOf(id), "a")])).toEqual([]);
    expect(mistakeIds([at(T0 + 1, answerOf(id), "b"), at(T0 + 2, wrongOf(id), "a")])).toEqual([id]);
  });

  it("ignores unanswered items and unfinished sessions", () => {
    expect(mistakeIds([at(T0 + 1, null, "a")])).toEqual([]);
    const open = selectAnswer(make([id], { id: "c" }), 0, wrongOf(id));
    expect(mistakeIds([open])).toEqual([]);
  });

  it("aggregates a per-track record from submitted sessions only", () => {
    const r = trackRecord([at(T0 + 1, answerOf(id), "a"), at(T0 + 5, wrongOf(id), "b"), make([id], { id: "o" })], "cse-pro");
    expect(r).toEqual({ sessions: 2, answered: 2, correct: 1, lastAt: T0 + 5 });
    expect(trackRecord([], "dict")).toEqual({ sessions: 0, answered: 0, correct: 0, lastAt: null });
  });
});

describe("full-length mock", () => {
  const levels = ["cse-pro", "cse-sub"] as const;

  it("totals the official scored item count and uses the official time limit", () => {
    for (const t of levels) {
      const level = cseFormat.levels.find((l) => l.track === t)!;
      const sum = MOCK_BLUEPRINT[t].reduce((n, p) => n + p.count, 0);
      expect(sum).toBe(level.testProper);
      expect(mockFormat(t).items).toBe(level.testProper);
      expect(mockFormat(t).timeLimitSec).toBe(level.timeLimitMinutes * 60);
      expect(level.total - level.edq).toBe(level.testProper);
    }
    expect(mockFormat("cse-pro")).toMatchObject({ items: 150, timeLimitSec: 190 * 60, bookletTotal: 170, edq: 20 });
    expect(mockFormat("cse-sub")).toMatchObject({ items: 145, timeLimitSec: 160 * 60, bookletTotal: 165, edq: 20 });
  });

  it("covers exactly the track's subjects", () => {
    for (const t of levels) {
      expect(MOCK_BLUEPRINT[t].map((p) => p.subject).sort()).toEqual([...getTrack(t).subjects].sort());
    }
  });

  it("selects exactly N unique hand-written items in the blueprint mix", () => {
    for (const t of levels) {
      for (const seed of [1, 2, 99, 123456]) {
        const ids = selectMockQuestions(t, seed);
        expect(ids.length).toBe(mockFormat(t).items);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.some(isGeneratedId)).toBe(false);
        const allowed = new Set(questionsForTrack(t).map((q) => q.id));
        expect(ids.every((id) => allowed.has(id))).toBe(true);
        for (const part of MOCK_BLUEPRINT[t]) {
          expect(ids.filter((id) => resolveQuestion(id)!.subject === part.subject).length).toBe(part.count);
        }
      }
    }
  });

  it("orders items part by part and keeps shared passages together", () => {
    const ids = selectMockQuestions("cse-pro", 42);
    const subjectsInOrder = ids.map((id) => resolveQuestion(id)!.subject);
    const runs = subjectsInOrder.filter((s, i) => i === 0 || s !== subjectsInOrder[i - 1]);
    expect(runs).toEqual(MOCK_BLUEPRINT["cse-pro"].map((p) => p.subject));
    const groupOf = (id: string) => {
      const q = resolveQuestion(id)!;
      return q.passage ?? q.code ?? null;
    };
    const positions = new Map<string, number[]>();
    ids.forEach((id, i) => {
      const g = groupOf(id);
      if (g) positions.set(g, [...(positions.get(g) ?? []), i]);
    });
    for (const idx of positions.values()) {
      expect(idx[idx.length - 1] - idx[0]).toBe(idx.length - 1);
    }
  });

  it("is deterministic per seed and varies across seeds", () => {
    expect(selectMockQuestions("cse-sub", 5)).toEqual(selectMockQuestions("cse-sub", 5));
    expect(selectMockQuestions("cse-sub", 5)).not.toEqual(selectMockQuestions("cse-sub", 6));
  });

  it("runs a full-length session: scoring, kind and expiry at the official limit", () => {
    const ids = selectMockQuestions("cse-pro", 3);
    let s = make(ids, { timeLimitSec: mockFormat("cse-pro").timeLimitSec, kind: "mock" });
    expect(s.kind).toBe("mock");
    expect(s.questionIds.length).toBe(150);
    ids.forEach((id, i) => {
      s = selectAnswer(s, i, i < 120 ? answerOf(id) : wrongOf(id));
    });
    expect(timeRemaining(s, T0 + 60_000)).toBe(190 * 60 - 60);
    expect(isExpired(s, T0 + 190 * 60_000 - 1000)).toBe(false);
    expect(isExpired(s, T0 + 190 * 60_000)).toBe(true);
    const score = scoreSession(submitSession(s, T0 + 190 * 60_000));
    expect(score).toMatchObject({ total: 150, correct: 120, incorrect: 30, unanswered: 0, percent: 80 });
    expect(score.bySubject.reduce((n, x) => n + x.total, 0)).toBe(150);
  });

  it("leaves ordinary sets without a kind", () => {
    expect(make(["ven-001"]).kind).toBeUndefined();
  });
});
