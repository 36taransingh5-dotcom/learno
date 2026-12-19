import "server-only";
import { getExplanation, getHint } from "../ai/service";
import { checkAnswer, formatAnswer, MAX_ANSWER_LENGTH, type AnswerSpec } from "../checker";
import { computeStreak, countThisWeek } from "../flow/dates";
import { DIAGNOSTIC_LENGTH, planRoundOne, planRoundTwo, ROUND_ONE_LENGTH, type PlannedItem } from "../flow/diagnostic";
import { planPractice, type MasteryByTopic } from "../flow/practice";
import { masteryBand, updateMastery, type Band } from "../mastery";
import { createRng, randomSeed } from "../math/rng";
import { generateQuestion, getTemplate, rebuildQuestion, templatesFor, type GeneratedQuestion } from "../questions";
import type { Difficulty, Params } from "../questions/types";
import { renderMathText } from "../render/math";
import { toSpeech } from "../speech";
import { createAdminClient } from "../supabase/server";
import type { SessionRow, SessionType } from "../supabase/types";
import { TOPICS, type TopicSlug } from "../topics";
import type { CurrentPupil } from "./auth";

type Db = ReturnType<typeof createAdminClient>;

export class PupilError extends Error {}

/** Messages that may be shown on the home page after a start fails (by index, never free text). */
export const HOME_NOTICES = [
  "Finish the starting check first.",
  "The final check is not open yet.",
  "You have already done the final check.",
] as const;

const topicById = new Map<number, (typeof TOPICS)[number]>(TOPICS.map((t) => [t.id, t]));
const topicBySlug = new Map<TopicSlug, (typeof TOPICS)[number]>(TOPICS.map((t) => [t.slug, t]));

// ---------------------------------------------------------------- templates (code <-> database ids)

type TemplateIds = { idByKey: Map<string, string>; keyById: Map<string, string> };
let templateIds: TemplateIds | null = null;

async function loadTemplateIds(db: Db): Promise<TemplateIds> {
  if (templateIds) return templateIds;
  const { data, error } = await db.from("templates").select("id, generator_key").eq("active", true);
  if (error) throw error;
  const ids: TemplateIds = { idByKey: new Map(), keyById: new Map() };
  for (const row of data) {
    ids.idByKey.set(row.generator_key, row.id);
    ids.keyById.set(row.id, row.generator_key);
  }
  if (ids.idByKey.size === 0) throw new Error("No templates in the database. Run supabase/seed_templates.sql.");
  templateIds = ids;
  return ids;
}

// ---------------------------------------------------------------- views sent to the browser

/** What the browser gets for one question. Never the answer: only how to type it. */
export type ItemView = {
  id: string;
  position: number;
  topicName: string;
  promptHtml: string;
  speech: string;
  answerHelp: string;
  unit: string | null;
  answered: boolean;
};

export type SessionView = {
  id: string;
  type: SessionType;
  total: number;
  answered: number;
  completed: boolean;
  items: ItemView[];
};

function answerHelp(spec: AnswerSpec): { help: string; unit: string | null } {
  switch (spec.kind) {
    case "percent":
      return { help: "Type a percentage, like 35%", unit: null };
    case "ratio":
      return { help: "Type a ratio, like 2:3", unit: null };
    case "expression":
      return { help: "Type an expression, like 3x + 2", unit: null };
    case "numeric": {
      const unit = spec.unit ?? null;
      if (spec.accept === "simplest-fraction") return { help: "Type a fraction in its simplest form, like 3/4", unit };
      if (spec.accept === "fraction") return { help: "Type a fraction, like 3/4", unit };
      if (spec.accept === "decimal") return { help: "Type a number, like 4.25", unit };
      return { help: "Type a number. Fractions like 3/4 are fine too.", unit };
    }
  }
}

function itemView(row: { id: string; position: number; topic_id: number; template_id: string; params: unknown }, keys: TemplateIds, answered: boolean): ItemView {
  const q = rebuildQuestion(keys.keyById.get(row.template_id)!, row.params as Params);
  const { help, unit } = answerHelp(q.answer);
  return {
    id: row.id,
    position: row.position,
    topicName: topicById.get(row.topic_id)!.name,
    promptHtml: renderMathText(q.prompt),
    speech: toSpeech(q.prompt),
    answerHelp: help,
    unit,
    answered,
  };
}

