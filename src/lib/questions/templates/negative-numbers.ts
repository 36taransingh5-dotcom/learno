import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn, mnb } from "../format";
import { defineTemplate } from "../types";

/** "Work out −4 + 9" / "3 − 8" / "−5 − 6" */
export const addSubtract = defineTemplate({
  key: "negatives.add-subtract",
  topic: "negative-numbers",
  difficulty: 1,
  explanationStyle: "Use a number line: adding moves right, subtracting moves left.",
  params(rng) {
    const form = rng.pick(["neg-plus", "pos-minus-bigger", "neg-minus"] as const);
    if (form === "neg-plus") return { a: -rng.int(1, 12), b: rng.int(1, 15), op: "+" };
    if (form === "pos-minus-bigger") {
      const a = rng.int(1, 12);
      return { a, b: rng.int(a + 1, 20), op: "-" };
    }
    return { a: -rng.int(1, 12), b: rng.int(1, 10), op: "-" };
  },
  generate({ a, b, op }) {
    const result = op === "+" ? a + b : a - b;
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return {
      prompt: `Work out ${m(`${mn(a)} ${op} ${mn(b)}`)}`,
      answer,
      workedSolution: [
        `Start at ${m(mn(a))} on a number line.`,
        op === "+" ? `Adding ${b} means move ${b} to the right.` : `Subtracting ${b} means move ${b} to the left.`,
        `You land on ${m(mn(result))}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Work out −6 × 4" / "−24 ÷ (−3)" */
export const multiplyDivide = defineTemplate({
  key: "negatives.multiply-divide",
  topic: "negative-numbers",
  difficulty: 2,
  explanationStyle: "Work out the size first, then the sign: same signs positive, different signs negative.",
  params(rng) {
    const x = rng.int(2, 12);
    const y = rng.int(2, 12);
    // At least one negative.
    const signs = rng.pick([[-1, 1], [1, -1], [-1, -1]] as const);
    return { x: x * signs[0], y: y * signs[1], op: rng.pick(["*", "/"]) };
  },
  generate({ x, y, op }) {
    // For division the question is (x*y) ÷ y = x, so the answer is always a whole number.
    const left = op === "*" ? x : x * y;
    const right = y;
    const result = op === "*" ? x * y : x;
    const opTex = op === "*" ? "\\times" : "\\div";
    const sizeLeft = Math.abs(left);
    const sizeRight = Math.abs(right);
    const sizeResult = Math.abs(result);
    const negatives = (left < 0 ? 1 : 0) + (right < 0 ? 1 : 0);
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return {
      prompt: `Work out ${m(`${mn(left)} ${opTex} ${mnb(right)}`)}`,
      answer,
      workedSolution: [
        `Ignore the signs first: ${m(`${sizeLeft} ${opTex} ${sizeRight} = ${sizeResult}`)}.`,
        negatives === 2
          ? "Both numbers are negative. Two negatives make a positive."
          : "One number is negative and one is positive, so the answer is negative.",
        answerStep(answer),
      ],
    };
  },
});

/** "Work out 7 − (−5)" / "−3 + (−8)" */
export const subtractNegative = defineTemplate({
  key: "negatives.subtract-negative",
  topic: "negative-numbers",
  difficulty: 3,
  explanationStyle: "Subtracting a negative is the same as adding; adding a negative is the same as subtracting.",
  params(rng) {
    return { a: rng.intExcept(-12, 12, [0]), b: rng.int(1, 12), op: rng.pick(["-", "+"]) };
  },
  generate({ a, b, op }) {
    const result = op === "-" ? a + b : a - b;
    const rewritten = op === "-" ? `${mn(a)} + ${b}` : `${mn(a)} - ${b}`;
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return {
      prompt: `Work out ${m(`${mn(a)} ${op} (${mn(-b)})`)}`,
      answer,
      workedSolution: [
        op === "-"
          ? "Subtracting a negative number is the same as adding."
          : "Adding a negative number is the same as subtracting.",
        `So ${m(`${mn(a)} ${op} (${mn(-b)}) = ${rewritten}`)}.`,
        `${m(`${rewritten} = ${mn(result)}`)}`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [addSubtract, multiplyDivide, subtractNegative];
export default templates;
