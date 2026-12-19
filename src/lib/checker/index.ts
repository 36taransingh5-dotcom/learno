import { linearEquals, parseLinear } from "../math/linear";
import type { AnswerSpec } from "./answer";
import { normalise } from "./normalise";
import { parseNumber } from "./numbers";

export type { AnswerSpec, Unit } from "./answer";
export { formatAnswer } from "./answer";

export type CheckStatus = "correct" | "incorrect" | "unreadable";

/**
 * Why an answer that has the right value was still marked wrong, so the UI can say something kind:
 * not-simplest: "2/4" when "1/2" was asked for; wrong-form: "3/4" when a decimal was asked for;
 * not-simplified: "3x + 2x" when "5x" was asked for.
 */
export type CheckNote = "not-simplest" | "wrong-form" | "not-simplified";

export type CheckResult = { status: CheckStatus; note?: CheckNote };

export const MAX_ANSWER_LENGTH = 40;

/**
 * Compares a typed answer with the correct answer exactly. Deterministic, no LLM.
 * "unreadable" means we could not make sense of the input (e.g. "3..4"); the UI should
 * ask the pupil to try again rather than count it as wrong.
 */
export function checkAnswer(spec: AnswerSpec, raw: string): CheckResult {
  if (raw.length > MAX_ANSWER_LENGTH) return { status: "unreadable" };
  const s = normalise(raw);
  if (s === "") return { status: "unreadable" };

  switch (spec.kind) {
    case "numeric": {
      const parsed = parseNumber(s);
      if (!parsed) return { status: "unreadable" };
      if (!parsed.value.eq(spec.value)) return { status: "incorrect" };
      const isFractionForm = parsed.form === "fraction" || parsed.form === "mixed";
      switch (spec.accept) {
        case "any":
          return { status: "correct" };
        case "decimal":
          return isFractionForm ? { status: "incorrect", note: "wrong-form" } : { status: "correct" };
        case "fraction":
          return parsed.form === "decimal" ? { status: "incorrect", note: "wrong-form" } : { status: "correct" };
        case "simplest-fraction":
          if (parsed.form === "decimal") return { status: "incorrect", note: "wrong-form" };
          return parsed.lowestTerms ? { status: "correct" } : { status: "incorrect", note: "not-simplest" };
      }
      break;
    }
    case "percent": {
      const parsed = parseNumber(s.replace(/\s*%$/, ""));
      if (!parsed || parsed.form === "fraction" || parsed.form === "mixed") return { status: "unreadable" };
      return parsed.value.eq(spec.value) ? { status: "correct" } : { status: "incorrect" };
    }
    case "ratio": {
      const parts = s.split(/\s*:\s*/);
      if (parts.length !== spec.parts.length || parts.some((p) => !/^\d{1,6}$/.test(p))) {
        return { status: "unreadable" };
      }
      const given = parts.map(Number);
      if (given.every((g, i) => g === spec.parts[i])) return { status: "correct" };
      // Same ratio but not simplified, e.g. 6:4 for 3:2.
      const k = given[0] / spec.parts[0];
      const proportional = k > 0 && given.every((g, i) => g === spec.parts[i] * k);
      return proportional ? { status: "incorrect", note: "not-simplest" } : { status: "incorrect" };
    }
    case "expression": {
      const parsed = parseLinear(s.replace(/\s*\*\s*/g, "*"));
      if (!parsed) return { status: "unreadable" };
      if (!linearEquals(parsed.expr, spec.value)) return { status: "incorrect" };
      if (spec.requireSimplified && !parsed.simplified) return { status: "incorrect", note: "not-simplified" };
      return { status: "correct" };
    }
  }
  return { status: "unreadable" };
}
