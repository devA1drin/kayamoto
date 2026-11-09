import { describe, expect, it } from "vitest";
import { resolveQuestion } from "@/lib/bank";
import {
  checkAnswer,
  checkedCount,
  clearAllAnswers,
  clearAnswer,
  createSession,
  feedbackVisible,
  isLocked,
  isStudyMode,
  scoreSession,
  selectAnswer,
  selectMockQuestions,
  submitSession,
} from "@/lib/quiz";
import { emptyState, parseState, updateSettings } from "@/lib/storage";

const ids = ["num-001", "num-002", "num-003", "ven-001"];

function study() {
  return createSession({
    id: "s",
    label: "t",
    track: "cse-pro",
    subjects: ["numerical"],
    questionIds: ids,
    seed: 3,
    now: 1000,
    timeLimitSec: null,
    study: true,
  });
}

describe("study (instant feedback) mode", () => {
  it("is opt-in and starts with nothing checked", () => {
    const s = study();
    expect(isStudyMode(s)).toBe(true);
    expect(s.checked).toEqual([false, false, false, false]);
    const exam = createSession({ ...{ id: "e", label: "t", track: "cse-pro", subjects: [], questionIds: ids, seed: 3, now: 0, timeLimitSec: null } });
    expect(isStudyMode(exam)).toBe(false);
    expect(feedbackVisible(exam, 0)).toBe(false);
  });

  it("needs an answer before Check, then locks the item", () => {
    let s = study();
    expect(checkAnswer(s, 0)).toBe(s);
    s = selectAnswer(s, 0, 1);
    expect(feedbackVisible(s, 0)).toBe(false);
    s = checkAnswer(s, 0);
    expect(isLocked(s, 0)).toBe(true);
    expect(feedbackVisible(s, 0)).toBe(true);
    expect(feedbackVisible(s, 1)).toBe(false);
    // Locked: cannot change or clear.
    expect(selectAnswer(s, 0, 2).answers[0]).toBe(1);
    expect(clearAnswer(s, 0).answers[0]).toBe(1);
    expect(checkedCount(s)).toBe(1);
  });

  it("clear-all keeps checked answers but clears the rest", () => {
    let s = study();
    s = checkAnswer(selectAnswer(s, 0, 2), 0);
    s = selectAnswer(s, 1, 0);
    s = clearAllAnswers(s);
    expect(s.answers[0]).toBe(2);
    expect(s.answers[1]).toBeNull();
  });

  it("scores exactly like exam mode for the same answers", () => {
    const q0 = resolveQuestion(ids[0])!;
    const q1 = resolveQuestion(ids[1])!;
    let st = study();
    st = checkAnswer(selectAnswer(st, 0, q0.answer), 0);
    st = selectAnswer(st, 1, (q1.answer + 1) % q1.choices.length);
    let ex = createSession({ id: "e", label: "t", track: "cse-pro", subjects: [], questionIds: ids, seed: 3, now: 1000, timeLimitSec: null });
    ex = selectAnswer(ex, 0, q0.answer);
    ex = selectAnswer(ex, 1, (q1.answer + 1) % q1.choices.length);
    const a = scoreSession(submitSession(st, 2000));
    const b = scoreSession(submitSession(ex, 2000));
    expect(a.correct).toBe(b.correct);
    expect(a.incorrect).toBe(b.incorrect);
    expect(a.unanswered).toBe(b.unanswered);
    expect(a.correct).toBe(1);
  });

  it("full-length mocks never give instant feedback", () => {
    const qs = selectMockQuestions("cse-pro", 5);
    let m = createSession({
      id: "m",
      label: "mock",
      track: "cse-pro",
      subjects: [],
      questionIds: qs,
      seed: 5,
      now: 0,
      timeLimitSec: 100,
      kind: "mock",
      study: true,
    });
    expect(isStudyMode(m)).toBe(false);
    m = selectAnswer(m, 0, 0);
    m = checkAnswer(m, 0);
    expect(isLocked(m, 0)).toBe(false);
    expect(feedbackVisible(m, 0)).toBe(false);
    m = submitSession(m, 10);
    expect(feedbackVisible(m, 0)).toBe(true);
  });

  it("round-trips through storage and drops checks without answers", () => {
    let s = study();
    s = checkAnswer(selectAnswer(s, 0, 1), 0);
    const raw = JSON.parse(JSON.stringify({ ...emptyState(), sessions: [s] }));
    raw.sessions[0].checked[2] = true; // forged: no answer at index 2
    const back = parseState(JSON.stringify(raw)).sessions[0];
    expect(back.mode).toBe("study");
    expect(back.checked).toEqual([true, false, false, false]);
    // A mock saved with a forged study flag loads as exam mode.
    const forged = parseState(JSON.stringify({ ...raw, sessions: [{ ...raw.sessions[0], kind: "mock" }] })).sessions[0];
    expect(forged.mode).toBeUndefined();
  });

  it("settings default sensibly and survive a reload", () => {
    expect(parseState(JSON.stringify({ version: 1, sessions: [], bookmarks: [], handsOn: {} })).settings).toEqual({
      tutor: true,
      readAloud: false,
      studyMode: true,
      codeLang: "java",
    });
    const st = updateSettings(emptyState(), { tutor: false, readAloud: true });
    const back = parseState(JSON.stringify(st));
    expect(back.settings).toEqual({ tutor: false, readAloud: true, studyMode: true, codeLang: "java" });
  });
});
