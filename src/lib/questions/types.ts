import type { AnswerSpec } from "../checker";
import type { Rng } from "../math/rng";
import type { TopicSlug } from "../topics";

export type Difficulty = 1 | 2 | 3;

/** JSON-safe parameters, stored in attempts.params so the server can rebuild the exact question. */
export type Params = Record<string, number | string>;

export type Question = {
  /** Text with inline maths in $...$ (rendered with KaTeX). */
  prompt: string;
  answer: AnswerSpec;
  /** 2 to 5 short steps (text with $...$). The last step is always "Answer: ...". */
  workedSolution: string[];
};

export type QuestionTemplate<P extends Params = Params> = {
  /** Stable id, stored in templates.generator_key. Never rename one that has been used. */
  key: string;
  topic: TopicSlug;
  difficulty: Difficulty;
  /** One line for the explanation prompt, e.g. "use a number line". */
  explanationStyle: string;
  /** Picks fresh parameters. All randomness lives here. */
  params(rng: Rng): P;
  /** Pure: the same params always give the same question and answer. */
  generate(params: P): Question;
};

/** Helper so each template's params type is inferred. */
export function defineTemplate<P extends Params>(t: QuestionTemplate<P>): QuestionTemplate<P> {
  return t;
}
