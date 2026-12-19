import "server-only";
import { z } from "zod";
import type { ModelResult } from "./claude";
import { SYSTEM_PROMPT } from "./prompt";

/** Override with OPENAI_MODEL. Keep it a small, fast model: replies are a few short sentences. */
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";

const ReplySchema = z.object({
  text: z.string(),
  steps: z.array(z.string()),
});

// Strict JSON schema for structured output: the reply must be exactly { text, steps }.
const RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "reply",
    strict: true,
    schema: {
      type: "object",
      properties: {
        text: { type: "string" },
        steps: { type: "array", items: { type: "string" } },
      },
      required: ["text", "steps"],
      additionalProperties: false,
    },
  },
} as const;

/** Reasoning models (gpt-5*, gpt-6*, o*) take reasoning_effort; others (gpt-4.1*) reject it. */
function isReasoningModel(model: string): boolean {
  return /^(gpt-[56]|o\d)/.test(model);
}

/**
 * One short structured call to the OpenAI Chat Completions API. Never throws: any failure becomes
 * { ok: false } and the caller serves the stored fallback. Same contract as askClaude.
 */
export async function askOpenAI(userMessage: string): Promise<ModelResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { ok: false, reason: "no-api-key" };
  const model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;

  const body: Record<string, unknown> = {
    model,
    max_completion_tokens: 1024,
    response_format: RESPONSE_FORMAT,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ],
  };
  if (isReasoningModel(model)) body.reasoning_effort = "none"; // fastest; hints are short and the answer is given

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) {
        // Log OpenAI's error type/code only (e.g. invalid_api_key, model_not_found, insufficient_quota).
        const err = (await res.json().catch(() => null)) as { error?: { code?: string; type?: string } } | null;
        console.warn(`[ai] openai ${res.status} ${err?.error?.code ?? err?.error?.type ?? ""} (model ${model})`);
        // Retry once on rate limits and server errors; give up on anything else.
        if (attempt === 0 && (res.status === 429 || res.status >= 500)) continue;
        return { ok: false, reason: `api-${res.status}` };
      }
      const data = (await res.json()) as {
        choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[];
      };
      const choice = data.choices?.[0];
      if (!choice?.message) return { ok: false, reason: "unparsed" };
      if (choice.message.refusal) return { ok: false, reason: "refusal" };
      if (choice.finish_reason === "length") return { ok: false, reason: "max-tokens" };
      const parsed = ReplySchema.safeParse(JSON.parse(choice.message.content ?? ""));
      if (!parsed.success) return { ok: false, reason: "unparsed" };
      return { ok: true, reply: parsed.data };
    } catch (error) {
      const name = error instanceof Error ? error.name : "unknown";
      console.warn(`[ai] openai call threw ${name} (attempt ${attempt + 1})`);
      if (attempt === 0) continue;
      return { ok: false, reason: name === "TimeoutError" ? "timeout" : "error" };
    }
  }
  return { ok: false, reason: "error" };
}
