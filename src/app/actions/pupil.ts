"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { normaliseCode } from "@/lib/codes";
import { clearPupilCookie, requirePupil, setPupilCookie } from "@/lib/pupil/auth";
import {
  HOME_NOTICES,
  PupilError,
  requestExplanation,
  requestHint,
  startSession,
  submitAnswer,
  type ExplanationResult,
  type HintResult,
  type SubmitResult,
} from "@/lib/pupil/service";
import { createLimiter } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/server";
import type { SessionType } from "@/lib/supabase/types";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (error instanceof PupilError) return { ok: false, error: error.message };
    // redirect() and notFound() work by throwing; let them through.
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("pupil action failed", error instanceof Error ? error.message : "unknown");
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export type CodeState = { error: string | null };

// 10 wrong codes per 10 minutes from one network address. A class shares one address,
// so this is generous for typos but stops anyone guessing codes.
const codeLimiter = createLimiter(10, 10 * 60 * 1000);

export async function enterCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const h = await headers();
  const key = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!codeLimiter.allowed(key)) return { error: "Too many tries. Wait a few minutes, then check the code with your teacher." };
  const code = normaliseCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "Codes are 6 letters and numbers, like ACD 347." };
  const { data } = await createAdminClient().from("pupils").select("id").eq("code", code).maybeSingle();
  if (!data) {
    codeLimiter.fail(key);
    return { error: "We could not find that code. Check it with your teacher." };
  }
  await setPupilCookie(data.id);
  redirect("/home");
}

export async function signOutPupil(): Promise<void> {
  await clearPupilCookie();
  redirect("/start");
}

/** Only known messages can appear on the home page (no text from the URL is shown). */
function noticeKey(message: string): string {
  const i = (HOME_NOTICES as readonly string[]).indexOf(message);
  return i >= 0 ? String(i) : "x";
}

export async function startSessionAction(formData: FormData): Promise<void> {
  const type = String(formData.get("type")) as SessionType;
  if (!["diagnostic", "practice", "post_test"].includes(type)) redirect("/home");
  const pupil = await requirePupil();
  let id: string;
  try {
    id = await startSession(pupil, type);
  } catch (error) {
    if (error instanceof PupilError) redirect(`/home?notice=${noticeKey(error.message)}`);
    throw error;
  }
  redirect(`/session/${id}`);
}

export async function submitAnswerAction(
  itemId: string,
  answer: string,
  opts: { skip?: boolean; msTaken?: number },
): Promise<ActionResult<SubmitResult>> {
  return run(async () => submitAnswer(await requirePupil(), String(itemId), String(answer ?? ""), {
    skip: !!opts?.skip,
    msTaken: Number(opts?.msTaken) || undefined,
  }));
}

export async function hintAction(itemId: string): Promise<ActionResult<HintResult>> {
  return run(async () => requestHint(await requirePupil(), String(itemId)));
}

export async function explanationAction(itemId: string): Promise<ActionResult<ExplanationResult>> {
  return run(async () => requestExplanation(await requirePupil(), String(itemId)));
}
