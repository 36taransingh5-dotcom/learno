import "server-only";
import { randomUUID } from "node:crypto";
import { generateCode } from "../codes";
import { createRng, randomSeed } from "../math/rng";
import { createAdminClient } from "../supabase/server";
import type { Database } from "../supabase/types";
import { TOPICS, type TopicSlug } from "../topics";
import { demoClassProfiles, randomAbility, simulatePupil, type SimPupil } from "./simulate";

/**
 * Demo mode. Each "Try the demo" click makes a hidden throwaway auth user (listed in demo_accounts)
 * that owns a demo group. Nothing here is real pupil data: labels are "Pupil N" and results are
 * simulated. Demo accounts are deleted after DEMO_TTL_HOURS; deleting the auth user cascades to
 * everything it owns.
 */

type Db = ReturnType<typeof createAdminClient>;
type Insert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];

export class DemoError extends Error {}

export const DEMO_TTL_HOURS = 24;
/** Stop making demos if this many exist (abuse guard; old ones are cleaned up as new ones start). */
const MAX_LIVE_DEMOS = 500;
const DEMO_CLASS_SIZE = 12;
const topicIdBySlug = new Map<TopicSlug, number>(TOPICS.map((t) => [t.slug, t.id]));

async function templateIdByKey(db: Db): Promise<Map<string, string>> {
  const { data, error } = await db.from("templates").select("id, generator_key").eq("active", true);
  if (error) throw error;
  return new Map(data.map((r) => [r.generator_key, r.id]));
}

/** A new hidden demo account. The signup trigger creates its facilitator row. */
async function createDemoUser(db: Db): Promise<{ userId: string; email: string }> {
  const since = new Date(Date.now() - DEMO_TTL_HOURS * 3_600_000).toISOString();
  const { count } = await db.from("demo_accounts").select("user_id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= MAX_LIVE_DEMOS) throw new DemoError("Lots of people are trying the demo right now. Please try again later.");

  // example.com never receives mail, and generateLink (below) sends none.
  const email = `demo-${randomUUID()}@example.com`;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { demo: true } });
  if (error || !data.user) throw error ?? new Error("Could not create demo user");
  const { error: markError } = await db.from("demo_accounts").insert({ user_id: data.user.id });
  if (markError) {
    await db.auth.admin.deleteUser(data.user.id);
    throw markError;
  }
  return { userId: data.user.id, email };
}

async function insertPupils(db: Db, groupId: string, count: number): Promise<string[]> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const codes = new Set<string>();
    while (codes.size < count) codes.add(generateCode());
    const rows = [...codes].map((code, i) => ({ id: randomUUID(), group_id: groupId, code, display_label: `Pupil ${i + 1}` }));
    const { error } = await db.from("pupils").insert(rows);
    if (!error) return rows.map((r) => r.id);
    if (error.code !== "23505") throw error;
  }
  throw new Error("Could not create unique codes");
}

async function insertChunked<T extends object>(insert: (rows: T[]) => PromiseLike<{ error: unknown }>, rows: T[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await insert(rows.slice(i, i + 500));
    if (error) throw error;
  }
}

/** Writes simulated histories exactly as the live answering code would have written them. */
async function writeSimulated(db: Db, histories: { pupilId: string; sim: SimPupil }[]) {
  const ids = await templateIdByKey(db);
  const sessions: Insert<"sessions">[] = [];
  const items: Insert<"session_items">[] = [];
  const attempts: Insert<"attempts">[] = [];
  const mastery: Insert<"mastery">[] = [];
  for (const { pupilId, sim } of histories) {
    for (const s of sim.sessions) {
      const sessionId = randomUUID();
      const correct = s.items.filter((i) => i.correct).length;
      sessions.push({
        id: sessionId,
        pupil_id: pupilId,
        type: s.type,
        started_at: s.startedAt.toISOString(),
        completed_at: s.completedAt.toISOString(),
        score: Math.round((10000 * correct) / s.items.length) / 10000,
      });
      s.items.forEach((it, i) => {
        const itemId = randomUUID();
        const templateId = ids.get(it.templateKey);
        if (!templateId) throw new Error(`Template ${it.templateKey} is not in the database`);
        items.push({
          id: itemId,
          session_id: sessionId,
          position: i + 1,
          template_id: templateId,
          topic_id: topicIdBySlug.get(it.topic)!,
          difficulty: it.difficulty,
          params: it.params,
          hints_served: it.hintsUsed,
          shown_at: it.answeredAt.toISOString(),
        });
        attempts.push({
          pupil_id: pupilId,
          session_id: sessionId,
          session_item_id: itemId,
          template_id: templateId,
          params: it.params,
          answer_given: it.answer,
          correct: it.correct,
          hints_used: it.hintsUsed,
          ms_taken: 20_000 + Math.round(Math.random() * 40_000),
          context: s.type,
          created_at: it.answeredAt.toISOString(),
        });
      });
    }
    for (const [slug, m] of Object.entries(sim.mastery)) {
      mastery.push({
        pupil_id: pupilId,
        topic_id: topicIdBySlug.get(slug as TopicSlug)!,
        score: Math.round(m.score * 10000) / 10000,
        attempts_count: m.attempts,
        updated_at: new Date().toISOString(),
      });
    }
  }
  await insertChunked((r) => db.from("sessions").insert(r), sessions);
  await insertChunked((r) => db.from("session_items").insert(r), items);
  await insertChunked((r) => db.from("attempts").insert(r), attempts);
  await insertChunked((r) => db.from("mastery").upsert(r), mastery);
}

