import "server-only";
import { askClaude, type ModelResult } from "./claude";
import { askOpenAI } from "./openai";

/**
 * Picks the hint/explanation model from whichever key is set: OpenAI first, then Claude.
 * With neither key the result is { ok: false } and callers serve the stored fallback.
 * Either way the reply is validated against the code-verified answer before a child sees it.
 */
export function askModel(userMessage: string): Promise<ModelResult> {
  if (process.env.OPENAI_API_KEY) return askOpenAI(userMessage);
  return askClaude(userMessage);
}
