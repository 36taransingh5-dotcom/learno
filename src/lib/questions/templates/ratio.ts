import { gcd, R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m } from "../format";
import { defineTemplate } from "../types";

/** A pair of different numbers from 1 to max with no common factor, e.g. [3, 2]. */
function simplestPair(rng: { int(a: number, b: number): number }, max: number): [number, number] {
  while (true) {
    const a = rng.int(1, max);
    const b = rng.int(1, max);
    if (a !== b && gcd(a, b) === 1) return [a, b];
  }
}

/** "Simplify 12 : 8" */
export const simplify = defineTemplate({
  key: "ratio.simplify",
  topic: "ratio",
  difficulty: 1,
  explanationStyle: "Divide both parts by their highest common factor.",
  params(rng) {
    const [a, b] = simplestPair(rng, 9);
    return { a, b, k: rng.int(2, 8) };
  },
  generate({ a, b, k }) {
    const answer: AnswerSpec = { kind: "ratio", parts: [a, b] };
    return {
      prompt: `Simplify the ratio ${m(`${a * k} : ${b * k}`)}`,
      answer,
      workedSolution: [
        `The highest common factor of ${a * k} and ${b * k} is ${k}.`,
        `Divide both parts by ${k}: ${m(`${a * k} \\div ${k} = ${a}`)} and ${m(`${b * k} \\div ${k} = ${b}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Share 45 in the ratio 2 : 3. How much is the larger share?" */
export const share = defineTemplate({
  key: "ratio.share-in-ratio",
  topic: "ratio",
  difficulty: 2,
  explanationStyle: "Add the parts, find what one part is worth, then multiply.",
  params(rng) {
    const [a, b] = simplestPair(rng, 7);
    return { a, b, k: rng.int(2, 12), ask: rng.pick(["larger", "smaller"]) };
  },
  generate({ a, b, k, ask }) {
    const parts = a + b;
    const total = parts * k;
    const askedPart = ask === "larger" ? Math.max(a, b) : Math.min(a, b);
    const result = askedPart * k;
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return {
      prompt: `Share ${total} in the ratio ${m(`${a} : ${b}`)}. How much is the ${ask} share?`,
      answer,
      workedSolution: [
        `Total number of parts: ${m(`${a} + ${b} = ${parts}`)}.`,
        `One part is worth ${m(`${total} \\div ${parts} = ${k}`)}.`,
        `The ${ask} share is ${askedPart} parts: ${m(`${askedPart} \\times ${k} = ${result}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const NAMES = [
  ["Amir", "Bella"],
  ["Chloe", "Dev"],
  ["Ella", "Finn"],
  ["Grace", "Hassan"],
  ["Isla", "Jay"],
] as const;

/** "Amir and Bella share sweets in the ratio 3 : 5. Amir gets 12. How many does Bella get?" */
export const onePartKnown = defineTemplate({
  key: "ratio.one-share-known",
  topic: "ratio",
  difficulty: 3,
  explanationStyle: "Use the share you know to find what one part is worth.",
  params(rng) {
    const [a, b] = simplestPair(rng, 7);
    return {
      a,
      b,
      k: rng.int(2, 9),
      names: rng.int(0, NAMES.length - 1),
      ask: rng.pick(["other", "total"]),
    };
  },
  generate({ a, b, k, names, ask }) {
    const [first, second] = NAMES[names];
    const known = a * k;
    const result = ask === "other" ? b * k : (a + b) * k;
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    const question = ask === "other" ? `How many sweets does ${second} get?` : "How many sweets are there altogether?";
    const last =
      ask === "other"
        ? `${second} has ${b} parts: ${m(`${b} \\times ${k} = ${result}`)}.`
        : `There are ${m(`${a} + ${b} = ${a + b}`)} parts altogether: ${m(`${a + b} \\times ${k} = ${result}`)}.`;
    return {
      prompt: `${first} and ${second} share some sweets in the ratio ${m(`${a} : ${b}`)}. ${first} gets ${known} sweets. ${question}`,
      answer,
      workedSolution: [
        `${first} has ${a} part${a > 1 ? "s" : ""}, worth ${known} sweets.`,
        `One part is worth ${m(`${known} \\div ${a} = ${k}`)}.`,
        last,
        answerStep(answer),
      ],
    };
  },
});

const templates = [simplify, share, onePartKnown];
export default templates;
