import { replayMastery } from "../mastery";
import type { Difficulty } from "../questions/types";
import { TOPICS, type TopicSlug } from "../topics";

/**
 * Pre-test to post-test gain (PRD success metric): for each pupil's 3 weakest diagnostic topics,
 * the share of those questions answered correctly in the post-test minus the share in the diagnostic,
 * in percentage points. The post-test uses the same templates in the same order, so the two
 * shares cover the same number of questions.
 */
export type ScoredAttempt = { topic: TopicSlug; difficulty: Difficulty; correct: boolean };

export type PupilResult = {
  weakestTopics: TopicSlug[];
  preWeakPercent: number | null;
  postWeakPercent: number | null;
  /** Post minus pre on the weakest topics, in percentage points. Null until both are done. */
  gain: number | null;
  preOverallPercent: number | null;
  postOverallPercent: number | null;
};

const order = new Map(TOPICS.map((t, i) => [t.slug, i]));

/** The 3 topics the diagnostic showed as weakest: lowest replayed mastery, then topic order. */
export function weakestFromDiagnostic(diagnostic: readonly ScoredAttempt[], count = 3): TopicSlug[] {
  const byTopic = new Map<TopicSlug, ScoredAttempt[]>();
  for (const a of diagnostic) byTopic.set(a.topic, [...(byTopic.get(a.topic) ?? []), a]);
  return [...byTopic.entries()]
    .map(([topic, attempts]) => ({
      topic,
      score: replayMastery(attempts.map((a) => ({ correct: a.correct, difficulty: a.difficulty, hintsUsed: 0 }))).score,
    }))
    .sort((a, b) => a.score - b.score || order.get(a.topic)! - order.get(b.topic)!)
    .slice(0, count)
    .map((x) => x.topic);
}

const percent = (xs: readonly ScoredAttempt[]) =>
  xs.length === 0 ? null : Math.round((1000 * xs.filter((x) => x.correct).length) / xs.length) / 10;

export function pupilResult(diagnostic: readonly ScoredAttempt[], postTest: readonly ScoredAttempt[]): PupilResult {
  const weakestTopics = diagnostic.length ? weakestFromDiagnostic(diagnostic) : [];
  const inWeak = (a: ScoredAttempt) => weakestTopics.includes(a.topic);
  const preWeakPercent = percent(diagnostic.filter(inWeak));
  const postWeakPercent = postTest.length ? percent(postTest.filter(inWeak)) : null;
  return {
    weakestTopics,
    preWeakPercent,
    postWeakPercent,
    gain:
      preWeakPercent !== null && postWeakPercent !== null ? Math.round((postWeakPercent - preWeakPercent) * 10) / 10 : null,
    preOverallPercent: percent(diagnostic),
    postOverallPercent: postTest.length ? percent(postTest) : null,
  };
}

export type GroupSummary = { pupilsWithBoth: number; averageGain: number | null; averagePre: number | null; averagePost: number | null };

export function groupSummary(results: readonly PupilResult[]): GroupSummary {
  const both = results.filter((r) => r.gain !== null);
  const avg = (xs: number[]) => (xs.length ? Math.round((10 * xs.reduce((s, x) => s + x, 0)) / xs.length) / 10 : null);
  return {
    pupilsWithBoth: both.length,
    averageGain: avg(both.map((r) => r.gain!)),
    averagePre: avg(both.map((r) => r.preWeakPercent!)),
    averagePost: avg(both.map((r) => r.postWeakPercent!)),
  };
}
