"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cleanupOldDemos, createDemoPupil, createDemoTeacher, DemoError, fillDemoStartingCheck } from "@/lib/demo/service";
import { requirePupil, setPupilCookie } from "@/lib/pupil/auth";
import { createLimiter } from "@/lib/rate-limit";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type DemoState = { error: string | null };

// 6 demos an hour from one network address (in memory only, never stored or logged).
const demoLimiter = createLimiter(6, 60 * 60 * 1000);

async function guard(): Promise<string | null> {
  const h = await headers();
  const key = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!demoLimiter.allowed(key)) return "You have started a lot of demos. Please wait a while and try again.";
  demoLimiter.fail(key);
  after(() => cleanupOldDemos().catch(() => console.warn("[demo] cleanup error")));
  return null;
}

function failed(error: unknown): DemoState {
  if (error instanceof DemoError) return { error: error.message };
  console.error("demo failed", error instanceof Error ? error.message : "unknown");
  return { error: "The demo could not start just now. Please try again." };
}

/** Signs in as a new demo pupil (fresh, starting check not done) and opens their home page. */
export async function startPupilDemo(): Promise<DemoState> {
  const blocked = await guard();
  if (blocked) return { error: blocked };
  try {
    await setPupilCookie(await createDemoPupil());
  } catch (error) {
    return failed(error);
  }
  redirect("/home");
}

/** Signs in as a new demo teacher with a simulated class, without any email. */
export async function startTeacherDemo(): Promise<DemoState> {
  const blocked = await guard();
  if (blocked) return { error: blocked };
  try {
    const email = await createDemoTeacher();
    // A one-time sign-in token made on the server and used at once: no email is sent.
    const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "magiclink", email });
    if (error || !data.properties?.hashed_token) throw error ?? new Error("no token");
    const supabase = await createClient();
    const verified = await supabase.auth.verifyOtp({ token_hash: data.properties.hashed_token, type: "magiclink" });
    if (verified.error) throw verified.error;
  } catch (error) {
    return failed(error);
  }
  redirect("/facilitator");
}

/** Demo pupils only: fills in the starting check so practice opens straight away. */
export async function fillDemoCheckAction(): Promise<void> {
  const pupil = await requirePupil();
  try {
    await fillDemoStartingCheck(pupil);
  } catch (error) {
    if (!(error instanceof DemoError)) console.error("demo fill failed", error instanceof Error ? error.message : "unknown");
  }
  redirect("/home");
}
