import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m } from "../format";
import { defineTemplate } from "../types";

const degrees = (v: number): AnswerSpec => ({ kind: "numeric", value: R(v), accept: "any", unit: "°" });

/** "Two angles are on a straight line. One is 65°. What is the other?" */
export const straightLine = defineTemplate({
  key: "angles.straight-line-right-angle",
  topic: "angles",
  difficulty: 1,
  explanationStyle: "Angles on a straight line add up to 180°. A right angle is 90°.",
  params(rng) {
    const form = rng.pick(["straight", "right"]);
    return { form, a: form === "straight" ? rng.intExcept(15, 165, [90]) : rng.intExcept(10, 80, [45]) };
  },
  generate({ form, a }) {
    const total = form === "straight" ? 180 : 90;
    const result = total - a;
    const answer = degrees(result);
    return {
      prompt:
        form === "straight"
          ? `Two angles sit together on a straight line. One of them is ${a}°. What is the other angle?`
          : `A right angle is split into two angles. One of them is ${a}°. What is the other angle?`,
      answer,
      workedSolution: [
        form === "straight" ? "Angles on a straight line add up to 180°." : "A right angle is 90°.",
        `${m(`${total} - ${a} = ${result}`)}`,
        answerStep(answer),
      ],
    };
  },
});

/** "Two angles in a triangle are 50° and 65°. What is the third?" */
export const triangleOrPoint = defineTemplate({
  key: "angles.triangle-around-point",
  topic: "angles",
  difficulty: 2,
  explanationStyle: "Angles in a triangle add up to 180°. Angles around a point add up to 360°.",
  params(rng) {
    const form = rng.pick(["triangle", "point"]);
    if (form === "triangle") {
      const a = rng.int(20, 120);
      const b = rng.int(20, 160 - a);
      return { form, a, b, c: 0 };
    }
    const a = rng.int(40, 150);
    const b = rng.int(30, 140);
    const c = rng.int(30, Math.min(150, 340 - a - b));
    return { form, a, b, c };
  },
  generate({ form, a, b, c }) {
    if (form === "triangle") {
      const result = 180 - a - b;
      const answer = degrees(result);
      return {
        prompt: `Two angles in a triangle are ${a}° and ${b}°. What is the third angle?`,
        answer,
        workedSolution: [
          "Angles in a triangle add up to 180°.",
          `Add the two you know: ${m(`${a} + ${b} = ${a + b}`)}.`,
          `${m(`180 - ${a + b} = ${result}`)}`,
          answerStep(answer),
        ],
      };
    }
    const sum = a + b + c;
    const result = 360 - sum;
    const answer = degrees(result);
    return {
      prompt: `Four angles meet at a point. Three of them are ${a}°, ${b}° and ${c}°. What is the fourth angle?`,
      answer,
      workedSolution: [
        "Angles around a point add up to 360°.",
        `Add the three you know: ${m(`${a} + ${b} + ${c} = ${sum}`)}.`,
        `${m(`360 - ${sum} = ${result}`)}`,
        answerStep(answer),
      ],
    };
  },
});

/** Isosceles triangles: find a base angle from the top angle, or the top angle from a base angle. */
export const isosceles = defineTemplate({
  key: "angles.isosceles-triangle",
  topic: "angles",
  difficulty: 3,
  explanationStyle: "An isosceles triangle has two equal angles. All three angles add up to 180°.",
  params(rng) {
    const form = rng.pick(["top-given", "base-given"]);
    // Top angle even, so each base angle is a whole number.
    return { form, angle: form === "top-given" ? 2 * rng.int(10, 70) : rng.intExcept(20, 85, [60]) };
  },
  generate({ form, angle }) {
    if (form === "top-given") {
      const each = (180 - angle) / 2;
      const answer = degrees(each);
      return {
        prompt: `In an isosceles triangle, the angle between the two equal sides is ${angle}°. The other two angles are equal. What size is each of them?`,
        answer,
        workedSolution: [
          "Angles in a triangle add up to 180°.",
          `The two equal angles share ${m(`180 - ${angle} = ${180 - angle}`)} degrees.`,
          `Each one is ${m(`${180 - angle} \\div 2 = ${each}`)}.`,
          answerStep(answer),
        ],
      };
    }
    const top = 180 - 2 * angle;
    const answer = degrees(top);
    return {
      prompt: `An isosceles triangle has two equal angles of ${angle}° each. What is the third angle?`,
      answer,
      workedSolution: [
        "Angles in a triangle add up to 180°.",
        `The two equal angles make ${m(`${angle} + ${angle} = ${2 * angle}`)}.`,
        `${m(`180 - ${2 * angle} = ${top}`)}`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [straightLine, triangleOrPoint, isosceles];
export default templates;
