import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn, PLACE_NAMES, tn } from "../format";
import { defineTemplate } from "../types";

/** "What is the value of the digit 7 in 53,742?" */
export const digitValue = defineTemplate({
  key: "place-value.digit-value",
  topic: "place-value-rounding",
  difficulty: 1,
  explanationStyle: "Use place value columns: ones, tens, hundreds, thousands.",
  params(rng) {
    const length = rng.int(4, 6);
    // Distinct digits, so the asked-about digit appears exactly once.
    const digits = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, length);
    if (digits[0] === 0) [digits[0], digits[1]] = [digits[1], digits[0]];
    const candidates = digits.map((d, i) => (d === 0 ? -1 : i)).filter((i) => i >= 0);
    return { n: Number(digits.join("")), position: rng.pick(candidates) };
  },
  generate({ n, position }) {
    const s = String(n);
    const digit = Number(s[position]);
    const column = s.length - 1 - position;
    const value = digit * 10 ** column;
    const answer: AnswerSpec = { kind: "numeric", value: R(value), accept: "any" };
    return {
      prompt: `What is the value of the digit ${digit} in ${tn(n)}?`,
      answer,
      workedSolution: [
        `Find the ${digit} in ${tn(n)}. It is in the ${PLACE_NAMES[column]} column.`,
        column === 0
          ? `So it is worth ${digit} ones.`
          : `So it is worth ${digit} ${PLACE_NAMES[column]}: ${m(`${digit} \\times ${mn(10 ** column)} = ${mn(value)}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Round 4,738 to the nearest 100." */
export const roundToPower = defineTemplate({
  key: "rounding.nearest-10-100-1000",
  topic: "place-value-rounding",
  difficulty: 2,
  explanationStyle: "Find the two numbers it lies between and look at the next digit.",
  params(rng) {
    const place = rng.pick([10, 100, 1000]);
    // Not already a multiple of the place, so there is something to round.
    let n: number;
    do n = rng.int(place * 2, Math.min(place * 100, 99999));
    while (n % place === 0);
    return { n, place };
  },
  generate({ n, place }) {
    const down = Math.floor(n / place) * place;
    const up = down + place;
    const nextDigit = Math.floor((n % place) / (place / 10));
    const rounded = nextDigit >= 5 ? up : down;
    const answer: AnswerSpec = { kind: "numeric", value: R(rounded), accept: "any" };
    const nextName = ({ 10: "ones", 100: "tens", 1000: "hundreds" } as Record<number, string>)[place];
    return {
      prompt: `Round ${tn(n)} to the nearest ${tn(place)}.`,
      answer,
      workedSolution: [
        `${tn(n)} is between ${tn(down)} and ${tn(up)}.`,
        `Look at the ${nextName} digit: it is ${nextDigit}.`,
        nextDigit >= 5 ? `${nextDigit} is 5 or more, so round up to ${tn(up)}.` : `${nextDigit} is less than 5, so round down to ${tn(down)}.`,
        answerStep(answer),
      ],
    };
  },
});

/** "Round 3.4762 to 2 decimal places." */
export const roundDecimalPlaces = defineTemplate({
  key: "rounding.decimal-places",
  topic: "place-value-rounding",
  difficulty: 3,
  explanationStyle: "Keep the digits you need, then look at the next digit to decide.",
  params(rng) {
    // k / 10000 with a non-zero last digit, e.g. 34762 -> 3.4762
    const k = rng.int(1000, 99999) * 10 + rng.int(1, 9);
    return { k, dp: rng.pick([1, 2]) };
  },
  generate({ k, dp }) {
    const unit = 10 ** (4 - dp);
    const truncated = Math.floor(k / unit);
    const nextDigit = Math.floor((k % unit) / (unit / 10));
    const roundedInt = nextDigit >= 5 ? truncated + 1 : truncated;
    const value = R(roundedInt, 10 ** dp);
    const original = R(k, 10000).toDecimalString();
    const fixed = (x: number) => {
      const digits = String(x).padStart(dp + 1, "0");
      return `${digits.slice(0, -dp)}.${digits.slice(-dp)}`;
    };
    const answer: AnswerSpec = { kind: "numeric", value, accept: "decimal" };
    const kept = fixed(truncated);
    return {
      prompt: `Round ${original} to ${dp} decimal place${dp === 1 ? "" : "s"}.`,
      answer,
      workedSolution: [
        `Keep ${dp} digit${dp === 1 ? "" : "s"} after the decimal point: ${kept}...`,
        `The next digit is ${nextDigit}.`,
        nextDigit >= 5 ? `${nextDigit} is 5 or more, so round up: ${kept} becomes ${fixed(roundedInt)}.` : `${nextDigit} is less than 5, so it stays ${kept}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [digitValue, roundToPower, roundDecimalPlaces];
export default templates;
