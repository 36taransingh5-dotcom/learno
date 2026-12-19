import katex from "katex";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/**
 * Text with $...$ maths -> safe HTML. Plain text parts are escaped; maths is rendered on the server
 * to MathML, which browsers draw natively, so no KaTeX script, stylesheet or fonts reach the page.
 */
export function renderMathText(text: string): string {
  return text
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
        return katex.renderToString(part.slice(1, -1), { output: "mathml", throwOnError: false, strict: "ignore" });
      }
      return escapeHtml(part);
    })
    .join("");
}
