/** Question text with $...$ LaTeX turned into plain symbols: "\frac{3}{4}" -> "3/4", "\times" -> "×". */
export function toPlainText(text: string): string {
  return text.replace(/\$([^$]+)\$/g, (_, math: string) =>
    math
      .replace(/\{,\}/g, ",")
      .replace(/-\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "−$1/$2")
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
      .replace(/\\times/g, "×")
      .replace(/\\div/g, "÷")
      .replace(/\^2/g, "²")
      .replace(/\^3/g, "³")
      .replace(/(^|[^\w])-/g, "$1−")
      .replace(/\s+/g, " ")
      .trim(),
  );
}