/** A demo teacher with a sample class of 12 simulated pupils. Returns the email to sign in as. */
export async function createDemoTeacher(): Promise<string> {
  const db = createAdminClient();
  const { userId, email } = await createDemoUser(db);
  const { data: group, error } = await db
    .from("groups")
    .insert({ facilitator_id: userId, name: "Demo class 7B", post_test_open: true })
    .select("id")
    .single();
  if (error) throw error;
  const pupilIds = await insertPupils(db, group.id, DEMO_CLASS_SIZE);
  const rng = createRng(randomSeed());
  const histories = demoClassProfiles(rng, DEMO_CLASS_SIZE).flatMap((profile, i) =>
    profile ? [{ pupilId: pupilIds[i], sim: simulatePupil(profile, rng) }] : [],
  );
  await writeSimulated(db, histories);
  return email;
}

/** A demo pupil on their own, starting from scratch. Returns the pupil id to sign in as. */
export async function createDemoPupil(): Promise<string> {
  const db = createAdminClient();
  const { userId } = await createDemoUser(db);
  const { data: group, error } = await db.from("groups").insert({ facilitator_id: userId, name: "Pupil demo" }).select("id").single();
  if (error) throw error;
  const [pupilId] = await insertPupils(db, group.id, 1);
  return pupilId;
}

export async function isDemoUser(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("demo_accounts").select("user_id").eq("user_id", userId).maybeSingle();
  return !!data;
}

export async function isDemoGroup(groupId: string): Promise<boolean> {
  const db = createAdminClient();
  const { data: group } = await db.from("groups").select("facilitator_id").eq("id", groupId).maybeSingle();
  return group ? isDemoUser(group.facilitator_id) : false;
}

/** Demo pupils only: fills in the starting check with simulated answers, so practice opens at once. */
export async function fillDemoStartingCheck(pupil: { id: string; groupId: string }): Promise<void> {
  if (!(await isDemoGroup(pupil.groupId))) throw new DemoError("Only demo pupils can skip the starting check.");
  const db = createAdminClient();
  const { data: diagnostic } = await db
    .from("sessions")
    .select("id, completed_at")
    .eq("pupil_id", pupil.id)
    .eq("type", "diagnostic")
    .maybeSingle();
  if (diagnostic?.completed_at) return;
  if (diagnostic) {
    // Throw away a half-done check (and the mastery it produced) before filling in a whole one.
    await db.from("sessions").delete().eq("id", diagnostic.id);
    await db.from("mastery").delete().eq("pupil_id", pupil.id);
  }
  const rng = createRng(randomSeed());
  const sim = simulatePupil({ ability: randomAbility(rng, 0.5), startDaysAgo: 0, practiceSessions: 0, postTest: false }, rng);
  await writeSimulated(db, [{ pupilId: pupil.id, sim }]);
}

/** Deletes demo accounts older than DEMO_TTL_HOURS (a few at a time; runs after each new demo). */
export async function cleanupOldDemos(limit = 20): Promise<void> {
  const db = createAdminClient();
  const cutoff = new Date(Date.now() - DEMO_TTL_HOURS * 3_600_000).toISOString();
  const { data } = await db.from("demo_accounts").select("user_id").lt("created_at", cutoff).limit(limit);
  for (const { user_id } of data ?? []) {
    const { error } = await db.auth.admin.deleteUser(user_id);
    if (error) console.warn("[demo] cleanup failed", error.status);
  }
}
