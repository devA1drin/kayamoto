import { describe, expect, it } from "vitest";
import { questionBank } from "@/content/questions";
import { subjects, tracks } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { displayOrder, keepsChoiceOrder, mockShortfalls } from "@/lib/quiz";
import { validateContent } from "@/lib/validate-content";

describe("content bank", () => {
  it("passes every structural check", () => {
    expect(validateContent()).toEqual([]);
  });

  it("has at least 100 hand-written items", () => {
    expect(questionBank.length).toBeGreaterThanOrEqual(100);
  });

  it("gives every subject at least 5 items", () => {
    for (const s of subjects) {
      const n = questionBank.filter((q) => q.subject === s.id).length;
      expect(n, s.id).toBeGreaterThanOrEqual(5);
    }
  });

  it("covers every listed skill with at least one item", () => {
    for (const s of subjects) {
      for (const sk of s.skills) {
        const n = questionBank.filter((q) => q.subject === s.id && q.skill === sk.id).length;
        expect(n, `${s.id}/${sk.id}`).toBeGreaterThan(0);
      }
    }
  });

  it("includes Filipino items for both CSE levels", () => {
    for (const t of ["cse-pro", "cse-sub"] as const) {
      expect(questionsForTrack(t).some((q) => q.lang === "fil")).toBe(true);
    }
  });

  it("keeps level-specific subjects on the right level", () => {
    expect(questionsForTrack("cse-sub").some((q) => q.subject === "analytical")).toBe(false);
    expect(questionsForTrack("cse-pro").some((q) => q.subject === "clerical")).toBe(false);
    expect(questionsForTrack("dict").every((q) => tracks[2].subjects.includes(q.subject))).toBe(true);
  });

  it("varies the answer letter among fixed-order items (others are shuffled per session)", () => {
    const fixed = questionBank.filter(keepsChoiceOrder);
    const counts = [0, 0, 0, 0, 0];
    for (const q of fixed) counts[q.answer]++;
    expect(fixed.length).toBeGreaterThan(0);
    expect(Math.max(...counts) / fixed.length).toBeLessThan(0.6);
  });

  it("has enough unique hand-written items for a full-length mock of each CSE level", () => {
    // Scored items only: 150 (Professional) and 145 (Subprofessional). Prefer headroom so mocks vary.
    expect(questionsForTrack("cse-pro").length).toBeGreaterThanOrEqual(175);
    expect(questionsForTrack("cse-sub").length).toBeGreaterThanOrEqual(170);
    expect(mockShortfalls("cse-pro")).toEqual([]);
    expect(mockShortfalls("cse-sub")).toEqual([]);
  });

  it("does not inflate the CSE bank with numerical items", () => {
    for (const t of ["cse-pro", "cse-sub"] as const) {
      const all = questionsForTrack(t);
      const num = all.filter((q) => q.subject === "numerical").length;
      expect(num / all.length, t).toBeLessThan(0.25);
    }
  });

  it("covers every listed CSE skill with at least two items", () => {
    for (const s of subjects.filter((x) => x.tracks.some((t) => t !== "dict"))) {
      for (const sk of s.skills) {
        const n = questionBank.filter((q) => q.subject === s.id && q.skill === sk.id).length;
        expect(n, `${s.id}/${sk.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("never refers to a choice by letter when choices are shuffled", () => {
    const letterRef = /\b[Oo]ptions? [A-E]\b|\([A-E]\)|\b[Aa]ng [A-E] |\b[A-E], [A-E] and [A-E]\b|\b[A-E] is wrong/;
    for (const q of questionBank.filter((x) => !keepsChoiceOrder(x))) {
      expect(letterRef.test(q.explanation), q.id).toBe(false);
    }
  });

  it("spreads the displayed answer position when browsing the bank", () => {
    const free = questionBank.filter((q) => !keepsChoiceOrder(q));
    const counts = [0, 0, 0, 0, 0];
    for (const q of free) counts[displayOrder(q).indexOf(q.answer)]++;
    expect(Math.max(...counts) / free.length).toBeLessThan(0.4);
  });

  it("never repeats a prompt with the same correct answer", () => {
    const seen = new Set<string>();
    for (const q of questionBank) {
      const key = `${q.passage ?? ""}|${q.code ?? ""}|${q.prompt}|${q.choices[q.answer]}`.toLowerCase();
      expect(seen.has(key), q.id).toBe(false);
      seen.add(key);
    }
  });
});

describe("per-option 'why wrong' notes", () => {
  it("only annotate existing wrong choices", async () => {
    const { whyWrong } = await import("@/content/why-wrong");
    const { resolveQuestion } = await import("@/lib/bank");
    for (const [id, notes] of Object.entries(whyWrong)) {
      const q = resolveQuestion(id);
      expect(q, id).toBeTruthy();
      for (const text of Object.keys(notes)) {
        const idx = q!.choices.indexOf(text);
        expect(idx, `${id}: "${text}"`).toBeGreaterThanOrEqual(0);
        expect(idx, `${id}: note on the correct answer`).not.toBe(q!.answer);
        expect(notes[text].length).toBeGreaterThan(10);
      }
    }
  });
});
