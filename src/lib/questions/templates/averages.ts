import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn } from "../format";
import { defineTemplate } from "../types";

/** Lists are stored as "4,9,2" so params stay JSON-simple. */
const parseList = (s: string) => s.split(",").map(Number);
const showList = (xs: number[]) => xs.join(", ");

/** "Find the median of 7, 3, 9, 4, 12." or "Find the mode of ..." */
export const medianMode = defineTemplate({
  key: "averages.median-mode",
  topic: "averages",
  difficulty: 1,
  explanationStyle: "Median: put the numbers in order and find the middle. Mode: the most common number.",
  params(rng) {
    const form = rng.pick(["median", "mode"]);
    if (form === "median") {
      const count = rng.pick([5, 7]);
      return { form, list: Array.from({ length: count }, () => rng.int(1, 30)).join(",") };
    }
    // Mode: one value appears 3 times, others at most once.
    const mode = rng.int(1, 20);
    const others = rng.shuffle(Array.from({ length: 20 }, (_, i) => i + 1).filter((v) => v !== mode)).slice(0, rng.int(3, 5));
    return { form, list: rng.shuffle([mode, mode, mode, ...others]).join(",") };
  },
  generate({ form, list }) {
    const xs = parseList(list);
    const sorted = [...xs].sort((a, b) => a - b);
    if (form === "median") {
      const middle = sorted[(sorted.length - 1) / 2];
      const answer: AnswerSpec = { kind: "numeric", value: R(middle), accept: "any" };
      return {
        prompt: `Find the median of these numbers: ${showList(xs)}`,
        answer,
        workedSolution: [
          `Put them in order: ${showList(sorted)}.`,
          `There are ${xs.length} numbers, so the middle one is number ${(xs.length + 1) / 2}.`,
          `The middle number is ${middle}.`,
          answerStep(answer),
        ],
      };
    }
    const counts = new Map<number, number>();
    xs.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
    const mode = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const answer: AnswerSpec = { kind: "numeric", value: R(mode), accept: "any" };
    return {
      prompt: `Find the mode of these numbers: ${showList(xs)}`,
      answer,
      workedSolution: [
        "The mode is the number that appears most often.",
        `Put them in order to spot repeats: ${showList(sorted)}.`,
        `${mode} appears ${counts.get(mode)} times, more than any other number.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Find the mean of 4, 8, 6, 10." (always a whole number) */
export const mean = defineTemplate({
  key: "averages.mean",
  topic: "averages",
  difficulty: 2,
  explanationStyle: "Add all the numbers up, then divide by how many there are.",
  params(rng) {
    while (true) {
      const count = rng.int(4, 6);
      const target = rng.int(4, 15);
      const xs = Array.from({ length: count - 1 }, () => rng.int(1, 20));
      const last = target * count - xs.reduce((s, x) => s + x, 0);
      if (last >= 1 && last <= 20) return { list: rng.shuffle([...xs, last]).join(",") };
    }
  },
  generate({ list }) {
    const xs = parseList(list);
    const sum = xs.reduce((s, x) => s + x, 0);
    const result = sum / xs.length;
    const answer: AnswerSpec = { kind: "numeric", value: R(sum, xs.length), accept: "any" };
    return {
      prompt: `Find the mean of these numbers: ${showList(xs)}`,
      answer,
      workedSolution: [
        `Add them up: ${m(`${xs.join(" + ")} = ${sum}`)}.`,
        `There are ${xs.length} numbers, so divide by ${xs.length}: ${m(`${sum} \\div ${xs.length} = ${result}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** Missing value from a mean, or the median of an even-sized list. */
export const missingOrEvenMedian = defineTemplate({
  key: "averages.missing-value-even-median",
  topic: "averages",
  difficulty: 3,
  explanationStyle: "Mean times count gives the total. For an even list, the median is halfway between the middle two.",
  params(rng) {
    const form = rng.pick(["missing", "even-median"]);
    if (form === "missing") {
      while (true) {
        const count = rng.int(4, 5);
        const target = rng.int(5, 12);
        const known = Array.from({ length: count - 1 }, () => rng.int(1, 20));
        const missing = target * count - known.reduce((s, x) => s + x, 0);
        if (missing >= 1 && missing <= 25) return { form, list: known.join(","), target };
      }
    }
    const count = rng.pick([4, 6]);
    return { form, list: Array.from({ length: count }, () => rng.int(1, 30)).join(","), target: 0 };
  },
  generate({ form, list, target }) {
    const xs = parseList(list);
    if (form === "missing") {
      const count = xs.length + 1;
      const total = target * count;
      const knownSum = xs.reduce((s, x) => s + x, 0);
      const missing = total - knownSum;
      const answer: AnswerSpec = { kind: "numeric", value: R(missing), accept: "any" };
      return {
        prompt: `The mean of ${count} numbers is ${target}. ${xs.length === 3 ? "Three" : "Four"} of the numbers are ${showList(xs)}. What is the missing number?`,
        answer,
        workedSolution: [
          `The total of all ${count} numbers is ${m(`${target} \\times ${count} = ${total}`)}.`,
          `The numbers you know add up to ${m(`${xs.join(" + ")} = ${knownSum}`)}.`,
          `The missing number is ${m(`${total} - ${knownSum} = ${missing}`)}.`,
          answerStep(answer),
        ],
      };
    }
    const sorted = [...xs].sort((a, b) => a - b);
    const lo = sorted[sorted.length / 2 - 1];
    const hi = sorted[sorted.length / 2];
    const median = R(lo + hi, 2);
    const answer: AnswerSpec = { kind: "numeric", value: median, accept: "decimal" };
    return {
      prompt: `Find the median of these numbers: ${showList(xs)}`,
      answer,
      workedSolution: [
        `Put them in order: ${showList(sorted)}.`,
        `There are ${xs.length} numbers, so there are two middle numbers: ${lo} and ${hi}.`,
        lo === hi
          ? `Both middle numbers are ${lo}, so the median is ${lo}.`
          : `The median is halfway between them: ${m(`(${lo} + ${hi}) \\div 2 = ${mn(median)}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [medianMode, mean, missingOrEvenMedian];
export default templates;
