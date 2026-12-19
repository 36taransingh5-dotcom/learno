import { describe, expect, it } from "vitest";
import { createRng } from "../math/rng";
import { TOPICS, type TopicSlug } from "../topics";
import { computeStreak, countThisWeek, londonDay, startOfWeek } from "./dates";
import { DIAGNOSTIC_LENGTH, planPostTest, planRoundOne, planRoundTwo, ROUND_TWO_LENGTH } from "./diagnostic";
import { planPractice, PRACTICE_LENGTH, rankWeakest, type MasteryByTopic } from "./practice";
import { groupSummary, pupilResult, weakestFromDiagnostic, type ScoredAttempt } from "./results";
import { templatesFor } from "../questions";

const slugs = TOPICS.map((t) => t.slug);

describe("diagnostic plan", () => {
  it("round one is one easy question per topic, in order", () => {
    const r1 = planRoundOne();
    expect(r1.map((r) => r.topic)).toEqual(slugs);
    expect(r1.every((r) => r.difficulty === 1)).toBe(true);
  });

  it("round two: wrong topics get an easy retry first, right topics a harder one; at most 2 per topic", () => {
    for (let seed = 0; seed < 200; seed++) {
      const rng = createRng(seed);
      const r1 = slugs.map((topic) => ({ topic, correct: rng.next() < 0.5 }));
      const r2 = planRoundTwo(r1, createRng(seed + 1000));
      expect(r2).toHaveLength(ROUND_TWO_LENGTH);
      expect(new Set(r2.map((r) => r.topic)).size).toBe(ROUND_TWO_LENGTH);
      const wrong = r1.filter((r) => !r.correct).map((r) => r.topic);
      for (const item of r2) {
        expect(item.difficulty).toBe(wrong.includes(item.topic) ? 1 : 2);
      }
      // Every wrong topic gets a follow-up when there is room.
      const followed = new Set(r2.map((r) => r.topic));
      expect(wrong.slice(0, ROUND_TWO_LENGTH).every((t) => followed.has(t))).toBe(true);
      // Topic order is kept.
      const idx = r2.map((r) => slugs.indexOf(r.topic));
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
      expect(r1.length + r2.length).toBe(DIAGNOSTIC_LENGTH);
    }
  });

  it("every planned slot has a template", () => {
    for (const t of slugs) for (const d of [1, 2, 3] as const) expect(templatesFor(t, d)).toHaveLength(1);
  });

  it("post-test reuses templates in the same order", () => {
    const items = [
      { templateKey: "a", topic: "ratio" as TopicSlug, difficulty: 1 as const, params: { x: 1 } },
      { templateKey: "b", topic: "angles" as TopicSlug, difficulty: 2 as const, params: { x: 2 } },
    ];
    expect(planPostTest(items)).toEqual([
      { templateKey: "a", topic: "ratio", difficulty: 1 },
      { templateKey: "b", topic: "angles", difficulty: 2 },
    ]);
  });
});

describe("practice plan", () => {
  const mastery: MasteryByTopic = {
    fractions: { score: 0.2, attempts: 3 },
    ratio: { score: 0.3, attempts: 3 },
    angles: { score: 0.9, attempts: 8 },
    averages: { score: 0.85, attempts: 7 },
  };

  it("ranks the weakest first", () => {
    expect(rankWeakest(mastery).slice(0, 2)).toEqual(["fractions", "ratio"]);
  });

  it("6 of 8 on the 2 weakest topics, never the same topic twice in a row", () => {
    for (let seed = 0; seed < 100; seed++) {
      const plan = planPractice(mastery, createRng(seed));
      expect(plan).toHaveLength(PRACTICE_LENGTH);
      expect(plan.filter((p) => p.topic === "fractions" || p.topic === "ratio")).toHaveLength(6);
      for (let i = 1; i < plan.length; i++) expect(plan[i].topic).not.toBe(plan[i - 1].topic);
      expect(plan.find((p) => p.topic === "fractions")!.difficulty).toBe(1);
    }
  });

  it("an assigned topic replaces the second weakest", () => {
    const plan = planPractice(mastery, createRng(1), { assignedTopic: "angles" });
    expect(plan.filter((p) => p.topic === "angles").length).toBeGreaterThanOrEqual(3);
    expect(plan.filter((p) => p.topic === "fractions").length).toBeGreaterThanOrEqual(3);
  });

  it("works with no mastery at all", () => {
    const plan = planPractice({}, createRng(3));
    expect(plan).toHaveLength(8);
    expect(plan.every((p) => p.difficulty === 2)).toBe(true);
  });
});

describe("dates", () => {
  it("uses London time across midnight UTC in summer", () => {
    expect(londonDay(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
    expect(londonDay(new Date("2026-12-01T23:30:00Z"))).toBe("2026-12-01");
  });

  it("counts a streak ending today or yesterday", () => {
    const now = new Date("2026-12-19T12:00:00Z");
    expect(computeStreak(["2026-12-19T09:00:00Z", "2026-12-18T09:00:00Z", "2026-12-17T09:00:00Z"], now)).toBe(3);
    expect(computeStreak(["2026-12-18T09:00:00Z", "2026-12-17T09:00:00Z"], now)).toBe(2);
    expect(computeStreak(["2026-12-17T09:00:00Z"], now)).toBe(0);
    expect(computeStreak([], now)).toBe(0);
  });

  it("weeks start on Monday", () => {
    const sat = new Date("2026-12-19T12:00:00Z");
    expect(startOfWeek(sat)).toBe("2026-12-14");
    expect(countThisWeek(["2026-12-14T08:00:00Z", "2026-12-13T08:00:00Z", "2026-12-19T08:00:00Z"], sat)).toBe(2);
  });
});

describe("results", () => {
  const a = (topic: TopicSlug, correct: boolean, difficulty: 1 | 2 = 1): ScoredAttempt => ({ topic, correct, difficulty });

  it("weakest topics come from the diagnostic", () => {
    const diag = [a("fractions", false), a("fractions", false), a("ratio", false), a("angles", true), a("angles", true, 2), a("decimals", true)];
    expect(weakestFromDiagnostic(diag)).toEqual(["fractions", "ratio", "decimals"]);
  });

  it("gain is post minus pre on the weakest topics", () => {
    const diag = [a("fractions", false), a("fractions", false), a("ratio", false), a("ratio", false), a("angles", false), a("angles", true), a("decimals", true)];
    const post = [a("fractions", true), a("fractions", false), a("ratio", true), a("ratio", true), a("angles", true), a("angles", true), a("decimals", true)];
    const r = pupilResult(diag, post);
    expect(r.weakestTopics).toEqual(["fractions", "ratio", "angles"]);
    expect(r.preWeakPercent).toBe(16.7);
    expect(r.postWeakPercent).toBe(83.3);
    expect(r.gain).toBe(66.6);
    expect(pupilResult(diag, []).gain).toBeNull();
    expect(groupSummary([r, pupilResult(diag, [])])).toMatchObject({ pupilsWithBoth: 1, averageGain: 66.6 });
  });
});
