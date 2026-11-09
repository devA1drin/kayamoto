import { describe, expect, it } from "vitest";
import { handsOnAreas, handsOnTasks, tasksForArea } from "@/content/handson";
import { handsOnSolutions } from "@/content/handson-solutions.generated";
import { parseState, toggleHandsOnCheck, emptyState } from "@/lib/storage";
import { validateContent } from "@/lib/validate-content";

describe("DICT hands-on coverage", () => {
  it("covers all seven areas from the supplied outline, in order", () => {
    expect(handsOnAreas.map((a) => a.id)).toEqual([
      "data-manipulation",
      "oop",
      "file-handling",
      "database",
      "dsa",
      "control-structures",
      "number-system",
    ]);
    expect(handsOnAreas.find((a) => a.id === "oop")!.subSkills).toEqual([
      "Abstraction",
      "Encapsulation",
      "Polymorphism",
      "Inheritance",
      "Association",
      "Aggregation",
      "Composition",
    ]);
    // Only the three areas the 2023 FAQ copy names are flagged as such.
    expect(handsOnAreas.filter((a) => a.inFaq2023).map((a) => a.id)).toEqual(["data-manipulation", "file-handling", "database"]);
  });

  it("has a warm-up and an exam-level exercise in every area, plus two 6-hour capstones", () => {
    for (const a of handsOnAreas) {
      const own = tasksForArea(a.id);
      expect(own.length, a.id).toBeGreaterThanOrEqual(2);
      expect(own.map((t) => t.difficulty).sort(), a.id).toEqual(expect.arrayContaining(["exam-level", "warm-up"]));
    }
    const caps = handsOnTasks.filter((t) => t.difficulty === "capstone");
    expect(caps).toHaveLength(2);
    for (const c of caps) {
      expect(c.minutes).toBe(360);
      expect(Object.keys(c.covers).sort()).toEqual(handsOnAreas.map((a) => a.id).sort());
    }
  });

  it("gives every exercise the required fields and a unique id", () => {
    const ids = handsOnTasks.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of handsOnTasks) {
      for (const k of ["requirements", "inputSpec", "outputSpec", "edgeCases", "rubric", "selfChecks", "outline", "hints"] as const) {
        expect(t[k].length, `${t.id}.${k}`).toBeGreaterThan(0);
      }
      expect(t.rubric.reduce((n, r) => n + r.points, 0), t.id).toBe(100);
      const sol = handsOnSolutions[t.id];
      expect(sol, t.id).toBeDefined();
      expect(sol.java).toMatch(/public class Main/);
      expect(sol.csharp).toMatch(/static void Main/);
      expect(sol.sampleInput.trim() && sol.sampleOutput.trim(), t.id).toBeTruthy();
    }
    expect(Object.keys(handsOnSolutions).sort()).toEqual([...ids].sort());
  });

  it("ties database exercises to an embedded engine with SQL in the reference", () => {
    for (const t of handsOnTasks.filter((x) => x.area === "database" || x.difficulty === "capstone")) {
      expect(t.database?.engine, t.id).toMatch(/SQLite/);
      expect(handsOnSolutions[t.id].java, t.id).toMatch(/jdbc:sqlite/);
      expect(handsOnSolutions[t.id].csharp, t.id).toMatch(/Microsoft\.Data\.Sqlite/);
    }
  });

  it("passes the content validator", () => {
    expect(validateContent().filter((p) => p.startsWith("hands-on"))).toEqual([]);
  });

  it("stores per-area progress in the existing hands-on map", () => {
    let st = toggleHandsOnCheck(emptyState(), "area:oop", 1);
    st = toggleHandsOnCheck(st, "area:oop", 0);
    const back = parseState(JSON.stringify(st));
    expect(back.handsOn["area:oop"]).toEqual([0, 1]);
    expect(back.settings.codeLang).toBe("java");
    expect(parseState(JSON.stringify({ ...st, settings: { codeLang: "cobol" } })).settings.codeLang).toBe("java");
  });
});
