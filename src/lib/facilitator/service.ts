import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { generateCode } from "../codes";
import { countThisWeek } from "../flow/dates";
import { groupSummary, pupilResult, type GroupSummary, type PupilResult, type ScoredAttempt } from "../flow/results";
import { masteryBand, type Band } from "../mastery";
import type { Difficulty } from "../questions/types";
import { createClient } from "../supabase/server";
import { TOPICS, type TopicSlug } from "../topics";

/**
 * Facilitator data access. Everything goes through the RLS client (the facilitator's own session),
 * so the database itself keeps each facilitator to their own groups.
 */
type Db = Awaited<ReturnType<typeof createClient>>;

export class FacilitatorError extends Error {}

export const MAX_PUPILS_PER_GROUP = 60;
const topicById = new Map<number, (typeof TOPICS)[number]>(TOPICS.map((t) => [t.id, t]));

export async function getFacilitator(): Promise<{ db: Db; userId: string; email: string } | null> {
  await io(); // the auth client reads the clock: keep this out of the prerendered shell
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { db, userId: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}

export async function requireFacilitator() {
  const f = await getFacilitator();
  if (!f) redirect("/facilitator");
  return f;
}

export type GroupListItem = { id: string; name: string; pupils: number; createdAt: string };

export async function listGroups(db: Db): Promise<GroupListItem[]> {
  const { data, error } = await db.from("groups").select("id, name, created_at").order("created_at", { ascending: false });
  if (error) throw error;
  const { data: pupils } = await db.from("pupils").select("group_id");
  const counts = new Map<string, number>();
  for (const p of pupils ?? []) counts.set(p.group_id, (counts.get(p.group_id) ?? 0) + 1);
  return data.map((g) => ({ id: g.id, name: g.name, pupils: counts.get(g.id) ?? 0, createdAt: g.created_at }));
}

/** Adds pupils labelled "Pupil N", continuing from the highest number in the group. Retries code clashes. */
async function addPupilRows(db: Db, groupId: string, count: number): Promise<void> {
  const { data: existing } = await db.from("pupils").select("display_label").eq("group_id", groupId);
  const used = (existing ?? []).map((p) => Number(p.display_label.replace("Pupil ", "")));
  if (used.length + count > MAX_PUPILS_PER_GROUP) {
    throw new FacilitatorError(`A group can have at most ${MAX_PUPILS_PER_GROUP} pupils.`);
  }
  const start = used.length ? Math.max(...used) + 1 : 1;
  for (let attempt = 0; attempt < 5; attempt++) {
    const codes = new Set<string>();
    while (codes.size < count) codes.add(generateCode());
    const rows = [...codes].map((code, i) => ({ group_id: groupId, code, display_label: `Pupil ${start + i}` }));
    const { error } = await db.from("pupils").insert(rows);
    if (!error) return;
    if (error.code !== "23505") throw error;
    // A code already exists somewhere (1 in millions per code). Try again with fresh codes.
  }
  throw new Error("Could not create unique codes. Please try again.");
}

export async function createGroup(db: Db, userId: string, name: string, pupilCount: number): Promise<string> {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!clean) throw new FacilitatorError("Give the group a name, like “Year 7 Tuesday club”.");
  if (!Number.isInteger(pupilCount) || pupilCount < 1 || pupilCount > MAX_PUPILS_PER_GROUP) {
    throw new FacilitatorError(`Choose between 1 and ${MAX_PUPILS_PER_GROUP} pupils.`);
  }
  const { data, error } = await db.from("groups").insert({ facilitator_id: userId, name: clean }).select("id").single();
  if (error) throw error;
  await addPupilRows(db, data.id, pupilCount);
  return data.id;
}

export async function addPupils(db: Db, groupId: string, count: number): Promise<void> {
  if (!Number.isInteger(count) || count < 1 || count > MAX_PUPILS_PER_GROUP) {
    throw new FacilitatorError(`Choose between 1 and ${MAX_PUPILS_PER_GROUP} pupils.`);
  }
  await getGroup(db, groupId);
  await addPupilRows(db, groupId, count);
}

export async function getGroup(db: Db, groupId: string) {
  if (!/^[0-9a-f-]{36}$/.test(groupId)) throw new FacilitatorError("Group not found.");
  const { data } = await db.from("groups").select("*").eq("id", groupId).maybeSingle();
  if (!data) throw new FacilitatorError("Group not found.");
  return data;
}

export async function setPostTestOpen(db: Db, groupId: string, open: boolean) {
  const { error } = await db.from("groups").update({ post_test_open: open }).eq("id", groupId);
  if (error) throw error;
}

export async function setAssignedTopic(db: Db, groupId: string, topicId: number | null) {
  if (topicId !== null && !topicById.has(topicId)) throw new FacilitatorError("Unknown topic.");
  const { error } = await db.from("groups").update({ assigned_topic_id: topicId }).eq("id", groupId);
  if (error) throw error;
}

export async function deleteGroup(db: Db, groupId: string) {
  const { error } = await db.from("groups").delete().eq("id", groupId);
  if (error) throw error;
}

