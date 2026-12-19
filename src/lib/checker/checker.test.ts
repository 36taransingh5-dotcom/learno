import { describe, expect, it } from "vitest";
import { linear } from "../math/linear";
import { R } from "../math/rational";
import { checkAnswer, formatAnswer, type AnswerSpec } from "./index";

const num = (n: number, d = 1, accept: "any" | "decimal" | "fraction" | "simplest-fraction" = "any"): AnswerSpec => ({
  kind: "numeric",
  value: R(n, d),
  accept,
});
const status = (spec: AnswerSpec, input: string) => checkAnswer(spec, input).status;

describe("integers", () => {
  const spec = num(42);
  it.each(["42", " 42 ", "+42", "42.0", "42.", "84/2", "042"])("accepts %j", (input) => {
    expect(status(spec, input)).toBe("correct");
  });
  it.each(["41", "43", "-42", "4.2"])("rejects %j", (input) => {
    expect(status(spec, input)).toBe("incorrect");
  });
  it.each(["", "   ", "forty two", "4 2", "42..0", "4/0", "4-2", "?"])("cannot read %j", (input) => {
    expect(status(spec, input)).toBe("unreadable");
  });
  it("accepts thousands separators", () => {
    expect(status(num(12000), "12,000")).toBe("correct");
    expect(status(num(12000), "12 000")).toBe("correct");
    expect(status(num(1234567), "1,234,567")).toBe("correct");
    expect(status(num(12000), "12,00")).toBe("unreadable");
  });
});

describe("negative numbers", () => {
  const spec = num(-5);
  it.each(["-5", "−5", "– 5", "- 5", "-5.00"])("accepts %j", (input) => {
    expect(status(spec, input)).toBe("correct");
  });
  it("rejects the wrong sign", () => {
    expect(status(spec, "5")).toBe("incorrect");
  });
});

describe("decimals", () => {
  it("compares exactly, with no floating point error", () => {
    expect(status(num(3, 10), "0.3")).toBe("correct");
    expect(status(num(3, 10), ".3")).toBe("correct");
    expect(status(num(3, 10), "0.30")).toBe("correct");
    expect(status(num(3, 10), "0.29999999")).toBe("incorrect");
    expect(status(num(3, 10), "0.31")).toBe("incorrect");
  });
  it("accepts 0.1 + 0.2 as exactly 0.3", () => {
    expect(status({ kind: "numeric", value: R(1, 10).add(R(2, 10)), accept: "decimal" }, "0.3")).toBe("correct");
  });
  it("in decimal mode, rejects a fraction even when equal", () => {
    expect(checkAnswer(num(3, 4, "decimal"), "3/4")).toEqual({ status: "incorrect", note: "wrong-form" });
    expect(status(num(3, 4, "decimal"), "0.75")).toBe("correct");
  });
});

describe("fractions", () => {
  it("accepts equivalent forms in fraction mode", () => {
    const spec = num(1, 2, "fraction");
    expect(status(spec, "1/2")).toBe("correct");
    expect(status(spec, "2/4")).toBe("correct");
    expect(status(spec, "50/100")).toBe("correct");
    expect(status(spec, " 1 / 2 ")).toBe("correct");
    expect(checkAnswer(spec, "0.5")).toEqual({ status: "incorrect", note: "wrong-form" });
  });
  it("accepts improper and mixed forms", () => {
    const spec = num(5, 4, "fraction");
    expect(status(spec, "5/4")).toBe("correct");
    expect(status(spec, "1 1/4")).toBe("correct");
    expect(status(spec, "10/8")).toBe("correct");
    expect(status(spec, "1 2/8")).toBe("correct");
    expect(status(spec, "1 5/4")).toBe("unreadable");
  });
  it("handles negative fractions", () => {
    const spec = num(-3, 4, "fraction");
    expect(status(spec, "-3/4")).toBe("correct");
    expect(status(spec, "−6/8")).toBe("correct");
    expect(status(spec, "3/4")).toBe("incorrect");
  });
  it("requires lowest terms in simplest-fraction mode", () => {
    const spec = num(2, 3, "simplest-fraction");
    expect(status(spec, "2/3")).toBe("correct");
    expect(checkAnswer(spec, "4/6")).toEqual({ status: "incorrect", note: "not-simplest" });
    expect(checkAnswer(num(5, 4, "simplest-fraction"), "1 2/8")).toEqual({ status: "incorrect", note: "not-simplest" });
    expect(status(num(5, 4, "simplest-fraction"), "1 1/4")).toBe("correct");
    expect(status(num(3, 1, "simplest-fraction"), "3")).toBe("correct");
    expect(checkAnswer(num(3, 1, "simplest-fraction"), "6/2")).toEqual({ status: "incorrect", note: "not-simplest" });
  });
  it("accepts any numeric form in any mode", () => {
    expect(status(num(3, 4), "0.75")).toBe("correct");
    expect(status(num(3, 4), "3/4")).toBe("correct");
    expect(status(num(1, 3), "0.33")).toBe("incorrect");
  });
});

