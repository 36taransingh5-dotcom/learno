import { linear } from "../../math/linear";
import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, joinTerms, m, term } from "../format";
import { defineTemplate } from "../types";

const LETTERS = ["a", "b", "n", "t", "x", "y"];

/** "Find the value of 3a + 4 when a = 5." */
export const substitute = defineTemplate({
  key: "algebra.substitute",
  topic: "algebraic-notation",
  difficulty: 1,
  explanationStyle: "Replace the letter with its number, then use BIDMAS.",
  params(rng) {
    const form = rng.pick(["pa+q", "pa-q", "p(a+q)"] as const);
    const p = rng.int(2, 9);
    const value = rng.int(2, 10);
    const q = form === "pa-q" ? rng.int(1, p * value - 1) : rng.int(1, 12);
    return { form, p, q, value, letter: rng.pick(LETTERS) };
  },
  generate({ form, p, q, value, letter }) {
    let expr: string;
    let sub: string;
    let steps: string[];
    let result: number;
    if (form === "pa+q") {
      result = p * value + q;
      expr = `${p}${letter} + ${q}`;
      sub = `${p} \\times ${value} + ${q}`;
      steps = [`${p} \\times ${value} = ${p * value}`, `${p * value} + ${q} = ${result}`];
    } else if (form === "pa-q") {
      result = p * value - q;
      expr = `${p}${letter} - ${q}`;
      sub = `${p} \\times ${value} - ${q}`;
      steps = [`${p} \\times ${value} = ${p * value}`, `${p * value} - ${q} = ${result}`];
    } else {
      result = p * (value + q);
      expr = `${p}(${letter} + ${q})`;
      sub = `${p} \\times (${value} + ${q})`;
      steps = [`${value} + ${q} = ${value + q}`, `${p} \\times ${value + q} = ${result}`];
    }
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return {
      prompt: `Find the value of ${m(expr)} when ${m(`${letter} = ${value}`)}.`,
      answer,
      workedSolution: [
        `Replace ${m(letter)} with ${value}: ${m(sub)}.`,
        `${m(steps[0])}`,
        `${m(steps[1])}`,
        answerStep(answer),
      ],
    };
  },
});

const PAIRS = [
  ["x", "y"],
  ["a", "b"],
  ["m", "n"],
  ["p", "q"],
] as const;

/** "Simplify 5x + 3y − 2x + y" */
export const collectLikeTerms = defineTemplate({
  key: "algebra.collect-like-terms",
  topic: "algebraic-notation",
  difficulty: 2,
  explanationStyle: "Group the terms with the same letter, then add or subtract their numbers.",
  params(rng) {
    // Four terms: two of each letter. Final x coefficient positive, final y non-zero.
    while (true) {
      const x1 = rng.int(2, 9);
      const x2 = rng.intExcept(-6, 6, [0]);
      const y1 = rng.int(1, 9);
      const y2 = rng.intExcept(-6, 6, [0]);
      if (x1 + x2 <= 0 || y1 + y2 === 0) continue;
      return { x1, x2, y1, y2, pair: rng.int(0, PAIRS.length - 1), order: rng.pick(["xyxy", "xxyy", "xyyx"]) };
    }
  },
  generate({ x1, x2, y1, y2, pair, order }) {
    const [u, v] = PAIRS[pair];
    const t = { x1: { coef: x1, letter: u }, x2: { coef: x2, letter: u }, y1: { coef: y1, letter: v }, y2: { coef: y2, letter: v } };
    const sequence =
      order === "xyxy" ? [t.x1, t.y1, t.x2, t.y2] : order === "xxyy" ? [t.x1, t.x2, t.y1, t.y2] : [t.x1, t.y1, t.y2, t.x2];
    const xs = x1 + x2;
    const ys = y1 + y2;
    const answer: AnswerSpec = { kind: "expression", value: linear({ [u]: xs, [v]: ys }), requireSimplified: true };
    return {
      prompt: `Simplify ${m(joinTerms(sequence))}`,
      answer,
      workedSolution: [
        `Collect the ${m(u)} terms: ${m(`${joinTerms([t.x1, t.x2])} = ${term(xs, u)}`)}.`,
        `Collect the ${m(v)} terms: ${m(`${joinTerms([t.y1, t.y2])} = ${term(ys, v)}`)}.`,
        `Put them together: ${m(joinTerms([{ coef: xs, letter: u }, { coef: ys, letter: v }]))}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Expand 3(2x + 5)" / "Expand and simplify 2(x + 4) + 3x" */
export const expandBrackets = defineTemplate({
  key: "algebra.expand-brackets",
  topic: "algebraic-notation",
  difficulty: 3,
  explanationStyle: "Multiply everything inside the bracket by the number outside.",
  params(rng) {
    const form = rng.pick(["a(bx+c)", "a(bx-c)", "a(x+c)+dx"] as const);
    return { form, a: rng.int(2, 9), b: rng.int(1, 6), c: rng.int(1, 9), d: rng.int(1, 9), letter: rng.pick(["x", "y", "a", "n"]) };
  },
  generate({ form, a, b, c, d, letter }) {
    if (form === "a(x+c)+dx") {
      const answer: AnswerSpec = { kind: "expression", value: linear({ [letter]: a + d, "": a * c }), requireSimplified: true };
      return {
        prompt: `Expand and simplify ${m(`${a}(${letter} + ${c}) + ${term(d, letter)}`)}`,
        answer,
        workedSolution: [
          `Multiply each term in the bracket by ${a}: ${m(`${a}(${letter} + ${c}) = ${a}${letter} + ${a * c}`)}.`,
          `Now you have ${m(`${a}${letter} + ${a * c} + ${term(d, letter)}`)}.`,
          `Collect the ${m(letter)} terms: ${m(`${a}${letter} + ${term(d, letter)} = ${a + d}${letter}`)}.`,
          answerStep(answer),
        ],
      };
    }
    const sign = form === "a(bx+c)" ? 1 : -1;
    const opTex = sign === 1 ? "+" : "-";
    const answer: AnswerSpec = { kind: "expression", value: linear({ [letter]: a * b, "": sign * a * c }), requireSimplified: true };
    return {
      prompt: `Expand ${m(`${a}(${term(b, letter)} ${opTex} ${c})`)}`,
      answer,
      workedSolution: [
        `Multiply ${m(term(b, letter))} by ${a}: ${m(`${a} \\times ${term(b, letter)} = ${term(a * b, letter)}`)}.`,
        `Multiply ${c} by ${a}: ${m(`${a} \\times ${c} = ${a * c}`)}.`,
        `Keep the sign: ${m(`${term(a * b, letter)} ${opTex} ${a * c}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [substitute, collectLikeTerms, expandBrackets];
export default templates;
