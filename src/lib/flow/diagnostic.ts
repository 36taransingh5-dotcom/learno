import type { Rng } from "../math/rng";
import type { Difficulty } from "../questions/types";
import { TOPICS, type TopicSlug } from "../topics";

/**
 * The diagnostic (PRD FR3): 20 questions, at most 2 per topic, easy first.
 *
 * Round 1: one easy (difficulty 1) question on each of the 12 topics, in topic order.
 * Round 2: 8 follow-ups, chosen from round 1:
 *   - a topic answered wrong gets another easy question. A second wrong in a row confirms
 *     the gap, and that topic stops there (PRD: "stops early on 2 wrong in a row").
 *   - a topic answered right gets a harder (difficulty 2) question, to see how secure it is.
 * Wrong topics get follow-ups first, because confirming gaps matters most for targeting practice.
 * Remaining places go to correct topics in a shuffled order, so no topic is always skipped.
 */
export const DIAGNOSTIC_LENGTH = 20;
export const ROUND_ONE_LENGTH = TOPICS.length; // 12
export const ROUND_TWO_LENGTH = DIAGNOSTIC_LENGTH - ROUND_ONE_LENGTH; // 8

export type PlannedItem = { topic: TopicSlug; difficulty: Difficulty };

export function planRoundOne(): PlannedItem[] {
  return TOPICS.map((t) => ({ topic: t.slug, difficulty: 1 }));
}

export function planRoundTwo(roundOne: { topic: TopicSlug; correct: boolean }[], rng: Rng): PlannedItem[] {
  const wrong = roundOne.filter((r) => !r.correct).map((r) => r.topic);
  const right = rng.shuffle(roundOne.filter((r) => r.correct).map((r) => r.topic));
  const plan: PlannedItem[] = [
    ...wrong.map((topic) => ({ topic, difficulty: 1 as Difficulty })),
    ...right.map((topic) => ({ topic, difficulty: 2 as Difficulty })),
  ].slice(0, ROUND_TWO_LENGTH);
  // Keep the follow-ups in topic order so the check feels calm and predictable.
  const order = new Map(TOPICS.map((t, i) => [t.slug, i]));
  return plan.sort((a, b) => order.get(a.topic)! - order.get(b.topic)!);
}

/** The post-test (FR9) is a parallel form: the same templates in the same order, with fresh numbers. */
export function planPostTest<T extends { templateKey: string; topic: TopicSlug; difficulty: Difficulty }>(
  diagnosticItems: readonly T[],
): Pick<T, "templateKey" | "topic" | "difficulty">[] {
  return diagnosticItems.map(({ templateKey, topic, difficulty }) => ({ templateKey, topic, difficulty }));
}