export type PupilCode = { label: string; code: string };

const byLabel = (a: { display_label: string }, b: { display_label: string }) =>
  Number(a.display_label.slice(6)) - Number(b.display_label.slice(6));

export async function groupCodes(db: Db, groupId: string): Promise<{ groupName: string; codes: PupilCode[] }> {
  const group = await getGroup(db, groupId);
  const { data } = await db.from("pupils").select("display_label, code").eq("group_id", groupId);
  return {
    groupName: group.name,
    codes: (data ?? []).sort(byLabel).map((p) => ({ label: p.display_label, code: p.code })),
  };
}

export type PupilRowView = {
  id: string;
  label: string;
  code: string;
  bands: Band[]; // in TOPICS order
  diagnosticDone: boolean;
  postTestDone: boolean;
  practiceThisWeek: number;
  practiceTotal: number;
  result: PupilResult;
};

export type GroupDashboard = {
  group: { id: string; name: string; postTestOpen: boolean; assignedTopicId: number | null };
  pupils: PupilRowView[];
  /** Pupils weakest (red) per topic, to help pick a topic to assign. */
  redCounts: number[];
  summary: GroupSummary;
};

export async function groupDashboard(db: Db, groupId: string): Promise<GroupDashboard> {
  const group = await getGroup(db, groupId);
  const { data: pupils } = await db.from("pupils").select("id, display_label, code").eq("group_id", groupId);
  const ids = (pupils ?? []).map((p) => p.id);
  const none = ["00000000-0000-0000-0000-000000000000"];
  const [{ data: mastery }, { data: sessions }, { data: attempts }, { data: templates }] = await Promise.all([
    db.from("mastery").select("pupil_id, topic_id, score, attempts_count").in("pupil_id", ids.length ? ids : none),
    db.from("sessions").select("pupil_id, type, completed_at").in("pupil_id", ids.length ? ids : none),
    db
      .from("attempts")
      .select("pupil_id, template_id, correct, context")
      .in("pupil_id", ids.length ? ids : none)
      .in("context", ["diagnostic", "post_test"])
      .order("created_at"),
    db.from("templates").select("id, topic_id, difficulty"),
  ]);
  const templateById = new Map((templates ?? []).map((t) => [t.id, t]));

  const rows: PupilRowView[] = (pupils ?? []).sort(byLabel).map((p) => {
    const m = new Map(
      (mastery ?? []).filter((r) => r.pupil_id === p.id).map((r) => [r.topic_id, { score: Number(r.score), attempts: r.attempts_count }]),
    );
    const s = (sessions ?? []).filter((r) => r.pupil_id === p.id);
    const done = (type: string) => s.some((r) => r.type === type && r.completed_at);
    const practice = s.filter((r) => r.type === "practice" && r.completed_at).map((r) => r.completed_at!);
    const scored = (context: string): ScoredAttempt[] =>
      (attempts ?? [])
        .filter((a) => a.pupil_id === p.id && a.context === context)
        .map((a) => {
          const t = templateById.get(a.template_id)!;
          return { topic: topicById.get(t.topic_id)!.slug as TopicSlug, difficulty: t.difficulty as Difficulty, correct: a.correct };
        });
    return {
      id: p.id,
      label: p.display_label,
      code: p.code,
      bands: TOPICS.map((t) => masteryBand(m.get(t.id) ?? { score: 0.5, attempts: 0 })),
      diagnosticDone: done("diagnostic"),
      postTestDone: done("post_test"),
      practiceThisWeek: countThisWeek(practice),
      practiceTotal: practice.length,
      result: pupilResult(done("diagnostic") ? scored("diagnostic") : [], done("post_test") ? scored("post_test") : []),
    };
  });

  return {
    group: { id: group.id, name: group.name, postTestOpen: group.post_test_open, assignedTopicId: group.assigned_topic_id },
    pupils: rows,
    redCounts: TOPICS.map((_, i) => rows.filter((r) => r.bands[i] === "red").length),
    summary: groupSummary(rows.map((r) => r.result)),
  };
}

const csvCell = (v: string | number | null) => {
  const s = v === null ? "" : String(v);
  // Quote everything and neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export function dashboardCsv(d: GroupDashboard): string {
  const header = [
    "Pupil",
    "Code",
    "Starting check done",
    "Final check done",
    "Practice sessions this week",
    "Practice sessions total",
    ...TOPICS.map((t) => t.name),
    "Weakest topics",
    "Weakest topics before (%)",
    "Weakest topics after (%)",
    "Gain (points)",
  ];
  const lines = d.pupils.map((p) => [
    p.label,
    p.code,
    p.diagnosticDone ? "yes" : "no",
    p.postTestDone ? "yes" : "no",
    p.practiceThisWeek,
    p.practiceTotal,
    ...p.bands.map((b) => (b === "none" ? "" : b)),
    p.result.weakestTopics.map((s) => TOPICS.find((t) => t.slug === s)!.name).join("; "),
    p.result.preWeakPercent,
    p.result.postWeakPercent,
    p.result.gain,
  ]);
  return [header, ...lines].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
