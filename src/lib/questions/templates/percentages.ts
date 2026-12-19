import { gcd, R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn, tn } from "../format";
import { defineTemplate } from "../types";

/** How to find each friendly percentage, as a short method. */
const FRIENDLY: Record<number, { how: string; divide?: number; times?: number; via?: number }> = {
  50: { how: "50% is half, so divide by 2.", divide: 2 },
  25: { how: "25% is a quarter, so divide by 4.", divide: 4 },
  10: { how: "10% is a tenth, so divide by 10.", divide: 10 },
  20: { how: "Find 10% by dividing by 10, then double it.", via: 10, times: 2 },
  5: { how: "Find 10% by dividing by 10, then halve it.", via: 10 },
  75: { how: "Find 25% by dividing by 4, then multiply by 3.", via: 25, times: 3 },
  1: { how: "1% is a hundredth, so divide by 100.", divide: 100 },
};

/** "Find 25% of 80." */
export const friendlyPercent = defineTemplate({
  key: "percentages.friendly-of-amount",
  topic: "percentages",
  difficulty: 1,
  explanationStyle: "Use 50%, 25%, 10% and 1% as building blocks.",
  params(rng) {
    const p = rng.pick([50, 25, 10, 20, 5, 75, 1]);
    const base = 100 / gcd(p, 100); // smallest amount giving a whole-number answer
    const maxK = Math.max(1, Math.floor(400 / base));
    return { p, amount: base * rng.int(Math.min(2, maxK), maxK) };
  },
  generate({ p, amount }) {
    const result = (amount * p) / 100;
    const f = FRIENDLY[p];
    const steps = [f.how];
    if (f.via) {
      const viaValue = (amount * f.via) / 100;
      steps.push(`${f.via}% of ${tn(amount)} is ${m(`${mn(amount)} \\div ${100 / f.via} = ${mn(viaValue)}`)}.`);
      steps.push(
        f.times
          ? `${m(`${mn(viaValue)} \\times ${f.times} = ${mn(result)}`)}`
          : `${m(`${mn(viaValue)} \\div 2 = ${mn(result)}`)}`,
      );
    } else {
      steps.push(`${m(`${mn(amount)} \\div ${f.divide} = ${mn(result)}`)}`);
    }
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "any" };
    return { prompt: `Find ${p}% of ${tn(amount)}.`, answer, workedSolution: [...steps, answerStep(answer)] };
  },
});

/** "Write 18 out of 40 as a percentage." */
export const outOfAsPercent = defineTemplate({
  key: "percentages.out-of-as-percentage",
  topic: "percentages",
  difficulty: 2,
  explanationStyle: "Write it as a fraction, then change it to a fraction out of 100.",
  params(rng) {
    const total = rng.pick([4, 5, 10, 20, 25, 40, 50, 200]);
    const step = total / gcd(total, 100); // part must be a multiple of this for a whole-number %
    const options = [];
    for (let part = step; part < total; part += step) options.push(part);
    return { part: rng.pick(options), total, context: rng.pick(["plain", "quiz"]) };
  },
  generate({ part, total, context }) {
    const percent = (part * 100) / total;
    const answer: AnswerSpec = { kind: "percent", value: R(percent) };
    const prompt =
      context === "quiz"
        ? `Sam scores ${part} out of ${total} in a quiz. What percentage is that?`
        : `Write ${part} out of ${total} as a percentage.`;
    const scale = 100 / total;
    const toHundred = Number.isInteger(scale)
      ? `Multiply top and bottom by ${scale}: ${m(`\\frac{${part}}{${total}} = \\frac{${percent}}{100}`)}.`
      : total % 100 === 0
        ? `Divide top and bottom by ${total / 100}: ${m(`\\frac{${part}}{${total}} = \\frac{${percent}}{100}`)}.`
        : `Divide: ${m(`${part} \\div ${total} = ${mn(R(part, total))}`)}, then multiply by 100: ${m(`${mn(R(part, total))} \\times 100 = ${percent}`)}.`;
    return {
      prompt,
      answer,
      workedSolution: [
        `As a fraction: ${m(`\\frac{${part}}{${total}}`)}.`,
        toHundred,
        `${percent} out of 100 is ${percent}%.`,
        answerStep(answer),
      ],
    };
  },
});

/** "A coat costs £60. The price goes up by 15%. What is the new price?" */
export const increaseDecrease = defineTemplate({
  key: "percentages.increase-decrease",
  topic: "percentages",
  difficulty: 3,
  explanationStyle: "Find the percentage of the amount first, then add it on or take it away.",
  params(rng) {
    return {
      amount: 20 * rng.int(1, 15),
      p: 5 * rng.int(1, 12),
      direction: rng.pick(["up", "down"]),
      item: rng.pick(["coat", "bike", "game", "pair of trainers", "tablet"]),
    };
  },
  generate({ amount, p, direction, item }) {
    const change = (amount * p) / 100;
    const result = direction === "up" ? amount + change : amount - change;
    const answer: AnswerSpec = { kind: "numeric", value: R(result), accept: "decimal", unit: "£" };
    const article = /^[aeiou]/.test(item) ? "An" : "A";
    return {
      prompt:
        direction === "up"
          ? `${article} ${item} costs £${amount}. The price goes up by ${p}%. What is the new price?`
          : `${article} ${item} costs £${amount}. In a sale, the price goes down by ${p}%. What is the sale price?`,
      answer,
      workedSolution: [
        `Find ${p}% of £${amount}: ${m(`${amount} \\times ${p} \\div 100 = ${mn(change)}`)}, so that is £${change}.`,
        direction === "up"
          ? `The price goes up, so add: ${m(`${amount} + ${change} = ${result}`)}.`
          : `The price goes down, so subtract: ${m(`${amount} - ${change} = ${result}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [friendlyPercent, outOfAsPercent, increaseDecrease];
export default templates;
