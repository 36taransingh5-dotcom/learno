import "server-only";
import { createHash } from "node:crypto";
import type { GeneratedQuestion } from "../questions";
import { formatAnswer } from "../checker/answer";
import { createAdminClient } from "../supabase/server";
import { askModel } from "./model";
import { fallbackExplanation, fallbackHint } from "./fallback";
import { buildExplanationMessage, buildHintMessage, sanitisePupilAnswer } from "./prompt";
import { validateReply, type AiReply } from "./validate";

export type ServedReply = AiReply & { source: "cache" | "model" | "fallback" };

function cacheKey(parts: unknown[]): string {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

/**
 * Hint or explanation for one question. Order: cache, then the model (validated), then the stored
 * fallback. Prompts contain the question, the code-verified answer and, for explanations, the
 * pupil's answer reduced to maths characters. No pupil identity is ever sent or used as a key.
 */
async function serve(
  kind: "hint" | "explanation",
  q: GeneratedQuestion,
  keyExtra: string,
  message: string,
  fallback: () => AiReply,
  attemptId: string | null,
): Promise<ServedReply> {
  const db = createAdminClient();
  const key = cacheKey([kind, q.templateKey, q.params, keyExtra]);
  const correct = formatAnswer(q.answer);

  const cached = await db.from("ai_cache").select("output").eq("cache_key", key).maybeSingle();
  if (cached.data) {
    const check = validateReply(kind, cached.data.output as AiReply, correct);
    if (check.ok) return { ...check.reply, source: "cache" };
  }

  const result = await askModel(message);
  let served: ServedReply;
  if (result.ok) {
    const check = validateReply(kind, result.reply, correct);
    if (check.ok) {
      served = { ...check.reply, source: "model" };
      await db.from("ai_cache").upsert({ cache_key: key, kind, output: check.reply });
    } else {
      // Reason codes only: never the prompt, the reply or anything about the pupil.
      console.warn(`[ai] ${kind} reply rejected (${check.reason}), serving fallback`);
      served = { ...fallback(), source: "fallback" };
    }
  } else {
    if (result.reason !== "no-api-key") console.warn(`[ai] ${kind} model call failed (${result.reason}), serving fallback`);
    served = { ...fallback(), source: "fallback" };
  }

  // Log every model-written output a child saw, for the weekly spot check (PRD).
  if (served.source === "model") {
    await db.from("ai_logs").insert({
      attempt_id: attemptId,
      kind,
      prompt: message,
      output: JSON.stringify({ text: served.text, steps: served.steps }),
    });
  }
  return served;
}

export function getHint(q: GeneratedQuestion, methodNote: string, hintNumber: 1 | 2): Promise<ServedReply> {
  const correct = formatAnswer(q.answer);
  const message = buildHintMessage({
    question: q.prompt,
    correctAnswer: correct,
    hintNumber,
    methodNote,
    workedSteps: q.workedSolution,
  });
  return serve("hint", q, `hint-${hintNumber}`, message, () => fallbackHint(q, methodNote, hintNumber, correct), null);
}

export function getExplanation(
  q: GeneratedQuestion,
  methodNote: string,
  pupilAnswer: string | null,
  attemptId: string,
): Promise<ServedReply> {
  const clean = pupilAnswer ? sanitisePupilAnswer(pupilAnswer) : null;
  const message = buildExplanationMessage({
    question: q.prompt,
    correctAnswer: formatAnswer(q.answer),
    pupilAnswer: clean,
    methodNote,
    workedSteps: q.workedSolution,
  });
  return serve("explanation", q, `wrong:${clean ?? ""}`, message, () => fallbackExplanation(q), attemptId);
}
