import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./prompt";
import type { AiReply } from "./validate";

/** The live model for hints and explanations (PRD: fast and cheap). */
export const LIVE_MODEL = "claude-haiku-5-5";

const ReplySchema = z.object({
  text: z.string(),
  steps: z.array(z.string()),
});

let client: Anthropic | null = null;

/** Null when no API key is set: callers then serve the stored, human-reviewed fallback. */
function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ timeout: 8_000, maxRetries: 1 });
  return client;
}

export type ModelResult = { ok: true; reply: AiReply } | { ok: false; reason: string };

/** One short structured call. Never throws: any failure becomes { ok: false } and the caller falls back. */
export async function askClaude(userMessage: string): Promise<ModelResult> {
  const anthropic = getClient();
  if (!anthropic) return { ok: false, reason: "no-api-key" };
  try {
    const response = await anthropic.messages.parse({
      model: LIVE_MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      output_config: { effort: "low", format: zodOutputFormat(ReplySchema) },
      messages: [{ role: "user", content: userMessage }],
    });
    if (response.stop_reason === "refusal") return { ok: false, reason: "refusal" };
    if (response.stop_reason === "max_tokens") return { ok: false, reason: "max-tokens" };
    if (!response.parsed_output) return { ok: false, reason: "unparsed" };
    return { ok: true, reply: response.parsed_output };
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return { ok: false, reason: `api-${error.status ?? "connection"}` };
    }
    return { ok: false, reason: "error" };
  }
}