// ---------------------------------------------------------------- starting sessions

async function insertItems(
  db: Db,
  sessionId: string,
  firstPosition: number,
  planned: (PlannedItem | { templateKey: string })[],
  usedPrompts: Set<string> = new Set(),
) {
  const keys = await loadTemplateIds(db);
  const rows = planned.map((p, i) => {
    const template = "templateKey" in p ? getTemplate(p.templateKey) : templatesFor(p.topic, p.difficulty)[0];
    // Avoid showing the exact same question twice in one session.
    let q: GeneratedQuestion = generateQuestion(template, randomSeed());
    for (let tries = 0; tries < 8 && usedPrompts.has(q.prompt); tries++) q = generateQuestion(template, randomSeed());
    usedPrompts.add(q.prompt);
    const templateId = keys.idByKey.get(template.key);
    if (!templateId) throw new Error(`Template ${template.key} is not in the database. Run npm run content and the seed.`);
    return {
      session_id: sessionId,
      position: firstPosition + i,
      template_id: templateId,
      topic_id: topicBySlug.get(template.topic)!.id,
      difficulty: template.difficulty,
      params: q.params,
    };
  });
  const { error } = await db.from("session_items").insert(rows);
  if (error) throw error;
}

async function pupilSessions(db: Db, pupilId: string): Promise<SessionRow[]> {
  const { data, error } = await db.from("sessions").select("*").eq("pupil_id", pupilId).order("started_at");
  if (error) throw error;
  return data;
}

async function createSession(db: Db, pupilId: string, type: SessionType): Promise<string | null> {
  const { data, error } = await db.from("sessions").insert({ pupil_id: pupilId, type }).select("id").single();
  if (error) {
    if (error.code === "23505") return null; // a parallel tap already created it
    throw error;
  }
  return data.id;
}

/** Starts (or resumes) the pupil's next session of this type. Returns its id. */
export async function startSession(pupil: CurrentPupil, type: SessionType): Promise<string> {
  const db = createAdminClient();
  const sessions = await pupilSessions(db, pupil.id);
  const diagnostic = sessions.find((s) => s.type === "diagnostic");
  const open = sessions.find((s) => s.type === type && !s.completed_at);
  if (open) return open.id;

  if (type === "diagnostic") {
    if (diagnostic) return diagnostic.id;
    const id = await createSession(db, pupil.id, "diagnostic");
    if (!id) return (await pupilSessions(db, pupil.id)).find((s) => s.type === "diagnostic")!.id;
    await insertItems(db, id, 1, planRoundOne());
    return id;
  }

  if (!diagnostic?.completed_at) throw new PupilError("Finish the starting check first.");

  if (type === "post_test") {
    const { data: group } = await db.from("groups").select("post_test_open").eq("id", pupil.groupId).single();
    if (!group?.post_test_open) throw new PupilError("The final check is not open yet.");
    if (sessions.some((s) => s.type === "post_test")) throw new PupilError("You have already done the final check.");
    const { data: items, error } = await db
      .from("session_items")
      .select("template_id, position")
      .eq("session_id", diagnostic.id)
      .order("position");
    if (error) throw error;
    const keys = await loadTemplateIds(db);
    const id = await createSession(db, pupil.id, "post_test");
    if (!id) return (await pupilSessions(db, pupil.id)).find((s) => s.type === "post_test")!.id;
    // Parallel form (FR9): the same templates in the same order, with fresh numbers.
    await insertItems(db, id, 1, items.map((i) => ({ templateKey: keys.keyById.get(i.template_id)! })));
    return id;
  }

  // Practice.
  const [{ data: masteryRows }, { data: group }] = await Promise.all([
    db.from("mastery").select("topic_id, score, attempts_count").eq("pupil_id", pupil.id),
    db.from("groups").select("assigned_topic_id").eq("id", pupil.groupId).single(),
  ]);
  const mastery: MasteryByTopic = {};
  for (const m of masteryRows ?? []) {
    mastery[topicById.get(m.topic_id)!.slug] = { score: Number(m.score), attempts: m.attempts_count };
  }
  const assigned = group?.assigned_topic_id ? topicById.get(group.assigned_topic_id)?.slug : null;
  const plan = planPractice(mastery, createRng(randomSeed()), { assignedTopic: assigned });
  const id = await createSession(db, pupil.id, "practice");
  if (!id) throw new Error("Could not start practice.");
  await insertItems(db, id, 1, plan);
  return id;
}

