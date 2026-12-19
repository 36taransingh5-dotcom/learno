import { describe, expect, it } from "vitest";
import { R, Rational } from "./rational";

describe("Rational", () => {
  it("normalises sign and lowest terms", () => {
    expect(R(2, 4).toFractionString()).toBe("1/2");
    expect(R(3, -6).toFractionString()).toBe("-1/2");
    expect(R(0, -5).toFractionString()).toBe("0");
    expect(R(6, 3).isInteger()).toBe(true);
  });
  it("does exact arithmetic", () => {
    expect(R(1, 10).add(R(2, 10)).eq(R(3, 10))).toBe(true);
    expect(R(2, 3).sub(R(1, 6)).eq(R(1, 2))).toBe(true);
    expect(R(2, 3).mul(R(9, 10)).eq(R(3, 5))).toBe(true);
    expect(R(3, 4).div(R(1, 2)).eq(R(3, 2))).toBe(true);
  });
  it("parses decimal strings exactly", () => {
    expect(Rational.fromDecimalString("3.05")!.eq(R(61, 20))).toBe(true);
    expect(Rational.fromDecimalString("-.5")!.eq(R(-1, 2))).toBe(true);
    expect(Rational.fromDecimalString("1.2.3")).toBeNull();
    expect(Rational.fromDecimalString(".")).toBeNull();
  });
  it("prints terminating decimals and refuses recurring ones", () => {
    expect(R(7, 4).toDecimalString()).toBe("1.75");
    expect(R(-1, 20).toDecimalString()).toBe("-0.05");
    expect(R(1234, 1000).toDecimalString()).toBe("1.234");
    expect(R(5).toDecimalString()).toBe("5");
    expect(() => R(1, 3).toDecimalString()).toThrow();
  });
  it("throws instead of losing precision", () => {
    expect(() => R(1.5)).toThrow();
    expect(() => R(1, 0)).toThrow();
    expect(() => R(2 ** 52, 1).mul(R(4))).toThrow();
  });
});
