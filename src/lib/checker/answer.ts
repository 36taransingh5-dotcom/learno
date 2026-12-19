import { formatLinear, type Linear } from "../math/linear";
import type { Rational } from "../math/rational";

/**
 * What a correct answer looks like. Built by question templates in code; the checker compares
 * a pupil's typed answer against it exactly. The LLM never sees or decides this.
 */
export type AnswerSpec =
  | {
      kind: "numeric";
      value: Rational;
      /**
       * any: integers, decimals, fractions or mixed numbers that equal the value.
       * decimal: must be written as an integer or decimal.
       * fraction: must be written as a fraction, mixed number or integer (any equivalent).
       * simplest-fraction: as fraction, and in lowest terms.
       */
      accept: "any" | "decimal" | "fraction" | "simplest-fraction";
      /** Shown after the answer box and allowed in the typed answer, e.g. "cm²", "°", "£". */
      unit?: Unit;
    }
  | { kind: "percent"; value: Rational }
  /** Ratio in simplest form, e.g. [3, 2] for 3:2. Order matters. */
  | { kind: "ratio"; parts: readonly number[] }
  /** Linear expression. requireSimplified rejects "3x + 2x" when the answer is "5x". */
  | { kind: "expression"; value: Linear; requireSimplified: boolean };

export type Unit = "cm" | "cm²" | "m" | "°" | "£";

/** The correct answer as plain text, e.g. "3/4", "45%", "3:2", "5x + 3", "£12.50". */
export function formatAnswer(spec: AnswerSpec): string {
  switch (spec.kind) {
    case "numeric": {
      const v = spec.value;
      let body: string;
      if (spec.accept === "fraction" || spec.accept === "simplest-fraction") body = v.toFractionString();
      else if (v.isTerminating()) body = v.toDecimalString();
      else body = v.toFractionString();
      body = body.replace(/^-?\d{4,}/, (int) => int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")).replace("-", "−");
      if (spec.unit === "£") {
        const money = v.isInteger() ? body : Number(v.toDecimalString()).toFixed(2);
        return `£${money}`;
      }
      return spec.unit ? (spec.unit === "°" ? `${body}°` : `${body} ${spec.unit}`) : body;
    }
    case "percent":
      return `${spec.value.toDecimalString().replace("-", "−")}%`;
    case "ratio":
      return spec.parts.join(":");
    case "expression":
      return formatLinear(spec.value);
  }
}
