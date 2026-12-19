import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn } from "../format";
import { defineTemplate } from "../types";

const decimalAnswer = (value: ReturnType<typeof R>): AnswerSpec => ({ kind: "numeric", value, accept: "decimal" });

/** "Work out 3.7 + 2.45" */
export const addSubtract = defineTemplate({
  key: "decimals.add-subtract",
  topic: "decimals",
  difficulty: 1,
  explanationStyle: "Line up the decimal points, fill gaps with zeros, then add or subtract.",
  params(rng) {
    // One number with exactly 1 decimal place and one with exactly 2, to practise lining up.
    const notMultipleOf10 = (n: number) => (n % 10 === 0 ? n + 1 : n);
    return {
      tenths: notMultipleOf10(rng.int(11, 99)), // 1.1 to 9.9
      hundredths: notMultipleOf10(rng.int(101, 999)), // 1.01 to 9.99
      op: rng.pick(["+", "-"]),
      tenthsFirst: rng.pick([0, 1]),
    };
  },
  generate({ tenths, hundredths, op, tenthsFirst }) {
    const t = { value: R(tenths, 10), padded: `${R(tenths, 10).toDecimalString()}0` };
    const h = { value: R(hundredths, 100), padded: R(hundredths, 100).toDecimalString() };
    // Subtraction puts the bigger number first so the answer is positive.
    const tFirst = op === "-" ? tenths * 10 > hundredths : tenthsFirst === 1;
    const [first, second] = tFirst ? [t, h] : [h, t];
    const result = op === "+" ? first.value.add(second.value) : first.value.sub(second.value);
    const answer = decimalAnswer(result);
    return {
      prompt: `Work out ${m(`${mn(first.value)} ${op} ${mn(second.value)}`)}`,
      answer,
      workedSolution: [
        `Line up the decimal points. Write ${mn(t.value)} as ${t.padded} so both numbers have 2 decimal places.`,
        `${m(`${first.padded} ${op} ${second.padded} = ${mn(result)}`)}`,
        answerStep(answer),
      ],
    };
  },
});

/** "Work out 3.42 × 100" / "56.1 ÷ 10" */
export const powersOfTen = defineTemplate({
  key: "decimals.multiply-divide-by-10-100-1000",
  topic: "decimals",
  difficulty: 2,
  explanationStyle: "Multiplying by 10 moves digits one place left; dividing moves them one place right.",
  params(rng) {
    const places = rng.pick([1, 2]);
    // Last digit non-zero so the number really has that many decimal places.
    const digits = (places === 1 ? rng.int(0, 99) : rng.int(10, 999)) * 10 + rng.int(1, 9);
    const op = rng.pick(["*", "/"]);
    // Keep answers to at most 4 decimal places: no 2-decimal-place number divided by 1000.
    const power = rng.pick(op === "/" && places === 2 ? [10, 100] : [10, 100, 1000]);
    return { digits, places, power, op };
  },
  generate({ digits, places, power, op }) {
    const x = R(digits, 10 ** places);
    const result = op === "*" ? x.mul(R(power)) : x.div(R(power));
    const shift = power === 1000 ? 3 : power === 100 ? 2 : 1;
    const opTex = op === "*" ? "\\times" : "\\div";
    const answer = decimalAnswer(result);
    return {
      prompt: `Work out ${m(`${mn(x)} ${opTex} ${mn(power)}`)}`,
      answer,
      workedSolution: [
        op === "*"
          ? `Multiplying by ${mn(power)} makes the number bigger. The digits move ${shift} place${shift > 1 ? "s" : ""} to the left.`
          : `Dividing by ${mn(power)} makes the number smaller. The digits move ${shift} place${shift > 1 ? "s" : ""} to the right.`,
        `${m(`${mn(x)} ${opTex} ${mn(power)} = ${mn(result)}`)}`,
        answerStep(answer),
      ],
    };
  },
});

/** "Work out 1.6 × 7" / "0.3 × 0.4" */
export const multiply = defineTemplate({
  key: "decimals.multiply",
  topic: "decimals",
  difficulty: 3,
  explanationStyle: "Multiply without the decimal points, then put back as many decimal places as the question had.",
  params(rng) {
    const form = rng.pick(["dec-int", "dec-dec"] as const);
    if (form === "dec-int") return { form, x: rng.intExcept(11, 99, [20, 30, 40, 50, 60, 70, 80, 90]), y: rng.int(2, 9) };
    return { form, x: rng.int(1, 9), y: rng.int(2, 9) };
  },
  generate({ form, x, y }) {
    // dec-int: (x/10) × y. dec-dec: (x/10) × (y/10).
    const a = R(x, 10);
    const b = form === "dec-int" ? R(y) : R(y, 10);
    const result = a.mul(b);
    const placesInQuestion = form === "dec-int" ? 1 : 2;
    const answer = decimalAnswer(result);
    return {
      prompt: `Work out ${m(`${mn(a)} \\times ${mn(b)}`)}`,
      answer,
      workedSolution: [
        `Ignore the decimal points: ${m(`${x} \\times ${y} = ${x * y}`)}.`,
        `The question has ${placesInQuestion} decimal place${placesInQuestion > 1 ? "s" : ""} in total, so the answer needs ${placesInQuestion}.`,
        `${m(`${mn(a)} \\times ${mn(b)} = ${mn(result)}`)}`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [addSubtract, powersOfTen, multiply];
export default templates;
