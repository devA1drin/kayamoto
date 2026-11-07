/**
 * Generated numerical drills.
 *
 * Each template turns a seed into a fully worked question. The id encodes the
 * template and seed ("g:<template>:<seed>"), so a saved session can rebuild the
 * exact same item later without storing its text. Every template returns its
 * raw parameters so tests can recompute the answer independently.
 */
import type { Question } from "@/content/types";
import { createRng, pick, randInt, shuffle } from "./rng";

export interface Generated {
  question: Question;
  params: Record<string, number>;
  /** The correct value, as a number, before formatting. */
  value: number;
}

type Template = (seed: number) => Generated;

const peso = (n: number) => `₱${n.toLocaleString("en-US")}`;
const plain = (n: number) => n.toLocaleString("en-US");

function assemble(
  id: string,
  skill: string,
  prompt: string,
  correct: number,
  candidates: number[],
  fmt: (n: number) => string,
  explanation: string,
  seed: number,
  params: Record<string, number>,
  difficulty: Question["difficulty"] = "medium",
): Generated {
  const distractors: number[] = [];
  const add = (c: number) => {
    if (distractors.length < 3 && Number.isFinite(c) && c !== correct && !distractors.includes(c)) {
      distractors.push(c);
    }
  };
  candidates.forEach(add);
  // Fallbacks so every item always has four distinct options.
  const delta = Math.max(1, Math.round(Math.abs(correct) * 0.1));
  for (let k = 1; distractors.length < 3; k++) {
    add(correct + k * delta);
    add(correct - k * delta);
  }
  const rng = createRng(seed ^ 0x9e3779b9);
  const values = shuffle(rng, [correct, ...distractors]);
  return {
    value: correct,
    params,
    question: {
      id,
      subject: "numerical",
      skill,
      difficulty,
      lang: "en",
      prompt,
      choices: values.map(fmt),
      answer: values.indexOf(correct),
      explanation,
    },
  };
}

const percentOf: Template = (seed) => {
  const rng = createRng(seed);
  const p = pick(rng, [5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]);
  const n = randInt(rng, 2, 60) * 50;
  // 50-multiples keep p% of n whole for even p; odd p uses 100-multiples.
  const base = p % 2 === 0 ? n : Math.ceil(n / 100) * 100;
  const value = (p * base) / 100;
  return assemble(
    `g:percent:${seed}`,
    "basic-operations",
    `What is ${p}% of ${plain(base)}?`,
    value,
    [value + base / 20, value - base / 20, value * 10, value + 10],
    plain,
    `${p}% means ${p}/100. ${p}/100 × ${plain(base)} = ${plain(value)}.`,
    seed,
    { p, n: base },
    "easy",
  );
};

const discount: Template = (seed) => {
  const rng = createRng(seed);
  const d = pick(rng, [10, 15, 20, 25, 30, 40]);
  const price = randInt(rng, 3, 60) * 100;
  const off = (price * d) / 100;
  const value = price - off;
  return assemble(
    `g:discount:${seed}`,
    "word-problems",
    `An item priced at ${peso(price)} is sold at a ${d}% discount. What is the sale price?`,
    value,
    [off, price - d, price + off, value - 100],
    peso,
    `The discount is ${d}% of ${peso(price)} = ${peso(off)}. Sale price = ${peso(price)} − ${peso(off)} = ${peso(value)}. Shortcut: ${100 - d}% of ${peso(price)}.`,
    seed,
    { price, d },
    "easy",
  );
};

const arithmeticSeq: Template = (seed) => {
  const rng = createRng(seed);
  const a = randInt(rng, 2, 40);
  const d = pick(rng, [3, 4, 6, 7, 8, 9, 11, 12, -3, -4, -5]);
  const terms = Array.from({ length: 5 }, (_, i) => a + i * d);
  const value = a + 5 * d;
  return assemble(
    `g:aseq:${seed}`,
    "number-sequence",
    `What number comes next? ${terms.join(", ")}, ___`,
    value,
    [value + d, value - d, value + 1, value - 1],
    String,
    `Each term ${d > 0 ? "increases" : "decreases"} by ${Math.abs(d)}. ${terms[4]} ${d > 0 ? "+" : "−"} ${Math.abs(d)} = ${value}.`,
    seed,
    { a, d },
    "easy",
  );
};

const geometricSeq: Template = (seed) => {
  const rng = createRng(seed);
  const a = randInt(rng, 1, 12);
  const r = pick(rng, [2, 3]);
  const terms = Array.from({ length: 5 }, (_, i) => a * r ** i);
  const value = a * r ** 5;
  const diff = terms[4] - terms[3];
  return assemble(
    `g:gseq:${seed}`,
    "number-sequence",
    `What number comes next? ${terms.join(", ")}, ___`,
    value,
    [terms[4] + diff, value + r, value - a, terms[4] * (r + 1)],
    plain,
    `Each term is multiplied by ${r}. ${plain(terms[4])} × ${r} = ${plain(value)}.`,
    seed,
    { a, r },
  );
};