describe("units and prefixes", () => {
  it.each(["24", "24cm²", "24 cm2", "24 cm^2", "24 cm"])("accepts %j for 24 cm²", (input) => {
    expect(status({ kind: "numeric", value: R(24), accept: "any", unit: "cm²" }, input)).toBe("correct");
  });
  it.each(["115", "115°", "115 degrees"])("accepts %j for 115°", (input) => {
    expect(status({ kind: "numeric", value: R(115), accept: "any", unit: "°" }, input)).toBe("correct");
  });
  it.each(["12.50", "£12.50", "£ 12.5", "12.5"])("accepts %j for £12.50", (input) => {
    expect(status({ kind: "numeric", value: R(25, 2), accept: "decimal", unit: "£" }, input)).toBe("correct");
  });
  it.each(["x = 4", "x=4", "4", "X = 4"])("accepts %j for x = 4", (input) => {
    expect(status(num(4), input)).toBe("correct");
  });
});

describe("percentages", () => {
  const spec: AnswerSpec = { kind: "percent", value: R(45) };
  it.each(["45%", "45", "45 %", "45.0%"])("accepts %j", (input) => {
    expect(status(spec, input)).toBe("correct");
  });
  it("rejects other values", () => {
    expect(status(spec, "0.45")).toBe("incorrect");
    expect(status(spec, "46%")).toBe("incorrect");
    expect(status(spec, "45/100")).toBe("unreadable");
  });
  it("handles decimal percentages", () => {
    expect(status({ kind: "percent", value: R(25, 2) }, "12.5%")).toBe("correct");
  });
});

describe("ratios", () => {
  const spec: AnswerSpec = { kind: "ratio", parts: [3, 2] };
  it.each(["3:2", "3 : 2", " 3:2 "])("accepts %j", (input) => {
    expect(status(spec, input)).toBe("correct");
  });
  it("flags an equivalent ratio that is not simplified", () => {
    expect(checkAnswer(spec, "6:4")).toEqual({ status: "incorrect", note: "not-simplest" });
  });
  it("rejects the reversed ratio and nonsense", () => {
    expect(status(spec, "2:3")).toBe("incorrect");
    expect(status(spec, "3")).toBe("unreadable");
    expect(status(spec, "3:2:1")).toBe("unreadable");
    expect(status(spec, "1.5:1")).toBe("unreadable");
  });
});