// ---------------------------------------------------------------- reading a session

async function ownedSession(db: Db, pupilId: string, sessionId: string): Promise<SessionRow> {
  if (!/^[0-9a-f-]{36}$/.test(sessionId)) throw new PupilError("Session not found.");
  const { data } = await db.from("sessions").select("*").eq("id", sessionId).eq("pupil_id", pupilId).maybeSingle();
  if (!data) throw new PupilError("Session not found.");
  return data;
}

const plannedTotal = (type: SessionType, itemCount: number) => (type === "diagnostic" ? DIAGNOSTIC_LENGTH : itemCount);

export async function getSessionView(pupil: CurrentPupil, sessionId: string): Promise<SessionView> {
  const db = createAdminClient();
  const session = await ownedSession(db, pupil.id, sessionId);
  const keys = await loadTemplateIds(db);
  const [{ data: items, error }, { data: attempts }] = await Promise.all([
    db.from("session_items").select("id, position, topic_id, template_id, params").eq("session_id", sessionId).order("position"),
    db.from("attempts").select("session_item_id").eq("session_id", sessionId),
  ]);
  if (error) throw error;
  const answeredIds = new Set((attempts ?? []).map((a) => a.session_item_id));
  return {
    id: session.id,
    type: session.type,
    total: plannedTotal(session.type, items.length),
    answered: answeredIds.size,
    completed: !!session.completed_at,
    items: items.map((row) => itemView(row, keys, answeredIds.has(row.id))),
  };
}

// ---------------------------------------------------------------- answering

export type SubmitResult =
  | { status: "unreadable" }
  | {
      status: "recorded";
      /** Practice only: right or wrong, with the worked solution. Checks give no feedback. */
      feedback: null | { correct: boolean; correctAnswer: string; note: string | null; stepsHtml: string[] };
      newItems: ItemView[];
      done: boolean;
    };

const NOTE_TEXT: Record<string, string> = {
  "not-simplest": "That is the right value, but it can be simplified further.",
  "wrong-form": "Check the form the question asks for.",
  "not-simplified": "That is right, but collect the like terms to simplify it fully.",
};

async function loadItem(db: Db, pupilId: string, itemId: string) {
  if (!/^[0-9a-f-]{36}$/.test(itemId)) throw new PupilError("Question not found.");
  const { data: item } = await db.from("session_items").select("*").eq("id", itemId).maybeSingle();
  if (!item) throw new PupilError("Question not found.");
  const session = await ownedSession(db, pupilId, item.session_id);
  const keys = await loadTemplateIds(db);
  const templateKey = keys.keyById.get(item.template_id)!;
  const params = item.params as Params;
  const question: GeneratedQuestion = {
    ...rebuildQuestion(templateKey, params),
    templateKey,
    params,
    topic: topicById.get(item.topic_id)!.slug,
    difficulty: item.difficulty as Difficulty,
  };
  return { item, session, question, explanationStyle: getTemplate(templateKey).explanationStyle };
}

