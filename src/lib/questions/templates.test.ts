/**
 * Wrong maths shown to a child is the one bug Learno cannot afford (PRD).
 * Every template is generated hundreds of times and its stored answer is compared with an
 * oracle that works the answer out a different way: usually by reading the question text itself.
 */
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer, formatAnswer, type AnswerSpec } from "../checker";
import { evaluateLinear } from "../math/linear";
import { gcd } from "../math/rational";
import { TOPICS } from "../topics";
import { answerStep } from "./format";
import { generateQuestion, getTemplate, TEMPLATES, type Params, type Question } from "./index";

const RUNS = 500;

// ---------- helpers to read questions back ----------

/** All $...$ segments in a string. */
function mathSegments(s: string): string[] {
  return [...s.matchAll(/\$([^$]+)\$/g)].map((x) => x[1]);
}

/** Turns our LaTeX arithmetic into JavaScript and evaluates it. Throws on anything unexpected. */
function evalTex(tex: string, vars: Record<string, number> = {}): number {
  let js = tex
    .replace(/\{,\}/g, "")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replace(/\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\^(\d)/g, "**$1")
    .replace(/(\d|\))\s*([a-z])/g, "$1*$2") // 3x -> 3*x
    .replace(/(\d|\))\s*\(/g, "$1*("); // 3(x) -> 3*(x)
  for (const [k, v] of Object.entries(vars)) js = js.replace(new RegExp(`\\b${k}\\b`, "g"), `(${v})`);
  if (!/^[\d\s+\-*/().]+$/.test(js)) throw new Error(`Cannot evaluate ${tex} -> ${js}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

function numbersIn(s: string): number[] {
  return [...s.replace(/(\d),(\d{3})/g, "$1$2").matchAll(/-?\d+(\.\d+)?/g)].map((x) => Number(x[0]));
}

function answerNumber(spec: AnswerSpec): number {
  if (spec.kind === "numeric" || spec.kind === "percent") return spec.value.toNumber();
  throw new Error(`Not a number answer: ${spec.kind}`);
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

// ---------- oracles: an independent answer for each template ----------

type Oracle = (q: Question, p: Params) => void;

/** "Work out $expr$": evaluate the expression shown to the pupil. */
const workOut: Oracle = (q) => {
  const [expr] = mathSegments(q.prompt);
  expect(close(evalTex(expr), answerNumber(q.answer)), `${q.prompt} => ${formatAnswer(q.answer)}`).toBe(true);
};

/** "Simplify/Expand $expr$": the answer must equal the prompt's expression for every value of the letters. */
const sameExpression: Oracle = (q) => {
  if (q.answer.kind !== "expression") throw new Error("expected expression");
  const [expr] = mathSegments(q.prompt);
  const letters = [...new Set(expr.match(/[a-z]/g) ?? [])];
  for (const trial of [1, 2, 3]) {
    const values = Object.fromEntries(letters.map((l, i) => [l, trial * 7 + i * 3 - 5]));
    expect(close(evalTex(expr, values), evaluateLinear(q.answer.value, values)), q.prompt).toBe(true);
  }
};

/** "Solve $lhs = rhs$": the answer must make both sides equal. */
const solves: Oracle = (q) => {
  const [equation] = mathSegments(q.prompt);
  const [lhs, rhs] = equation.split("=");
  const letter = (equation.replace(/\\[a-z]+/g, "").match(/[a-z]/) ?? [])[0]!;
  const x = answerNumber(q.answer);
  expect(close(evalTex(lhs, { [letter]: x }), evalTex(rhs, { [letter]: x })), `${q.prompt} with ${x}`).toBe(true);
};

const expectNumber = (q: Question, expected: number) =>
  expect(close(answerNumber(q.answer), expected), `${q.prompt} => ${formatAnswer(q.answer)}, expected ${expected}`).toBe(true);

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length / 2;
  return s.length % 2 ? s[Math.floor(mid)] : (s[mid - 1] + s[mid]) / 2;
};

const listAfterColon = (prompt: string) => numbersIn(prompt.slice(prompt.lastIndexOf(":") + 1));

const ORACLES: Record<string, Oracle> = {
  "place-value.digit-value": (q, p) => {
    const s = String(p.n);
    const digit = numbersIn(q.prompt)[0];
    expect(s.split("").filter((c) => Number(c) === digit)).toHaveLength(1); // the digit is unambiguous
    const masked = s.replace(/./g, (c) => (Number(c) === digit ? c : "0"));
    expectNumber(q, Number(masked));
  },
  "rounding.nearest-10-100-1000": (q) => {
    const [n, place] = numbersIn(q.prompt);
    expectNumber(q, Math.round(n / place) * place);
  },
  "rounding.decimal-places": (q) => {
    const [n, dp] = numbersIn(q.prompt);
    const factor = 10 ** dp;
    // Round half up on the decimal string's digits, avoiding float error at the halfway point.
    expectNumber(q, Math.round(Number((n * factor).toFixed(6))) / factor);
  },
  "negatives.add-subtract": workOut,
  "negatives.multiply-divide": workOut,
  "negatives.subtract-negative": workOut,
  "bidmas.multiply-before-add": workOut,
  "bidmas.brackets-first": workOut,
  "bidmas.powers": workOut,
  "fractions.simplify": (q) => {
    if (q.answer.kind !== "numeric") throw new Error();
    const [shown] = mathSegments(q.prompt);
    const [top, bottom] = numbersIn(shown);
    const g = gcd(top, bottom);
    expect(g).toBeGreaterThan(1); // there is something to simplify
    expect([q.answer.value.n, q.answer.value.d]).toEqual([top / g, bottom / g]);
  },
  "fractions.add-subtract-unlike": workOut,
  "fractions.multiply-divide": workOut,
  "decimals.add-subtract": workOut,
  "decimals.multiply-divide-by-10-100-1000": workOut,
  "decimals.multiply": workOut,
  "percentages.friendly-of-amount": (q) => {
    const [p, amount] = numbersIn(q.prompt);
    expectNumber(q, (p / 100) * amount);
  },
  "percentages.out-of-as-percentage": (q) => {
    const [part, total] = numbersIn(q.prompt);
    expectNumber(q, (part / total) * 100);
  },
  "percentages.increase-decrease": (q) => {
    const [amount, p] = numbersIn(q.prompt);
    const up = q.prompt.includes("goes up");
    expectNumber(q, amount * (up ? 1 + p / 100 : 1 - p / 100));
  },
  "ratio.simplify": (q) => {
    if (q.answer.kind !== "ratio") throw new Error();
    const [a, b] = numbersIn(q.prompt);
    const g = gcd(a, b);
    expect(g).toBeGreaterThan(1);
    expect(q.answer.parts).toEqual([a / g, b / g]);
  },
  "ratio.share-in-ratio": (q) => {
    const [total, a, b] = numbersIn(q.prompt);
    const share = (q.prompt.includes("larger") ? Math.max(a, b) : Math.min(a, b)) / (a + b);
    expectNumber(q, total * share);
  },
  "ratio.one-share-known": (q) => {
    const [a, b, known] = numbersIn(q.prompt);
    const onePart = known / a;
    expect(Number.isInteger(onePart)).toBe(true);
    expectNumber(q, q.prompt.includes("altogether") ? onePart * (a + b) : onePart * b);
  },
  "algebra.substitute": (q) => {
    const [expr, assignment] = mathSegments(q.prompt);
    const [letter, value] = assignment.split("=").map((s) => s.trim());
    expectNumber(q, evalTex(expr, { [letter]: Number(value) }));
  },
  "algebra.collect-like-terms": sameExpression,
  "algebra.expand-brackets": sameExpression,
  "equations.one-step": solves,
  "equations.two-step": solves,
  "equations.brackets-or-both-sides": solves,
  "shapes.rectangle-perimeter-area": (q) => {
    const [l, w] = numbersIn(q.prompt);
    expectNumber(q, q.prompt.includes("area") ? l * w : 2 * l + 2 * w);
  },
  "shapes.triangle-parallelogram-area": (q) => {
    const [b, h] = numbersIn(q.prompt);
    expectNumber(q, q.prompt.includes("triangle") ? 0.5 * b * h : b * h);
  },
  "shapes.missing-side": (q) => {
    const ns = numbersIn(q.prompt);
    if (q.prompt.startsWith("A square")) {
      expectNumber(q, (ns[0] / 4) ** 2);
    } else if (q.prompt.includes("area of")) {
      const [area, w] = ns;
      expectNumber(q, 2 * (area / w + w));
    } else {
      const [perimeter, l] = ns;
      expectNumber(q, perimeter / 2 - l);
    }
  },
  "angles.straight-line-right-angle": (q) => {
    const [a] = numbersIn(q.prompt);
    expectNumber(q, (q.prompt.includes("straight line") ? 180 : 90) - a);
  },
  "angles.triangle-around-point": (q) => {
    const ns = numbersIn(q.prompt).filter((n) => n > 4); // drop "Four"/"Three" style counts if any
    const known = q.prompt.includes("triangle") ? ns : ns.slice(-3);
    expectNumber(q, (q.prompt.includes("triangle") ? 180 : 360) - known.reduce((s, x) => s + x, 0));
  },
  "angles.isosceles-triangle": (q) => {
    const [angle] = numbersIn(q.prompt);
    expectNumber(q, q.prompt.includes("between the two equal sides") ? (180 - angle) / 2 : 180 - 2 * angle);
  },
  "averages.median-mode": (q) => {
    const xs = listAfterColon(q.prompt);
    if (q.prompt.includes("median")) {
      expect(xs.length % 2).toBe(1);
      expectNumber(q, median(xs));
    } else {
      const counts = xs.map((x) => xs.filter((y) => y === x).length);
      const max = Math.max(...counts);
      const modes = [...new Set(xs.filter((_, i) => counts[i] === max))];
      expect(modes).toHaveLength(1); // exactly one mode
      expectNumber(q, modes[0]);
    }
  },
  "averages.mean": (q) => {
    const xs = listAfterColon(q.prompt);
    expectNumber(q, xs.reduce((s, x) => s + x, 0) / xs.length);
  },
  "averages.missing-value-even-median": (q) => {
    if (q.prompt.startsWith("Find the median")) {
      const xs = listAfterColon(q.prompt);
      expect(xs.length % 2).toBe(0);
      expectNumber(q, median(xs));
    } else {
      const [count, mean, ...known] = numbersIn(q.prompt);
      expect(known).toHaveLength(count - 1);
      expectNumber(q, count * mean - known.reduce((s, x) => s + x, 0));
    }
  },
};

// ---------- tests ----------

describe("template registry", () => {
  it("has unique keys", () => {
    const keys = TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("has one template at each difficulty 1 to 3 for all 12 topics", () => {
    for (const topic of TOPICS) {
      const ds = TEMPLATES.filter((t) => t.topic === topic.slug).map((t) => t.difficulty).sort();
      expect(ds, topic.slug).toEqual([1, 2, 3]);
    }
    expect(TEMPLATES).toHaveLength(36);
  });
  it("has an oracle for every template", () => {
    expect(Object.keys(ORACLES).sort()).toEqual(TEMPLATES.map((t) => t.key).sort());
  });
});

describe.each(TEMPLATES.map((t) => [t.key, t] as const))("%s", (key, template) => {
  const questions = Array.from({ length: RUNS }, (_, seed) => generateQuestion(template, seed + 1));

  it("gives the correct answer every time (independent oracle)", () => {
    for (const q of questions) ORACLES[key](q, q.params);
  });

  it("accepts its own displayed answer", () => {
    for (const q of questions) {
      expect(checkAnswer(q.answer, formatAnswer(q.answer)).status, q.prompt).toBe("correct");
    }
  });

  it("is pure: the same params rebuild the same question, even after JSON storage", () => {
    for (const q of questions.slice(0, 50)) {
      const stored = JSON.parse(JSON.stringify(q.params)) as Params;
      const rebuilt = getTemplate(key).generate(stored);
      expect(rebuilt.prompt).toBe(q.prompt);
      expect(formatAnswer(rebuilt.answer)).toBe(formatAnswer(q.answer));
      expect(rebuilt.workedSolution).toEqual(q.workedSolution);
    }
  });

  it("has a short worked solution ending in the answer", () => {
    for (const q of questions) {
      expect(q.workedSolution.length).toBeGreaterThanOrEqual(2);
      expect(q.workedSolution.length).toBeLessThanOrEqual(5);
      expect(q.workedSolution.at(-1)).toBe(answerStep(q.answer));
    }
  });

  it("only shows tidy text and maths", () => {
    for (const q of questions) {
      for (const text of [q.prompt, ...q.workedSolution]) {
        expect(text, text).not.toMatch(/undefined|NaN|Infinity|\[object|null/);
        expect((text.match(/\$/g) ?? []).length % 2, text).toBe(0);
        expect(text, text).not.toMatch(/[+\-−] -|--|\+ \+/); // "+ -3" should be "+ (-3)" or "- 3"
        for (const seg of mathSegments(text)) {
          expect(seg, seg).not.toMatch(/(?<![\d.{])1[a-z]/); // "1x" should be "x"
          expect(() => katex.renderToString(seg, { throwOnError: true }), seg).not.toThrow();
        }
      }
    }
  });

  it("keeps numbers Year 7 friendly", () => {
    for (const q of questions) {
      const a = q.answer;
      if (a.kind === "numeric" || a.kind === "percent") {
        expect(Math.abs(a.value.toNumber()), q.prompt).toBeLessThanOrEqual(1000000);
        // At most 4 decimal places, or a fraction with a small denominator.
        const isFraction = a.kind === "numeric" && (a.accept === "fraction" || a.accept === "simplest-fraction");
        if (isFraction || !a.value.isTerminating()) expect(a.value.d, q.prompt).toBeLessThanOrEqual(100);
        else expect(10000 % a.value.d, q.prompt).toBe(0);
      }
      if (a.kind === "ratio") a.parts.forEach((p) => expect(p).toBeGreaterThan(0));
      for (const n of numbersIn(q.prompt)) expect(Math.abs(n), q.prompt).toBeLessThanOrEqual(1000000);
    }
  });

  it("varies from question to question", () => {
    expect(new Set(questions.slice(0, 200).map((q) => q.prompt)).size).toBeGreaterThanOrEqual(20);
  });
});
