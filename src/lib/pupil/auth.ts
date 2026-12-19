import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "../supabase/server";
import { PUPIL_SESSION_DAYS, signPupilToken, verifyPupilToken } from "../session/token";

export const PUPIL_COOKIE = "learno_pupil";

export function pupilSecret(): string {
  const secret = process.env.PUPIL_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("PUPIL_SESSION_SECRET is missing or shorter than 16 characters. See .env.example.");
  }
  return secret;
}

/** The signed-in pupil's id, or null. Reads and verifies the signed cookie only. */
export async function getPupilId(): Promise<string | null> {
  await io(); // token expiry and progress use the current time
  const token = (await cookies()).get(PUPIL_COOKIE)?.value;
  return verifyPupilToken(token, pupilSecret());
}

export type CurrentPupil = { id: string; groupId: string; label: string };

/** The signed-in pupil, or a redirect to the code page. The pupil must still exist (groups can be deleted). */
export async function requirePupil(): Promise<CurrentPupil> {
  const id = await getPupilId();
  if (!id) redirect("/start");
  const { data } = await createAdminClient().from("pupils").select("id, group_id, display_label").eq("id", id).maybeSingle();
  if (!data) redirect("/start?gone=1");
  return { id: data.id, groupId: data.group_id, label: data.display_label };
}

/** Sets the pupil cookie. Call only from a Server Action or Route Handler. */
export async function setPupilCookie(pupilId: string): Promise<void> {
  (await cookies()).set(PUPIL_COOKIE, signPupilToken(pupilId, pupilSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PUPIL_SESSION_DAYS * 86400,
  });
}

export async function clearPupilCookie(): Promise<void> {
  (await cookies()).delete(PUPIL_COOKIE);
}