export async function submitAnswer(
  pupil: CurrentPupil,
  itemId: string,
  rawAnswer: string,
  opts: { skip?: boolean; msTaken?: number } = {},
): Promise<SubmitResult> {
  const db = createAdminClient();
  const { item, session, question } = await loadItem(db, pupil.id, itemId);
  if (session.completed_at) throw new PupilError("This session is finished.");

  const { data: earlier, error: earlierError } = await db
    .from("attempts")
    .select("session_item_id, correct")
    .eq("session_id", session.id);
  if (earlierError) throw earlierError;
  if (earlier.some((a) => a.session_item_id === item.id)) throw new PupilError("Already answered.");
  if (item.position !== earlier.length + 1) throw new PupilError("Answer the questions in order.");

  const skip = !!opts.skip && session.type !== "practice";
  const answer = skip ? "" : rawAnswer.slice(0, MAX_ANSWER_LENGTH);
  let correct = false;
  let note: string | null = null;
  if (!skip) {
    const result = checkAnswer(question.answer, answer);
    if (result.status === "unreadable") return { status: "unreadable" };
    correct = result.status === "correct";
    note = result.note ? NOTE_TEXT[result.note] ?? null : null;
  }

  const msTaken = opts.msTaken && opts.msTaken > 0 ? Math.min(Math.round(opts.msTaken), 3_600_000) : null;
  const { error: insertError } = await db.from("attempts").insert({
    pupil_id: pupil.id,
    session_id: session.id,
    session_item_id: item.id,
    template_id: item.template_id,
    params: item.params,
    answer_given: answer,
    correct,
    hints_used: item.hints_served,
    ms_taken: msTaken,
    context: session.type,
  });
  if (insertError) {
    if (insertError.code === "23505") throw new PupilError("Already answered.");
    throw insertError;
  }

  // Mastery (PRD rule) from every recorded answer.
  const { data: m } = await db
    .from("mastery")
    .select("score, attempts_count")
    .eq("pupil_id", pupil.id)
    .eq("topic_id", item.topic_id)
    .maybeSingle();
  const next = updateMastery(
    { score: m ? Number(m.score) : 0.5, attempts: m?.attempts_count ?? 0 },
    { correct, difficulty: item.difficulty as Difficulty, hintsUsed: item.hints_served },
  );
  await db.from("mastery").upsert({
    pupil_id: pupil.id,
    topic_id: item.topic_id,
    score: next.score,
    attempts_count: next.attempts,
    updated_at: new Date().toISOString(),
  });

  const answeredCount = earlier.length + 1;
  let newItems: ItemView[] = [];

  // Diagnostic round two, planned from round one's answers.
  if (session.type === "diagnostic" && answeredCount === ROUND_ONE_LENGTH) {
    const { data: roundOne } = await db
      .from("session_items")
      .select("id, topic_id, position")
      .eq("session_id", session.id)
      .order("position");
    const correctById = new Map([...earlier, { session_item_id: item.id, correct }].map((a) => [a.session_item_id, a.correct]));
    const plan = planRoundTwo(
      (roundOne ?? []).map((r) => ({ topic: topicById.get(r.topic_id)!.slug, correct: !!correctById.get(r.id) })),
      createRng(randomSeed()),
    );
    await insertItems(db, session.id, ROUND_ONE_LENGTH + 1, plan);
    const keys = await loadTemplateIds(db);
    const { data: added } = await db
      .from("session_items")
      .select("id, position, topic_id, template_id, params")
      .eq("session_id", session.id)
      .gt("position", ROUND_ONE_LENGTH)
      .order("position");
    newItems = (added ?? []).map((row) => itemView(row, keys, false));
  }

  const { count: itemCount } = await db
    .from("session_items")
    .select("id", { count: "exact", head: true })
    .eq("session_id", session.id);
  const total = plannedTotal(session.type, itemCount ?? 0);
  const done = answeredCount >= total;
  if (done) {
    const correctCount = earlier.filter((a) => a.correct).length + (correct ? 1 : 0);
    await db
      .from("sessions")
      .update({ completed_at: new Date().toISOString(), score: Math.round((10000 * correctCount) / total) / 10000 })
      .eq("id", session.id)
      .is("completed_at", null);
  }

  const feedback =
    session.type === "practice"
      ? {
          correct,
          correctAnswer: formatAnswer(question.answer),
          note,
          stepsHtml: question.workedSolution.filter((s) => !s.startsWith("Answer:")).map(renderMathText),
        }
      : null;
  return { status: "recorded", feedback, newItems, done };
}

// ---------------------------------------------------------------- hints and explanations (practice only)

export type HintResult = { hintNumber: 1 | 2; html: string; ai: boolean };

export async function requestHint(pupil: CurrentPupil, itemId: string): Promise<HintResult> {
  const db = createAdminClient();
  const { item, session, question, explanationStyle } = await loadItem(db, pupil.id, itemId);
  if (session.type !== "practice" || session.completed_at) throw new PupilError("Hints are for practice only.");
  const { count } = await db.from("attempts").select("id", { count: "exact", head: true }).eq("session_item_id", item.id);
  if (count) throw new PupilError("Already answered.");
  if (item.hints_served >= 2) throw new PupilError("No more hints for this one.");
  const hintNumber = (item.hints_served + 1) as 1 | 2;
  // Only count the hint if nobody else counted it first.
  const { data: updated } = await db
    .from("session_items")
    .update({ hints_served: hintNumber })
    .eq("id", item.id)
    .eq("hints_served", item.hints_served)
    .select("id");
  if (!updated?.length) throw new PupilError("Try again.");
  const reply = await getHint(question, explanationStyle, hintNumber);
  // ai: written by the model (now or cached earlier); false means the stored hint written in advance.
  return { hintNumber, html: renderMathText(reply.text), ai: reply.source !== "fallback" };
}

