/** Turns question text with $...$ maths into words for the read-aloud button (FR13). */
export function toSpeech(text: string): string {
  return text
    .replace(/\$([^$]+)\$/g, (_, math: string) => ` ${mathToWords(math)} `)
    .replace(/−/g, " minus ")
    .replace(/%/g, " percent")
    .replace(/£(\d+(?:\.\d+)?)/g, "$1 pounds")
    .replace(/°/g, " degrees")
    .replace(/cm²/g, "square centimetres")
    .replace(/\bcm\b/g, "centimetres")
    .replace(/(\d+)\s*:\s*(\d+)/g, "$1 to $2")
    .replace(/\s+/g, " ")
    .trim();
}

function mathToWords(math: string): string {
  return math
    .replace(/\{,\}/g, "")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, " $1 over $2 ")
    .replace(/\\times/g, " times ")
    .replace(/\\div/g, " divided by ")
    .replace(/\^2/g, " squared ")
    .replace(/\^3/g, " cubed ")
    .replace(/(\d)\s*:\s*(\d)/g, "$1 to $2")
    .replace(/ - /g, " minus ")
    .replace(/(^|[\s(=+])-(?=\s*[\d(a-z])/g, "$1 negative ")
    .replace(/\+/g, " plus ")
    .replace(/=/g, " equals ")
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
