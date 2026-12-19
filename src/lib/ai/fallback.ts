import type { Question } from "../questions/types";
import { toPlainText } from "../plaintext";
import { containsAnswer, type AiReply } from "./validate";

/** Stored, human-reviewed hint used when the model is unavailable or its reply fails checks. */
export function fallbackHint(question: Question, methodNote: string, hintNumber: 1 | 2, correctAnswer: string): AiReply {
  if (hintNumber === 1) return { text: methodNote, steps: [] };
  const first = question.workedSolution[0];
  if (first && !first.startsWith("Answer:") && !containsAnswer(toPlainText(first), correctAnswer)) {
    return { text: `Start like this: ${first}`, steps: [] };
  }
  return { text: "Take it one small step at a time. What is the first thing to work out?", steps: [] };
}

/** The template's worked solution, without its final "Answer:" line (the UI shows the answer itself). */
export function fallbackExplanation(question: Question): AiReply {
  return {
    text: "Here is one way to work it out.",
    steps: question.workedSolution.filter((s) => !s.startsWith("Answer:")),
  };
}
