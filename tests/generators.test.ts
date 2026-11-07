import { describe, expect, it } from "vitest";
import { generateById, generateSet, templateIds, templates } from "@/lib/generators";

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 7919 + 1);

/** Independent re-computation of each template's correct value from its parameters. */
const expected: Record<string, (p: Record<string, number>) => number> = {
  percent: ({ p, n }) => (p / 100) * n,
  discount: ({ price, d }) => price * (1 - d / 100),
  aseq: ({ a, d }) => a + 5 * d,
  gseq: ({ a, r }) => a * Math.pow(r, 5),
  work: ({ a, b }) => 1 / (1 / a + 1 / b),
  ratio: ({ m, n, unit }) => Math.max(m, n) * unit,
  interest: ({ principal, rate, months }) => principal * (rate / 100) * (months / 12),
  average: ({ a, b, c, t }) => 4 * t - a - b - c,
};

describe("generated numerical drills", () => {
  for (const name of templateIds) {
    it(`${name}: correct answer, four distinct choices, deterministic`, () => {
      for (const seed of SEEDS) {
        const g = templates[name](seed);
        const q = g.question;
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
        expect(g.value).toBeCloseTo(expected[name](g.params), 6);
        expect(Number.isInteger(g.value)).toBe(true);
        expect(q.choices[q.answer]).toContain(g.value.toLocaleString("en-US"));
        expect(q.explanation.length).toBeGreaterThan(20);
        // Same id → identical question, so saved sessions can be rebuilt.
        expect(generateById(q.id)?.question).toEqual(q);
      }
    });
  }

  it("keeps the required average score realistic", () => {
    for (const seed of SEEDS) {
      const v = templates.average(seed).value;
      expect(v).toBeGreaterThanOrEqual(60);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it("rejects malformed ids", () => {
    expect(generateById("g:nope:1")).toBeUndefined();
    expect(generateById("g:percent:-4")).toBeUndefined();
    expect(generateById("g:percent:abc")).toBeUndefined();
    expect(generateById("num-001")).toBeUndefined();
  });

  it("produces sets with unique prompts", () => {
    const set = generateSet(42, 120);
    expect(set).toHaveLength(120);
    expect(new Set(set.map((q) => q.prompt)).size).toBe(120);
    expect(generateSet(42, 120)).toEqual(set);
  });
});
