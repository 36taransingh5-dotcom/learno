import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m } from "../format";
import { defineTemplate } from "../types";

const LETTERS = ["x", "y", "n", "a"];
const intAnswer = (v: number): AnswerSpec => ({ kind: "numeric", value: R(v), accept: "any" });

/** "Solve x + 7 = 15" / "4x = 28" / "x/3 = 5" */
export const oneStep = defineTemplate({
  key: "equations.one-step",
  topic: "simple-equations",
  difficulty: 1,
  explanationStyle: "Do the opposite operation to both sides to get the letter on its own.",
  params(rng) {
    const form = rng.pick(["x+a", "x-a", "ax", "x/a"]);
    const a = rng.int(2, 12);
    // Keep every number positive at this level: for x - a, x is bigger than a.
    const x = form === "x-a" ? a + rng.int(1, 15) : rng.int(2, 20);
    return { form, x, a, letter: rng.pick(LETTERS) };
  },
  generate({ form, x, a, letter: l }) {
    let equation: string;
    let step: string;
    let check: string;
    if (form === "x+a") {
      equation = `${l} + ${a} = ${x + a}`;
      step = `Subtract ${a} from both sides: ${m(`${l} = ${x + a} - ${a}`)}.`;
      check = `${x} + ${a} = ${x + a}`;
    } else if (form === "x-a") {
      equation = `${l} - ${a} = ${x - a}`;
      step = `Add ${a} to both sides: ${m(`${l} = ${x - a} + ${a}`)}.`;
      check = `${x} - ${a} = ${x - a}`;
    } else if (form === "ax") {
      equation = `${a}${l} = ${a * x}`;
      step = `Divide both sides by ${a}: ${m(`${l} = ${a * x} \\div ${a}`)}.`;
      check = `${a} \\times ${x} = ${a * x}`;
    } else {
      equation = `\\frac{${l}}{${a}} = ${x}`;
      step = `Multiply both sides by ${a}: ${m(`${l} = ${x} \\times ${a}`)}.`;
      check = `${x * a} \\div ${a} = ${x}`;
    }
    const solution = form === "x/a" ? x * a : x;
    const answer = intAnswer(solution);
    return {
      prompt: `Solve ${m(equation)}`,
      answer,
      workedSolution: [step, `So ${m(`${l} = ${solution}`)}.`, `Check: ${m(check)}.`, answerStep(answer)],
    };
  },
});

/** "Solve 3x + 4 = 19" */
export const twoStep = defineTemplate({
  key: "equations.two-step",
  topic: "simple-equations",
  difficulty: 2,
  explanationStyle: "Undo the adding or subtracting first, then undo the multiplying.",
  params(rng) {
    return { a: rng.int(2, 9), x: rng.int(1, 12), b: rng.int(1, 20), op: rng.pick(["+", "-"]), letter: rng.pick(LETTERS) };
  },
  generate({ a, x, b, op, letter: l }) {
    const c = op === "+" ? a * x + b : a * x - b;
    const answer = intAnswer(x);
    return {
      prompt: `Solve ${m(`${a}${l} ${op} ${b} = ${c}`)}`,
      answer,
      workedSolution: [
        op === "+"
          ? `Subtract ${b} from both sides: ${m(`${a}${l} = ${c} - ${b} = ${a * x}`)}.`
          : `Add ${b} to both sides: ${m(`${a}${l} = ${c} + ${b} = ${a * x}`)}.`,
        `Divide both sides by ${a}: ${m(`${l} = ${a * x} \\div ${a} = ${x}`)}.`,
        `Check: ${m(`${a} \\times ${x} ${op} ${b} = ${c}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Solve 4(x + 3) = 32" / "5x + 3 = 2x + 15" */
export const bracketsOrBothSides = defineTemplate({
  key: "equations.brackets-or-both-sides",
  topic: "simple-equations",
  difficulty: 3,
  explanationStyle: "Expand brackets or move the letter terms to one side, then solve as normal.",
  params(rng) {
    const form = rng.pick(["a(x+b)", "both-sides"]);
    const x = rng.int(1, 10);
    if (form === "a(x+b)") return { form, x, a: rng.int(2, 9), b: rng.int(1, 9), c: 0, letter: rng.pick(LETTERS) };
    const c = rng.int(1, 6);
    return { form, x, a: c + rng.int(1, 5), b: rng.int(1, 15), c, letter: rng.pick(LETTERS) };
  },
  generate({ form, x, a, b, c, letter: l }) {
    const answer = intAnswer(x);
    if (form === "a(x+b)") {
      const rhs = a * (x + b);
      return {
        prompt: `Solve ${m(`${a}(${l} + ${b}) = ${rhs}`)}`,
        answer,
        workedSolution: [
          `Divide both sides by ${a}: ${m(`${l} + ${b} = ${rhs} \\div ${a} = ${x + b}`)}.`,
          `Subtract ${b} from both sides: ${m(`${l} = ${x + b} - ${b} = ${x}`)}.`,
          `Check: ${m(`${a} \\times (${x} + ${b}) = ${a} \\times ${x + b} = ${rhs}`)}.`,
          answerStep(answer),
        ],
      };
    }
    // a·x + b = c·x + d, with a > c.
    const d = (a - c) * x + b;
    const left = `${a}${l} + ${b}`;
    const right = `${c === 1 ? "" : c}${l} + ${d}`;
    const diff = a - c;
    return {
      prompt: `Solve ${m(`${left} = ${right}`)}`,
      answer,
      workedSolution: [
        `Subtract ${m(`${c === 1 ? "" : c}${l}`)} from both sides: ${m(`${diff === 1 ? "" : diff}${l} + ${b} = ${d}`)}.`,
        `Subtract ${b} from both sides: ${m(`${diff === 1 ? "" : diff}${l} = ${d - b}`)}.`,
        diff === 1 ? `So ${m(`${l} = ${x}`)}.` : `Divide both sides by ${diff}: ${m(`${l} = ${d - b} \\div ${diff} = ${x}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [oneStep, twoStep, bracketsOrBothSides];
export default templates;