// Pairs chosen so the combined time is a whole number of hours.
const WORK_PAIRS: [number, number][] = [
  [3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [6, 30], [8, 24], [12, 36], [15, 30],
];

const workRate: Template = (seed) => {
  const rng = createRng(seed);
  const [a, b] = pick(rng, WORK_PAIRS);
  const value = (a * b) / (a + b);
  return assemble(
    `g:work:${seed}`,
    "word-problems",
    `One clerk can encode a batch of records in ${a} hours; another can do the same batch in ${b} hours. Working together at these rates, how many hours will they take?`,
    value,
    [(a + b) / 2, a + b, b - a, value + 1],
    (n) => `${plain(n)} hours`,
    `Add the hourly rates: 1/${a} + 1/${b} = ${a + b}/${a * b} of the batch per hour. Time = ${a * b}/${a + b} = ${plain(value)} hours. (Averaging the times is a common trap.)`,
    seed,
    { a, b },
    "hard",
  );
};

const ratioShare: Template = (seed) => {
  const rng = createRng(seed);
  const [m, n] = pick(rng, [
    [2, 3], [3, 5], [4, 5], [5, 7], [3, 4], [2, 5], [5, 8], [7, 9],
  ] as [number, number][]);
  const unit = randInt(rng, 2, 40) * 500;
  const total = unit * (m + n);
  const value = unit * n;
  return assemble(
    `g:ratio:${seed}`,
    "word-problems",
    `${peso(total)} is divided between two offices in the ratio ${m} : ${n}. How much does the office with the larger share receive?`,
    value,
    [unit * m, total / 2, unit * (n + 1), total - unit],
    peso,
    `There are ${m} + ${n} = ${m + n} parts. One part = ${peso(total)} ÷ ${m + n} = ${peso(unit)}. Larger share = ${n} × ${peso(unit)} = ${peso(value)}.`,
    seed,
    { m, n, unit },
  );
};

const simpleInterest: Template = (seed) => {
  const rng = createRng(seed);
  const principal = randInt(rng, 2, 30) * 2000;
  const rate = pick(rng, [4, 5, 6, 8, 10, 12]);
  const months = pick(rng, [3, 6, 9, 12, 18, 24]);
  const value = (principal * rate * months) / 1200;
  return assemble(
    `g:interest:${seed}`,
    "word-problems",
    `What is the simple interest on ${peso(principal)} at ${rate}% per year for ${months} months?`,
    value,
    [(principal * rate) / 100, (principal * rate * months) / 100, value * 2, value + (principal * rate) / 1200],
    peso,
    `I = P × r × t = ${peso(principal)} × ${rate / 100} × ${months}/12 = ${peso(value)}. Convert months to years before multiplying.`,
    seed,
    { principal, rate, months },
  );
};

const missingAverage: Template = (seed) => {
  const rng = createRng(seed);
  const target = randInt(rng, 78, 92);
  const a = randInt(rng, 70, 98);
  const b = randInt(rng, 70, 98);
  const c = randInt(rng, 70, 98);
  let value = target * 4 - (a + b + c);
  // Keep the required score realistic (60–100); otherwise nudge the target.
  let t = target;
  while (value > 100 || value < 60) {
    t += value > 100 ? -1 : 1;
    value = t * 4 - (a + b + c);
  }
  return assemble(
    `g:average:${seed}`,
    "word-problems",
    `A reviewee scored ${a}, ${b} and ${c} on three practice tests. What score is needed on the fourth test for an average of ${t}?`,
    value,
    [t, Math.round((a + b + c) / 3), value + 4, value - 4],
    String,
    `An average of ${t} over 4 tests needs a total of ${t * 4}. The first three sum to ${a + b + c}, so the fourth must be ${t * 4} − ${a + b + c} = ${value}.`,
    seed,
    { a, b, c, t },
  );
};

export const templates = {
  percent: percentOf,
  discount,
  aseq: arithmeticSeq,
  gseq: geometricSeq,
  work: workRate,
  ratio: ratioShare,
  interest: simpleInterest,
  average: missingAverage,
} satisfies Record<string, Template>;

export type TemplateId = keyof typeof templates;
export const templateIds = Object.keys(templates) as TemplateId[];

export const isGeneratedId = (id: string) => id.startsWith("g:");

export function generateById(id: string): Generated | undefined {
  const [prefix, name, seedStr] = id.split(":");
  if (prefix !== "g" || !(name in templates)) return undefined;
  const seed = Number(seedStr);
  if (!Number.isInteger(seed) || seed < 0) return undefined;
  return templates[name as TemplateId](seed);
}

/** Produce `count` generated questions with unique prompts, deterministically from `seed`. */
export function generateSet(seed: number, count: number): Question[] {
  const rng = createRng(seed);
  const out: Question[] = [];
  const prompts = new Set<string>();
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    // Rotate through templates; on a duplicate prompt the next attempt moves to another template.
    const name = templateIds[guard % templateIds.length];
    guard++;
    const s = randInt(rng, 1, 2 ** 30);
    const q = templates[name](s).question;
    if (prompts.has(q.prompt)) continue;
    prompts.add(q.prompt);
    out.push(q);
  }
  return out;
}