describe("linear expressions", () => {
  const simplified = (terms: Record<string, number>): AnswerSpec => ({
    kind: "expression",
    value: linear(terms),
    requireSimplified: true,
  });
  it.each(["3x + 4y", "4y + 3x", "3x+4y", "3X + 4Y", "3x+4y "])("accepts %j for 3x + 4y", (input) => {
    expect(status(simplified({ x: 3, y: 4 }), input)).toBe("correct");
  });
  it("handles negatives and constants", () => {
    const spec = simplified({ x: 6, "": -12 });
    expect(status(spec, "6x - 12")).toBe("correct");
    expect(status(spec, "6x − 12")).toBe("correct");
    expect(status(spec, "-12 + 6x")).toBe("correct");
    expect(status(spec, "6x + 12")).toBe("incorrect");
    expect(status(simplified({ x: -1, "": 5 }), "5 - x")).toBe("correct");
    expect(status(simplified({ x: -1, "": 5 }), "-x + 5")).toBe("correct");
  });
  it("accepts a lone letter and coefficient 1 written out", () => {
    expect(status(simplified({ a: 1 }), "a")).toBe("correct");
    expect(status(simplified({ a: 1 }), "1a")).toBe("correct");
  });
  it("flags equal but unsimplified answers when simplification is required", () => {
    const spec = simplified({ x: 5, "": 8 });
    expect(checkAnswer(spec, "3x + 2x + 8")).toEqual({ status: "incorrect", note: "not-simplified" });
    expect(checkAnswer(spec, "2(x + 4) + 3x")).toEqual({ status: "incorrect", note: "not-simplified" });
    expect(checkAnswer(spec, "5x + 3 + 5")).toEqual({ status: "incorrect", note: "not-simplified" });
    expect(checkAnswer(spec, "5*x + 8")).toEqual({ status: "incorrect", note: "not-simplified" });
    expect(status(spec, "5x + 8")).toBe("correct");
  });
  it("accepts equivalent forms when simplification is not required", () => {
    const spec: AnswerSpec = { kind: "expression", value: linear({ x: 6, "": 15 }), requireSimplified: false };
    expect(status(spec, "3(2x + 5)")).toBe("correct");
    expect(status(spec, "6x+15")).toBe("correct");
    expect(status(spec, "2x + 4x + 15")).toBe("correct");
  });
  it("cannot read non-linear or broken input", () => {
    const spec = simplified({ x: 2 });
    for (const input of ["x^2", "xy", "2x3", "(2x", "2x)", "x/0", "2 3x", "x²", "x*x", "=2x"]) {
      expect(status(spec, input), input).toBe("unreadable");
    }
  });
  it("does not confuse different letters", () => {
    expect(status(simplified({ x: 3 }), "3y")).toBe("incorrect");
  });
});

describe("guards", () => {
  it("treats very long input as unreadable", () => {
    expect(status(num(1), "1".padEnd(41, " "))).toBe("unreadable");
  });
});

describe("formatAnswer", () => {
  it("formats each kind for display", () => {
    expect(formatAnswer(num(3, 4))).toBe("0.75");
    expect(formatAnswer(num(1, 3))).toBe("1/3");
    expect(formatAnswer(num(3, 4, "fraction"))).toBe("3/4");
    expect(formatAnswer(num(-5))).toBe("−5");
    expect(formatAnswer({ kind: "numeric", value: R(25, 2), accept: "decimal", unit: "£" })).toBe("£12.50");
    expect(formatAnswer({ kind: "numeric", value: R(24), accept: "any", unit: "cm²" })).toBe("24 cm²");
    expect(formatAnswer({ kind: "numeric", value: R(115), accept: "any", unit: "°" })).toBe("115°");
    expect(formatAnswer({ kind: "percent", value: R(45) })).toBe("45%");
    expect(formatAnswer({ kind: "ratio", parts: [3, 2] })).toBe("3:2");
    expect(formatAnswer({ kind: "expression", value: linear({ y: -2, x: 3, "": 5 }), requireSimplified: true })).toBe(
      "3x − 2y + 5",
    );
    expect(formatAnswer({ kind: "expression", value: linear({ x: -1 }), requireSimplified: true })).toBe("−x");
  });
  it("produces text the checker accepts for every kind", () => {
    const specs: AnswerSpec[] = [
      num(3, 4),
      num(-7, 2, "fraction"),
      num(2, 3, "simplest-fraction"),
      { kind: "numeric", value: R(25, 2), accept: "decimal", unit: "£" },
      { kind: "percent", value: R(25, 2) },
      { kind: "ratio", parts: [5, 3] },
      { kind: "expression", value: linear({ x: -1, y: 4, "": -3 }), requireSimplified: true },
    ];
    for (const spec of specs) expect(status(spec, formatAnswer(spec))).toBe("correct");
  });
});
