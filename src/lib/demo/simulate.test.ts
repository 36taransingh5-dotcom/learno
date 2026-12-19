import { describe, expect, it } from "vitest";
import { checkAnswer } from "../checker";
import { DIAGNOSTIC_LENGTH, ROUND_ONE_LENGTH } from "../flow/diagnostic";
import { PRACTICE_LENGTH } from "../flow/practice";
import { replayMastery } from "../mastery";
import { createRng } from "../math/rng";
import { rebuildQuestion } from "../questions";
import { TOPICS } from "../topics";
import { demoClassProfiles, randomAbility, simulatePupil } from "./simulate";

const now = new Date("2026-12-19T10:00:00Z");

describe("demo simulation", () => {
  it("plays a full history through the real planners", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      const sim = simulatePupil({ ability: randomAbility(rng, 0.55), startDaysAgo: 14, practiceSessions: 5, postTest: true }, rng, now);
      const [diagnostic, ...rest] = sim.sessions;
      expect(diagnostic.type).toBe("diagnostic");
      expect(diagnostic.items).toHaveLength(DIAGNOSTIC_LENGTH);
      expect(diagnostic.items.slice(0, ROUND_ONE_LENGTH).map((i) => i.topic)).toEqual(TOPICS.map((t) => t.slug));
      const practice = rest.filter((s) => s.type === "practice");
      expect(practice).toHaveLength(5);
      for (const p of practice) expect(p.items).toHaveLength(PRACTICE_LENGTH);
      const post = rest.find((s) => s.type === "post_test")!;
      expect(post.items.map((i) => i.templateKey)).toEqual(diagnostic.items.map((i) => i.templateKey));

      // Every session is in the past and in order.
      const times = sim.sessions.flatMap((s) => [s.startedAt.getTime(), s.completedAt.getTime()]);
      expect([...times].sort((a, b) => a - b)).toEqual(times);
      expect(Math.max(...times)).toBeLessThan(now.getTime());
    }
  });

  it("stores answers the real checker marks the same way", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = createRng(seed);
      const sim = simulatePupil({ ability: randomAbility(rng, 0.6), startDaysAgo: 10, practiceSessions: 3, postTest: true }, rng, now);
      for (const item of sim.sessions.flatMap((s) => s.items)) {
        if (!item.correct) {
          expect(item.answer).toBe("");
          continue;
        }
        const q = rebuildQuestion(item.templateKey, item.params);
        expect(checkAnswer(q.answer, item.answer).status, `${item.templateKey} ${item.answer}`).toBe("correct");
      }
    }
  });

  it("mastery matches the mastery rule replayed over every answer", () => {
    const rng = createRng(7);
    const sim = simulatePupil({ ability: randomAbility(rng, 0.5), startDaysAgo: 14, practiceSessions: 6, postTest: true }, rng, now);
    const items = sim.sessions.flatMap((s) => s.items);
    for (const t of TOPICS) {
      const outcomes = items.filter((i) => i.topic === t.slug).map((i) => ({ correct: i.correct, difficulty: i.difficulty, hintsUsed: i.hintsUsed }));
      expect(sim.mastery[t.slug]).toEqual(replayMastery(outcomes));
    }
  });

  it("a just-now starting check has no practice or final check", () => {
    const rng = createRng(3);
    const sim = simulatePupil({ ability: randomAbility(rng, 0.5), startDaysAgo: 0, practiceSessions: 4, postTest: true }, rng, now);
    expect(sim.sessions.map((s) => s.type)).toEqual(["diagnostic"]);
  });

  it("the demo class mixes finished, practising and not-started pupils", () => {
    const profiles = demoClassProfiles(createRng(11));
    expect(profiles).toHaveLength(12);
    expect(profiles.filter((p) => p === null)).toHaveLength(2);
  });
});
