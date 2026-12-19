"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  addPupils,
  createGroup,
  deleteGroup,
  FacilitatorError,
  getGroup,
  requireFacilitator,
  setAssignedTopic,
  setPostTestOpen,
} from "@/lib/facilitator/service";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error: string | null; sent?: boolean };

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function sendMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: "Enter a valid email address." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback`, shouldCreateUser: true },
  });
  if (error) {
    console.error("magic link failed", error.status);
    return { error: "We could not send the link just now. Please try again in a minute." };
  }
  return { error: null, sent: true };
}

export async function signOutFacilitator(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/facilitator");
}

function failure(error: unknown): FormState {
  if (error instanceof FacilitatorError) return { error: error.message };
  if (error && typeof error === "object" && "digest" in error) throw error; // redirect()
  console.error("facilitator action failed", error instanceof Error ? error.message : "unknown");
  return { error: "Something went wrong. Please try again." };
}

export async function createGroupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const f = await requireFacilitator();
  let id: string;
  try {
    id = await createGroup(f.db, f.userId, String(formData.get("name") ?? ""), Number(formData.get("pupils")));
  } catch (error) {
    return failure(error);
  }
  redirect(`/facilitator/groups/${id}`);
}

export async function addPupilsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const f = await requireFacilitator();
  const groupId = String(formData.get("groupId"));
  try {
    await addPupils(f.db, groupId, Number(formData.get("count")));
  } catch (error) {
    return failure(error);
  }
  revalidatePath(`/facilitator/groups/${groupId}`);
  return { error: null };
}

export async function setPostTestAction(formData: FormData): Promise<void> {
  const f = await requireFacilitator();
  const groupId = String(formData.get("groupId"));
  await getGroup(f.db, groupId);
  await setPostTestOpen(f.db, groupId, formData.get("open") === "true");
  revalidatePath(`/facilitator/groups/${groupId}`);
}

export async function assignTopicAction(formData: FormData): Promise<void> {
  const f = await requireFacilitator();
  const groupId = String(formData.get("groupId"));
  await getGroup(f.db, groupId);
  const raw = String(formData.get("topicId") ?? "");
  await setAssignedTopic(f.db, groupId, raw === "" ? null : Number(raw));
  revalidatePath(`/facilitator/groups/${groupId}`);
}

export async function deleteGroupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const f = await requireFacilitator();
  const groupId = String(formData.get("groupId"));
  try {
    const group = await getGroup(f.db, groupId);
    if (String(formData.get("confirm") ?? "").trim() !== group.name) {
      return { error: "Type the group name exactly to confirm." };
    }
    await deleteGroup(f.db, groupId);
  } catch (error) {
    return failure(error);
  }
  redirect("/facilitator?deleted=1");
}
