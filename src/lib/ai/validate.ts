export type AiReply = { text: string; steps: string[] };

export const LIMITS = { textMax: 240, stepMax: 160, minSteps: 3, maxSteps: 5 };

/**
 * Checks a model reply before a child sees it (PRD guardrails): shape, length, no links or markup,
 * hints never contain the final answer, and explanations never claim a different answer.
 * Anything that fails is replaced by the template's stored, human-reviewed content.
 */
export function validateReply(
  kind: "hint" | "explanation",
  reply: AiReply | null | undefined,
  correctAnswer: string,
): { ok: true; reply: AiReply } | { ok: false; reason: string } {
  if (!reply || typeof reply.text !== "string" || !Array.isArray(reply.steps)) return { ok: false, reason: "shape" };
  const text = reply.text.trim();
  const steps = reply.steps.map((s) => String(s).trim()).filter(Boolean);
  if (text.length === 0 || text.length > LIMITS.textMax) return { ok: false, reason: "text-length" };
  if (steps.some((s) => s.length > LIMITS.stepMax)) return { ok: false, reason: "step-length" };
  const all = [text, ...steps].join("\n");
  if (/https?:|www\.|@|<[a-z/]|\\frac|\$|\*\*|```/i.test(all)) return { ok: false, reason: "markup" };

  if (kind === "hint") {
    if (steps.length > 0) return { ok: false, reason: "hint-steps" };
    if (containsAnswer(text, correctAnswer)) return { ok: false, reason: "hint-reveals-answer" };
    return { ok: true, reply: { text, steps: [] } };
  }

  if (steps.length < LIMITS.minSteps || steps.length > LIMITS.maxSteps) return { ok: false, reason: "step-count" };
  const claimed = claimedAnswer(all);
  if (claimed !== null && !sameAnswer(claimed, correctAnswer)) return { ok: false, reason: "different-answer" };
  return { ok: true, reply: { text, steps } };
}

/** Normalises answers so "−24", "-24" and "24 cm²" compare sensibly. */
function core(answer: string): string {
  return answer
    .normalize("NFKC")
    .replace(/[−–]/g, "-")
    .replace(/£|°|cm2|cm²|cm|%/g, "")
    .replace(/,(?=\d{3})/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function sameAnswer(a: string, b: string): boolean {
  return core(a) === core(b);
}

/** True when the hint states the answer, e.g. "24" appears as a whole number (not inside 124 or 2.45). */
export function containsAnswer(text: string, answer: string): boolean {
  const target = core(answer);
  if (!target) return false;
  const hay = core(text);
  const escaped = target.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  // A number must stand alone; a leading "-" must match exactly (so 24 is not found in "-24").
  const pattern = /^[\d.\-/:]+$/.test(target)
    ? new RegExp(`(?<![\\d./:-])${escaped}(?![\\d/:]|\\.\\d)`)
    : new RegExp(escaped);
  return pattern.test(hay);
}

/** Finds "the answer is X" / "answer: X" so an explanation cannot quietly give a different answer. */
function claimedAnswer(text: string): string | null {
  const m = /answer\s*(?:is|=|:)\s*([−\-]?[£]?[\d.,/:]+(?:\s*[a-z](?![a-z]))?(?:\s*[+−-]\s*\d+)?)/i.exec(text);
  return m ? m[1].trim().replace(/[.,:]+$/, "") : null;
}
