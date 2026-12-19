import { gcd, lcm, R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, frac, m, rfrac } from "../format";
import { defineTemplate } from "../types";

/** A numerator from 1 to d - 1 with no common factor with d, so the fraction is in lowest terms. */
function properNumerator(rng: { pick<T>(xs: readonly T[]): T }, d: number): number {
  const options: number[] = [];
  for (let n = 1; n < d; n++) if (gcd(n, d) === 1) options.push(n);
  return rng.pick(options);
}

/** "Write 12/18 in its simplest form." */
export const simplify = defineTemplate({
  key: "fractions.simplify",
  topic: "fractions",
  difficulty: 1,
  explanationStyle: "Find the highest common factor and divide the top and bottom by it.",
  params(rng) {
    const q = rng.int(3, 12);
    const options = [];
    for (let p = 1; p < q; p++) if (gcd(p, q) === 1) options.push(p);
    return { p: rng.pick(options), q, k: rng.int(2, 6) };
  },
  generate({ p, q, k }) {
    const answer: AnswerSpec = { kind: "numeric", value: R(p, q), accept: "simplest-fraction" };
    return {
      prompt: `Write ${m(frac(p * k, q * k))} in its simplest form.`,
      answer,
      workedSolution: [
        `The highest common factor of ${p * k} and ${q * k} is ${k}.`,
        `Divide the top and the bottom by ${k}: ${m(`${frac(p * k, q * k)} = ${frac(p, q)}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Work out 2/3 + 1/4." */
export const addSubtractUnlike = defineTemplate({
  key: "fractions.add-subtract-unlike",
  topic: "fractions",
  difficulty: 2,
  explanationStyle: "Make the denominators the same before adding or subtracting the numerators.",
  params(rng) {
    // Keep the common denominator Year 7 friendly (at most 40).
    let b: number;
    let d: number;
    do {
      b = rng.int(2, 10);
      d = rng.intExcept(2, 10, [b]);
    } while (lcm(b, d) > 40);
    const a = properNumerator(rng, b);
    const c = properNumerator(rng, d);
    // For subtraction, put the bigger fraction first so the answer is positive.
    const op = a * d === c * b ? "+" : rng.pick(["+", "-"]);
    if (op === "-" && a * d < c * b) return { a: c, b: d, c: a, d: b, op };
    return { a, b, c, d, op };
  },
  generate({ a, b, c, d, op }) {
    const L = lcm(b, d);
    const a2 = a * (L / b);
    const c2 = c * (L / d);
    const top = op === "+" ? a2 + c2 : a2 - c2;
    const value = R(top, L);
    const opTex = op === "+" ? "+" : "-";
    const answer: AnswerSpec = { kind: "numeric", value, accept: "fraction" };
    const steps = [
      `Find a common denominator. The lowest common multiple of ${b} and ${d} is ${L}.`,
      `${m(`${frac(a, b)} = ${frac(a2, L)}`)} and ${m(`${frac(c, d)} = ${frac(c2, L)}`)}.`,
      `${m(`${frac(a2, L)} ${opTex} ${frac(c2, L)} = ${frac(top, L)}`)}.`,
    ];
    if (value.d !== L) steps.push(`Simplify: ${m(`${frac(top, L)} = ${rfrac(value)}`)}.`);
    return {
      prompt: `Work out ${m(`${frac(a, b)} ${opTex} ${frac(c, d)}`)}. Give your answer as a fraction.`,
      answer,
      workedSolution: [...steps, answerStep(answer)],
    };
  },
});

/** "Work out 2/3 × 9/10" or "3/4 ÷ 1/2". */
export const multiplyDivide = defineTemplate({
  key: "fractions.multiply-divide",
  topic: "fractions",
  difficulty: 3,
  explanationStyle: "Multiply tops and bottoms. To divide, flip the second fraction and multiply.",
  params(rng) {
    const b = rng.int(2, 10);
    const d = rng.int(2, 10);
    return { a: properNumerator(rng, b), b, c: properNumerator(rng, d), d, op: rng.pick(["*", "/"]) };
  },
  generate({ a, b, c, d, op }) {
    const answerSpec = (v: ReturnType<typeof R>): AnswerSpec => ({ kind: "numeric", value: v, accept: "fraction" });
    if (op === "*") {
      const value = R(a * c, b * d);
      const answer = answerSpec(value);
      const steps = [
        `Multiply the tops: ${m(`${a} \\times ${c} = ${a * c}`)}.`,
        `Multiply the bottoms: ${m(`${b} \\times ${d} = ${b * d}`)}.`,
        `So the answer is ${m(frac(a * c, b * d))}.`,
      ];
      if (value.d !== b * d) steps.push(`Simplify: ${m(`${frac(a * c, b * d)} = ${rfrac(value)}`)}.`);
      return {
        prompt: `Work out ${m(`${frac(a, b)} \\times ${frac(c, d)}`)}. Give your answer as a fraction.`,
        answer,
        workedSolution: [...steps, answerStep(answer)],
      };
    }
    const value = R(a * d, b * c);
    const answer = answerSpec(value);
    const steps = [
      `Dividing by ${m(frac(c, d))} is the same as multiplying by ${m(frac(d, c))}.`,
      `${m(`${frac(a, b)} \\times ${frac(d, c)} = ${frac(a * d, b * c)}`)}.`,
    ];
    if (!(value.n === a * d && value.d === b * c)) steps.push(`Simplify: ${m(`${frac(a * d, b * c)} = ${rfrac(value)}`)}.`);
    return {
      prompt: `Work out ${m(`${frac(a, b)} \\div ${frac(c, d)}`)}. Give your answer as a fraction.`,
      answer,
      workedSolution: [...steps, answerStep(answer)],
    };
  },
});

const templates = [simplify, addSubtractUnlike, multiplyDivide];
export default templates;
