import { describe, expect, it } from "vitest";
import { createLimiter } from "./rate-limit";

describe("createLimiter", () => {
  it("blocks after max failures until the window ends", () => {
    const l = createLimiter(3, 1000);
    for (let i = 0; i < 3; i++) {
      expect(l.allowed("a", 0)).toBe(true);
      l.fail("a", 0);
    }
    expect(l.allowed("a", 10)).toBe(false);
    expect(l.allowed("b", 10)).toBe(true);
    expect(l.allowed("a", 1001)).toBe(true);
  });
});
