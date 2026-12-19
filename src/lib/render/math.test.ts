import { describe, expect, it } from "vitest";
import { renderMathText } from "./math";

describe("renderMathText", () => {
  it("escapes text and renders maths as MathML", () => {
    const html = renderMathText("Is <b>this</b> $\\frac{1}{2}$?");
    expect(html).toContain("&lt;b&gt;this&lt;/b&gt;");
    expect(html).toContain("<math");
    expect(html).toContain("<mfrac>");
    expect(html).not.toContain("<b>");
  });
});
