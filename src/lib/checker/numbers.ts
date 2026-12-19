import { gcd, R, Rational } from "../math/rational";

export type NumberForm = "integer" | "decimal" | "fraction" | "mixed";

export type ParsedNumber = {
  value: Rational;
  form: NumberForm;
  /** For fractions and mixed numbers: whether the fraction part is in lowest terms. */
  lowestTerms: boolean;
};

/** Parses a normalised typed number. Returns null when it is not a number we can read. */
export function parseNumber(s: string): ParsedNumber | null {
  if (/^[+-]?\d+$/.test(s)) {
    if (s.replace(/^[+-]/, "").length > 12) return null;
    return { value: R(Number(s)), form: "integer", lowestTerms: true };
  }
  if (/^[+-]?\d*\.\d+$/.test(s) || /^[+-]?\d+\.$/.test(s)) {
    const value = Rational.fromDecimalString(s.endsWith(".") ? s.slice(0, -1) : s);
    return value ? { value, form: "decimal", lowestTerms: true } : null;
  }
  let m = /^([+-]?)(\d{1,6})\s*\/\s*(\d{1,6})$/.exec(s);
  if (m) {
    const num = Number(m[2]);
    const den = Number(m[3]);
    if (den === 0) return null;
    const sign = m[1] === "-" ? -1 : 1;
    return { value: R(sign * num, den), form: "fraction", lowestTerms: gcd(num, den) === 1 };
  }
  m = /^([+-]?)(\d{1,6}) (\d{1,6})\s*\/\s*(\d{1,6})$/.exec(s);
  if (m) {
    const whole = Number(m[2]);
    const num = Number(m[3]);
    const den = Number(m[4]);
    if (den === 0 || num === 0 || num >= den) return null; // "1 5/4" is not a proper mixed number
    const sign = m[1] === "-" ? -1 : 1;
    const value = R(whole).add(R(num, den));
    return { value: sign === 1 ? value : value.neg(), form: "mixed", lowestTerms: gcd(num, den) === 1 };
  }
  return null;
}
