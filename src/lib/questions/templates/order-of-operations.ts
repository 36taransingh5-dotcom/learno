import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m } from "../format";
import { defineTemplate } from "../types";

const num = (value: number): AnswerSpec => ({ kind: "numeric", value: R(value), accept: "any" });

/** "Work out 5 + 3 × 4" */
export const multiplyBeforeAdd = defineTemplate({
  key: "bidmas.multiply-before-add",
  topic: "order-of-operations",
  difficulty: 1,
  explanationStyle: "BIDMAS: multiply before you add or subtract.",
  params(rng) {
    const form = rng.pick(["a+bc", "ab+c", "a-bc"] as const);
    const b = rng.int(2, 9);
    const c = rng.int(2, 9);
    const a = form === "a-bc" ? b * c + rng.int(1, 20) : rng.int(1, 20);
    return { form, a, b, c };
  },
  generate({ form, a, b, c }) {
    let prompt: string;
    let steps: string[];
    let result: number;
    if (form === "a+bc") {
      result = a + b * c;
      prompt = `${a} + ${b} \\times ${c}`;
      steps = [`${b} \\times ${c} = ${b * c}`, `${a} + ${b * c} = ${result}`];
    } else if (form === "ab+c") {
      result = a * b + c;
      prompt = `${a} \\times ${b} + ${c}`;
      steps = [`${a} \\times ${b} = ${a * b}`, `${a * b} + ${c} = ${result}`];
    } else {
      result = a - b * c;
      prompt = `${a} - ${b} \\times ${c}`;
      steps = [`${b} \\times ${c} = ${b * c}`, `${a} - ${b * c} = ${result}`];
    }
    const answer = num(result);
    return {
      prompt: `Work out ${m(prompt)}`,
      answer,
      workedSolution: [
        "Multiply before you add or subtract.",
        `First: ${m(steps[0])}.`,
        `Then: ${m(steps[1])}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Work out (4 + 3) × 5" */
export const bracketsFirst = defineTemplate({
  key: "bidmas.brackets-first",
  topic: "order-of-operations",
  difficulty: 2,
  explanationStyle: "BIDMAS: always work out the brackets first.",
  params(rng) {
    const form = rng.pick(["(a+b)c", "a(b-c)", "(a-b)/c"] as const);
    if (form === "(a+b)c") return { form, a: rng.int(1, 12), b: rng.int(1, 12), c: rng.int(2, 9) };
    if (form === "a(b-c)") {
      const c = rng.int(1, 10);
      return { form, a: rng.int(2, 9), b: c + rng.int(1, 9), c };
    }
    // (a - b) ÷ c with an exact answer.
    const c = rng.int(2, 9);
    const b = rng.int(1, 10);
    return { form, a: c * rng.int(2, 9) + b, b, c };
  },
  generate({ form, a, b, c }) {
    let prompt: string;
    let inner: string;
    let outer: string;
    let result: number;
    if (form === "(a+b)c") {
      result = (a + b) * c;
      prompt = `(${a} + ${b}) \\times ${c}`;
      inner = `${a} + ${b} = ${a + b}`;
      outer = `${a + b} \\times ${c} = ${result}`;
    } else if (form === "a(b-c)") {
      result = a * (b - c);
      prompt = `${a} \\times (${b} - ${c})`;
      inner = `${b} - ${c} = ${b - c}`;
      outer = `${a} \\times ${b - c} = ${result}`;
    } else {
      result = (a - b) / c;
      prompt = `(${a} - ${b}) \\div ${c}`;
      inner = `${a} - ${b} = ${a - b}`;
      outer = `${a - b} \\div ${c} = ${result}`;
    }
    const answer = num(result);
    return {
      prompt: `Work out ${m(prompt)}`,
      answer,
      workedSolution: [`Brackets first: ${m(inner)}.`, `Then: ${m(outer)}.`, answerStep(answer)],
    };
  },
});

/** "Work out 6 + 3² × 2" */
export const powersFirst = defineTemplate({
  key: "bidmas.powers",
  topic: "order-of-operations",
  difficulty: 3,
  explanationStyle: "BIDMAS: brackets, then indices (powers), then multiply or divide, then add or subtract.",
  params(rng) {
    const form = rng.pick(["a+b2c", "a2-bc", "(a+b)2/c"] as const);
    if (form === "a+b2c") return { form, a: rng.int(1, 20), b: rng.int(2, 5), c: rng.int(2, 5) };
    if (form === "a2-bc") {
      const b = rng.int(2, 6);
      const c = rng.int(2, 6);
      const minA = Math.floor(Math.sqrt(b * c)) + 1;
      return { form, a: rng.int(minA, Math.max(minA, 10)), b, c };
    }
    const s = rng.int(4, 10);
    const divisors = [];
    for (let d = 2; d <= s; d++) if ((s * s) % d === 0) divisors.push(d);
    const a = rng.int(1, s - 1);
    return { form, a, b: s - a, c: rng.pick(divisors) };
  },
  generate({ form, a, b, c }) {
    let prompt: string;
    let steps: string[];
    let result: number;
    if (form === "a+b2c") {
      result = a + b * b * c;
      prompt = `${a} + ${b}^2 \\times ${c}`;
      steps = [
        `Powers first: ${m(`${b}^2 = ${b * b}`)}.`,
        `Then multiply: ${m(`${b * b} \\times ${c} = ${b * b * c}`)}.`,
        `Then add: ${m(`${a} + ${b * b * c} = ${result}`)}.`,
      ];
    } else if (form === "a2-bc") {
      result = a * a - b * c;
      prompt = `${a}^2 - ${b} \\times ${c}`;
      steps = [
        `Powers first: ${m(`${a}^2 = ${a * a}`)}.`,
        `Then multiply: ${m(`${b} \\times ${c} = ${b * c}`)}.`,
        `Then subtract: ${m(`${a * a} - ${b * c} = ${result}`)}.`,
      ];
    } else {
      const s = a + b;
      result = (s * s) / c;
      prompt = `(${a} + ${b})^2 \\div ${c}`;
      steps = [
        `Brackets first: ${m(`${a} + ${b} = ${s}`)}.`,
        `Then the power: ${m(`${s}^2 = ${s * s}`)}.`,
        `Then divide: ${m(`${s * s} \\div ${c} = ${result}`)}.`,
      ];
    }
    const answer = num(result);
    return { prompt: `Work out ${m(prompt)}`, answer, workedSolution: [...steps, answerStep(answer)] };
  },
});

const templates = [multiplyBeforeAdd, bracketsFirst, powersFirst];
export default templates;