export type ExplanationResult = { html: string; stepsHtml: string[]; ai: boolean };

export async function requestExplanation(pupil: CurrentPupil, itemId: string): Promise<ExplanationResult> {
  const db = createAdminClient();
  const { item, session, question, explanationStyle } = await loadItem(db, pupil.id, itemId);
  if (session.type !== "practice") throw new PupilError("Explanations are for practice only.");
  const { data: attempt } = await db
    .from("attempts")
    .select("id, answer_given, correct")
    .eq("session_item_id", item.id)
    .maybeSingle();
  if (!attempt || attempt.correct) throw new PupilError("Explanations come after a wrong answer.");
  const reply = await getExplanation(question, explanationStyle, attempt.answer_given || null, attempt.id);
  return { html: renderMathText(reply.text), stepsHtml: reply.steps.map(renderMathText), ai: reply.source !== "fallback" };
}

// ---------------------------------------------------------------- home and progress

export type TopicProgress = { slug: TopicSlug; name: string; band: Band };

export type PupilHome = {
  label: string;
  diagnostic: "not-started" | "in-progress" | "done";
  openSessionId: string | null;
  openSessionType: SessionType | null;
  postTest: "closed" | "open" | "done";
  practiceDone: number;
  practiceThisWeek: number;
  streak: number;
  topics: TopicProgress[];
  lastScore: { type: SessionType; percent: number } | null;
};

export async function getPupilHome(pupil: CurrentPupil): Promise<PupilHome> {
  const db = createAdminClient();
  const [sessions, { data: masteryRows }, { data: group }] = await Promise.all([
    pupilSessions(db, pupil.id),
    db.from("mastery").select("topic_id, score, attempts_count").eq("pupil_id", pupil.id),
    db.from("groups").select("post_test_open").eq("id", pupil.groupId).single(),
  ]);
  const diagnostic = sessions.find((s) => s.type === "diagnostic");
  const postTest = sessions.find((s) => s.type === "post_test");
  const open = [...sessions].reverse().find((s) => !s.completed_at) ?? null;
  const completed = sessions.filter((s) => s.completed_at);
  const practice = completed.filter((s) => s.type === "practice");
  const mastery = new Map((masteryRows ?? []).map((m) => [m.topic_id, { score: Number(m.score), attempts: m.attempts_count }]));
  const last = completed.at(-1);
  return {
    label: pupil.label,
    diagnostic: !diagnostic ? "not-started" : diagnostic.completed_at ? "done" : "in-progress",
    openSessionId: open?.id ?? null,
    openSessionType: open?.type ?? null,
    postTest: postTest?.completed_at ? "done" : group?.post_test_open ? "open" : "closed",
    practiceDone: practice.length,
    practiceThisWeek: countThisWeek(practice.map((s) => s.completed_at!)),
    streak: computeStreak(completed.map((s) => s.completed_at!)),
    topics: TOPICS.map((t) => ({ slug: t.slug, name: t.name, band: masteryBand(mastery.get(t.id) ?? { score: 0.5, attempts: 0 }) })),
    lastScore: last ? { type: last.type, percent: Math.round(100 * Number(last.score ?? 0)) } : null,
  };
}

export type SessionSummary = {
  type: SessionType;
  correct: number;
  total: number;
  topics: string[];
};

export async function getSessionSummary(pupil: CurrentPupil, sessionId: string): Promise<SessionSummary> {
  const db = createAdminClient();
  const session = await ownedSession(db, pupil.id, sessionId);
  const [{ data: attempts }, { data: items }] = await Promise.all([
    db.from("attempts").select("correct").eq("session_id", sessionId),
    db.from("session_items").select("topic_id").eq("session_id", sessionId),
  ]);
  const topicIds = [...new Set((items ?? []).map((i) => i.topic_id))];
  return {
    type: session.type,
    correct: (attempts ?? []).filter((a) => a.correct).length,
    total: (attempts ?? []).length,
    topics: topicIds.map((id) => topicById.get(id)!.name),
  };
}
