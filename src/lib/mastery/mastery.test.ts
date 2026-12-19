import { describe, expect, it } from "vitest";
import { difficultyFor, initialMastery, masteryBand, replayMastery, updateMastery, type AnswerOutcome } from "./index";

const right = (difficulty: 1 | 2 | 3 = 2, hintsUsed = 0): AnswerOutcome => ({ correct: true, difficulty, hintsUsed });
const wrong = (difficulty: 1 | 2 | 3 = 2): AnswerOutcome => ({ correct: false, difficulty, hintsUsed: 0 });

describe("updateMastery", () => {
  it("starts at 0.5 with no attempts", () => {
    expect(initialMastery()).toEqual({ score: 0.5, attempts: 0 });
  });
  it("moves up by 0.15 × (1 − score) for a correct difficulty-2 answer", () => {
    expect(updateMastery(initialMastery(), right(2))).toEqual({ score: 0.575, attempts: 1 });
  });
  it("weights the gain by difficulty", () => {
    expect(updateMastery(initialMastery(), right(1)).score).toBe(0.545);
    expect(updateMastery(initialMastery(), right(3)).score).toBe(0.605);
  });
  it("halves the gain when a hint was used, however many", () => {
    expect(updateMastery(initialMastery(), right(2, 1)).score).toBe(0.5375);
    expect(updateMastery(initialMastery(), right(2, 2)).score).toBe(0.5375);
  });
  it("moves down by 0.2 × score for a wrong answer, whatever the difficulty", () => {
    expect(updateMastery(initialMastery(), wrong(1)).score).toBe(0.4);
    expect(updateMastery(initialMastery(), wrong(3)).score).toBe(0.4);
    expect(updateMastery({ score: 0.9, attempts: 5 }, wrong())).toEqual({ score: 0.72, attempts: 6 });
  });
  it("stays between 0 and 1", () => {
    let s = initialMastery();
    for (let i = 0; i < 200; i++) s = updateMastery(s, right(3));
    expect(s.score).toBeLessThanOrEqual(1);
    for (let i = 0; i < 200; i++) s = updateMastery(s, wrong());
    expect(s.score).toBeGreaterThanOrEqual(0);
  });
  it("rounds to 4 decimal places like the database", () => {
    const s = replayMastery([right(1), right(3), wrong(), right(2, 1)]);
    expect(Math.round(s.score * 10000) / 10000).toBe(s.score);
  });
});

describe("masteryBand", () => {
  it("is none before any attempt", () => {
    expect(masteryBand(initialMastery())).toBe("none");
  });
  it("is red below 0.5, amber from 0.5", () => {
    expect(masteryBand({ score: 0.4999, attempts: 3 })).toBe("red");
    expect(masteryBand({ score: 0.5, attempts: 3 })).toBe("amber");
    expect(masteryBand({ score: 0.7999, attempts: 10 })).toBe("amber");
  });
  it("needs 0.8 and at least 6 attempts for green", () => {
    expect(masteryBand({ score: 0.95, attempts: 5 })).toBe("amber");
    expect(masteryBand({ score: 0.8, attempts: 6 })).toBe("green");
  });
  it("takes six correct difficulty-2 answers in a row to turn green from the start", () => {
    const five = replayMastery(Array(5).fill(right(2)));
    const six = replayMastery(Array(6).fill(right(2)));
    expect(masteryBand(five)).toBe("amber");
    expect(masteryBand(six)).toBe("green");
  });
  it("cannot be green straight after the diagnostic (at most 2 questions per topic)", () => {
    expect(masteryBand(replayMastery([right(3), right(3)]))).toBe("amber");
  });
});

describe("difficultyFor", () => {
  it("picks easier questions for weaker topics", () => {
    expect(difficultyFor(0.2)).toBe(1);
    expect(difficultyFor(0.5)).toBe(2);
    expect(difficultyFor(0.85)).toBe(3);
  });
});
