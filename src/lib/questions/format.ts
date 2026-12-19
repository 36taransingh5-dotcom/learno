import { formatAnswer, type AnswerSpec } from "../checker";
import type { Rational } from "../math/rational";

/** Number for use inside $...$: "-4", "3{,}742", "0.25". Recurring rationals become fractions. */
export function mn(x: number | Rational): string {
  if (typeof x !== "number" && !x.isTerminating()) return frac(x.n, x.d);
  const s = typeof x === "number" ? numberString(x) : x.toDecimalString();
  return s.replace(/^-?\d+/, (int) => thousands(int, "{,}"));
}

/** Number for plain text: "−4", "3,742". */
export function tn(x: number | Rational): string {
  if (typeof x !== "number" && !x.isTerminating()) return x.toFractionString().replace("-", "−");
  const s = typeof x === "number" ? numberString(x) : x.toDecimalString();
  return s.replace(/^-?\d+/, (int) => thousands(int, ",")).replace("-", "−");
}

/** Negative numbers get brackets after an operator: -3 -> "(-3)". */
export function mnb(x: number): string {
  return x < 0 ? `(${mn(x)})` : mn(x);
}

export function frac(n: number, d: number): string {
  if (n < 0) return `-\\frac{${-n}}{${d}}`;
  return `\\frac{${n}}{${d}}`;
}

/** A rational as a LaTeX fraction (or integer). */
export function rfrac(r: Rational): string {
  return r.isInteger() ? mn(r.n) : frac(r.n, r.d);
}

/** Wraps LaTeX for inline display: "$...$". */
export function m(latex: string): string {
  return `$${latex}$`;
}

/** Final step of every worked solution. */
export function answerStep(spec: AnswerSpec): string {
  return `Answer: ${formatAnswer(spec)}`;
}

/** Coefficient and letter as a term: (1,"x") -> "x", (3,"x") -> "3x", (5,"") -> "5". */
export function term(coef: number, letter: string): string {
  if (letter === "") return String(coef);
  if (coef === 1) return letter;
  if (coef === -1) return `-${letter}`;
  return `${coef}${letter}`;
}

/** Joins signed terms into LaTeX: [3x, -2y, 4] -> "3x - 2y + 4". */
export function joinTerms(terms: { coef: number; letter: string }[]): string {
  return terms
    .map(({ coef, letter }, i) => {
      const body = term(Math.abs(coef), letter);
      if (i === 0) return coef < 0 ? `-${body}` : body;
      return coef < 0 ? ` - ${body}` : ` + ${body}`;
    })
    .join("");
}

function numberString(x: number): string {
  if (!Number.isFinite(x)) throw new RangeError(`Not a finite number: ${x}`);
  return String(x);
}

function thousands(int: string, sep: string): string {
  const neg = int.startsWith("-");
  const digits = neg ? int.slice(1) : int;
  if (digits.length < 4) return int;
  return (neg ? "-" : "") + digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

export const PLACE_NAMES = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands"] as const;
