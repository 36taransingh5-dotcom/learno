import { difficultyFor, GREEN_MIN_ATTEMPTS, GREEN_SCORE, masteryBand, type MasteryState } from "../mastery";
import type { Rng } from "../math/rng";
import type { Difficulty } from "../questions/types";
import { TOPICS, type TopicSlug } from "../topics";
import type { PlannedItem } from "./diagnostic";

/**
 * A practice session (PRD FR6): 8 questions, about 70% on the 2 weakest topics and 30% review.
 * Here: 6 focus questions (3 on each weakest topic) and 2 review questions, interleaved so
 * the same topic never comes up twice in a row.
 * If the facilitator assigned a topic to the group (FR14), it replaces the second weakest.
 */
export const PRACTICE_LENGTH = 8;
const PATTERN = ["F1", "F2", "F1", "R1", "F2", "F1", "R2", "F2"] as const;

export type MasteryByTopic = Partial<Record<TopicSlug, MasteryState>>;

const order = new Map(TOPICS.map((t, i) => [t.slug, i]));
const stateOf = (m: MasteryByTopic, t: TopicSlug): MasteryState => m[t] ?? { score: 0.5, attempts: 0 };

/** Topics from weakest to strongest: lowest score, then fewest attempts, then topic order. */
export function rankWeakest(mastery: MasteryByTopic): TopicSlug[] {
  return TOPICS.map((t) => t.slug).sort((a, b) => {
    const sa = stateOf(mastery, a);
    const sb = stateOf(mastery, b);
    return sa.score - sb.score || sa.attempts - sb.attempts || order.get(a)! - order.get(b)!;
  });
}

export function planPractice(
  mastery: MasteryByTopic,
  rng: Rng,
  opts: { assignedTopic?: TopicSlug | null } = {},
): PlannedItem[] {
  const ranked = rankWeakest(mastery);
  // Prefer topics that are not yet green for focus.
  const notGreen = ranked.filter((t) => masteryBand(stateOf(mastery, t)) !== "green");
  const focusPool = notGreen.length >= 2 ? notGreen : ranked;
  let focus: TopicSlug[] = focusPool.slice(0, 2);
  if (opts.assignedTopic) {
    focus = [opts.assignedTopic, focusPool.find((t) => t !== opts.assignedTopic)!];
  }

  // Review: pick from the strongest topics (green first), randomly among the top four.
  const others = ranked.filter((t) => !focus.includes(t)).reverse();
  const strongest = others.slice(0, Math.min(4, others.length));
  const review = rng.shuffle(strongest).slice(0, 2);
  while (review.length < 2) review.push(focus[review.length % 2]);

  const slots: Record<(typeof PATTERN)[number], TopicSlug> = {
    F1: focus[0],
    F2: focus[1],
    R1: review[0],
    R2: review[1],
  };
  return PATTERN.map((slot) => {
    const topic = slots[slot];
    return { topic, difficulty: difficultyFor(stateOf(mastery, topic).score) as Difficulty };
  });
}

/** Whether a topic counts as "secure" for display. */
export function isSecure(state: MasteryState): boolean {
  return state.score >= GREEN_SCORE && state.attempts >= GREEN_MIN_ATTEMPTS;
}
