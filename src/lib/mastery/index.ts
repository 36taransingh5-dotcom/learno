import type { Difficulty } from "../questions/types";

/**
 * Mastery rule v1 (docs/PRD.md, "Mastery rule"):
 * - Every topic starts at 0.5.
 * - Correct: score += 0.15 × (1 − score) × difficulty weight. Using any hint halves the gain.
 * - Wrong:   score −= 0.2 × score.
 * - Green at 0.8 or above with at least 6 attempts, amber from 0.5 to 0.8, red below 0.5.
 */
export const START_SCORE = 0.5;
export const GAIN_RATE = 0.15;
export const LOSS_RATE = 0.2;
/** "Weighted by difficulty": harder questions move the score more. Difficulty 2 is the PRD's base rate. */
export const DIFFICULTY_WEIGHT: Record<Difficulty, number> = { 1: 0.6, 2: 1, 3: 1.4 };
export const GREEN_SCORE = 0.8;
export const GREEN_MIN_ATTEMPTS = 6;
export const AMBER_SCORE = 0.5;

export type MasteryState = { score: number; attempts: number };
export type AnswerOutcome = { correct: boolean; difficulty: Difficulty; hintsUsed: number };
/** "none" means the pupil has not answered a question on this topic yet. */
export type Band = "none" | "red" | "amber" | "green";

export const initialMastery = (): MasteryState => ({ score: START_SCORE, attempts: 0 });

export function updateMastery(state: MasteryState, outcome: AnswerOutcome): MasteryState {
  let score: number;
  if (outcome.correct) {
    let gain = GAIN_RATE * (1 - state.score) * DIFFICULTY_WEIGHT[outcome.difficulty];
    if (outcome.hintsUsed > 0) gain /= 2;
    score = state.score + gain;
  } else {
    score = state.score - LOSS_RATE * state.score;
  }
  return { score: round4(clamp01(score)), attempts: state.attempts + 1 };
}

/** Replays a list of outcomes from the start (useful for rebuilding mastery from attempts). */
export function replayMastery(outcomes: readonly AnswerOutcome[]): MasteryState {
  return outcomes.reduce(updateMastery, initialMastery());
}

export function masteryBand({ score, attempts }: MasteryState): Band {
  if (attempts === 0) return "none";
  if (score >= GREEN_SCORE && attempts >= GREEN_MIN_ATTEMPTS) return "green";
  if (score >= AMBER_SCORE) return "amber";
  return "red";
}

/** Question difficulty to aim for next: easy while weak, harder as the score rises. */
export function difficultyFor(score: number): Difficulty {
  if (score < 0.45) return 1;
  if (score < 0.7) return 2;
  return 3;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** The database stores numeric(5,4), so round the same way here to keep replays identical. */
const round4 = (x: number) => Math.round(x * 10000) / 10000;
