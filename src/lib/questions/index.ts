import { createRng, randomSeed } from "../math/rng";
import { TOPICS, type TopicSlug } from "../topics";
import algebra from "./templates/algebraic-notation";
import angles from "./templates/angles";
import averages from "./templates/averages";
import decimals from "./templates/decimals";
import fractions from "./templates/fractions";
import negatives from "./templates/negative-numbers";
import bidmas from "./templates/order-of-operations";
import percentages from "./templates/percentages";
import shapes from "./templates/perimeter-area";
import placeValue from "./templates/place-value-rounding";
import ratio from "./templates/ratio";
import equations from "./templates/simple-equations";
import type { Difficulty, Params, Question, QuestionTemplate } from "./types";

export type { Difficulty, Params, Question, QuestionTemplate } from "./types";

/** Every live template. Each one must be reviewed by a person before it goes live (see PRD). */
export const TEMPLATES: readonly QuestionTemplate[] = [
  ...placeValue,
  ...negatives,
  ...bidmas,
  ...fractions,
  ...decimals,
  ...percentages,
  ...ratio,
  ...algebra,
  ...equations,
  ...shapes,
  ...angles,
  ...averages,
] as unknown as QuestionTemplate[];

const byKey = new Map(TEMPLATES.map((t) => [t.key, t]));

export function getTemplate(key: string): QuestionTemplate {
  const t = byKey.get(key);
  if (!t) throw new Error(`Unknown template ${key}`);
  return t;
}

export function templatesFor(topic: TopicSlug, difficulty?: Difficulty): QuestionTemplate[] {
  return TEMPLATES.filter((t) => t.topic === topic && (difficulty === undefined || t.difficulty === difficulty));
}

export type GeneratedQuestion = Question & { templateKey: string; topic: TopicSlug; difficulty: Difficulty; params: Params };

/** Makes a fresh question. Pass a seed for reproducible output (tests, preloading a session). */
export function generateQuestion(template: QuestionTemplate, seed: number = randomSeed()): GeneratedQuestion {
  const params = template.params(createRng(seed));
  return { ...template.generate(params), templateKey: template.key, topic: template.topic, difficulty: template.difficulty, params };
}

/** Rebuilds a stored question from its template key and params (the server does this to mark). */
export function rebuildQuestion(templateKey: string, params: Params): Question {
  return getTemplate(templateKey).generate(params);
}

export const ALL_TOPIC_SLUGS: readonly TopicSlug[] = TOPICS.map((t) => t.slug);
