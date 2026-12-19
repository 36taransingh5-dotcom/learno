/**
 * Pupil codes: 6 characters from an alphabet with no lookalikes
 * (no 0/O, 1/I/L, 2/Z, 5/S, 8/B, U/V). Must match the check constraint on pupils.code.
 */
export const CODE_ALPHABET = "ACDEFGHJKMNPQRTWXY3479";
export const CODE_LENGTH = 6;
const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Generates a code using a cryptographically secure source by default. */
export function generateCode(randomValues: (n: number) => Uint8Array = secureRandomBytes): string {
  let code = "";
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % CODE_ALPHABET.length);
  while (code.length < CODE_LENGTH) {
    for (const byte of randomValues(CODE_LENGTH * 2)) {
      if (byte < limit && code.length < CODE_LENGTH) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
    }
  }
  return code;
}

/** Tidies what a pupil typed: case, spaces and dashes. Returns null if it cannot be a code. */
export function normaliseCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s-]/g, "");
  return CODE_PATTERN.test(s) ? s : null;
}

/** "ACD347" -> "ACD 347", easier to read on the printed sheet. */
export function formatCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

function secureRandomBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}
