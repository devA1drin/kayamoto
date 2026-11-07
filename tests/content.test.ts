import { describe, expect, it } from "vitest";
import { questionBank } from "@/content/questions";
import { subjects, tracks } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { keepsChoiceOrder } from "@/lib/quiz";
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

  it("does not claim the CSE is a full-length bank", () => {
    // The UI promises a full-length simulation only when a track has at least 150 unique items.
    for (const t of ["cse-pro", "cse-sub"] as const) {
      expect(questionsForTrack(t).length).toBeLessThan(150);
    }
  });
});
