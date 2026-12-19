import { R } from "../../math/rational";
import type { AnswerSpec } from "../../checker";
import { answerStep, m, mn } from "../format";
import { defineTemplate } from "../types";

/** "A rectangle is 8 cm long and 5 cm wide. What is its area?" */
export const rectangle = defineTemplate({
  key: "shapes.rectangle-perimeter-area",
  topic: "perimeter-area",
  difficulty: 1,
  explanationStyle: "Area is length times width. Perimeter is the distance all the way round.",
  params(rng) {
    const l = rng.int(3, 15);
    return { l, w: rng.intExcept(2, 12, [l]), ask: rng.pick(["area", "perimeter"]) };
  },
  generate({ l, w, ask }) {
    const prompt = `A rectangle is ${l} cm long and ${w} cm wide. What is its ${ask}?`;
    if (ask === "area") {
      const answer: AnswerSpec = { kind: "numeric", value: R(l * w), accept: "any", unit: "cm²" };
      return {
        prompt,
        answer,
        workedSolution: [
          "Area of a rectangle = length × width.",
          `${m(`${l} \\times ${w} = ${l * w}`)}, so the area is ${l * w} cm².`,
          answerStep(answer),
        ],
      };
    }
    const p = 2 * (l + w);
    const answer: AnswerSpec = { kind: "numeric", value: R(p), accept: "any", unit: "cm" };
    return {
      prompt,
      answer,
      workedSolution: [
        "The perimeter is the distance all the way round: add up all four sides.",
        `${m(`${l} + ${w} + ${l} + ${w} = ${p}`)}, so the perimeter is ${p} cm.`,
        answerStep(answer),
      ],
    };
  },
});

/** "A triangle has a base of 10 cm and a height of 7 cm. What is its area?" */
export const triangleParallelogram = defineTemplate({
  key: "shapes.triangle-parallelogram-area",
  topic: "perimeter-area",
  difficulty: 2,
  explanationStyle: "Parallelogram: base times height. Triangle: half of base times height.",
  params(rng) {
    return { shape: rng.pick(["triangle", "parallelogram"]), b: rng.int(2, 20), h: rng.int(2, 15) };
  },
  generate({ shape, b, h }) {
    const prompt = `A ${shape} has a base of ${b} cm and a perpendicular height of ${h} cm. What is its area?`;
    if (shape === "parallelogram") {
      const answer: AnswerSpec = { kind: "numeric", value: R(b * h), accept: "any", unit: "cm²" };
      return {
        prompt,
        answer,
        workedSolution: [
          "Area of a parallelogram = base × height.",
          `${m(`${b} \\times ${h} = ${b * h}`)}, so the area is ${b * h} cm².`,
          answerStep(answer),
        ],
      };
    }
    const area = R(b * h, 2);
    const answer: AnswerSpec = { kind: "numeric", value: area, accept: "decimal", unit: "cm²" };
    return {
      prompt,
      answer,
      workedSolution: [
        "Area of a triangle = base × height ÷ 2.",
        `${m(`${b} \\times ${h} = ${b * h}`)}.`,
        `${m(`${b * h} \\div 2 = ${mn(area)}`)}, so the area is ${mn(area)} cm².`,
        answerStep(answer),
      ],
    };
  },
});

/** "A rectangle has an area of 48 cm². Its width is 6 cm. What is its perimeter?" */
export const missingSide = defineTemplate({
  key: "shapes.missing-side",
  topic: "perimeter-area",
  difficulty: 3,
  explanationStyle: "Work backwards to find the missing side first, then answer the question.",
  params(rng) {
    const l = rng.int(3, 12);
    return { form: rng.pick(["area-to-perimeter", "perimeter-to-side", "square-perimeter-to-area"]), l, w: rng.intExcept(2, 10, [l]) };
  },
  generate({ form, l, w }) {
    if (form === "area-to-perimeter") {
      const area = l * w;
      const p = 2 * (l + w);
      const answer: AnswerSpec = { kind: "numeric", value: R(p), accept: "any", unit: "cm" };
      return {
        prompt: `A rectangle has an area of ${area} cm². Its width is ${w} cm. What is its perimeter?`,
        answer,
        workedSolution: [
          `Area = length × width, so length = ${m(`${area} \\div ${w} = ${l}`)} cm.`,
          `Perimeter: ${m(`${l} + ${w} + ${l} + ${w} = ${p}`)}.`,
          answerStep(answer),
        ],
      };
    }
    if (form === "perimeter-to-side") {
      const p = 2 * (l + w);
      const answer: AnswerSpec = { kind: "numeric", value: R(w), accept: "any", unit: "cm" };
      return {
        prompt: `A rectangle has a perimeter of ${p} cm. Its length is ${l} cm. What is its width?`,
        answer,
        workedSolution: [
          `The two lengths add up to ${m(`${l} + ${l} = ${2 * l}`)} cm.`,
          `That leaves ${m(`${p} - ${2 * l} = ${p - 2 * l}`)} cm for the two widths.`,
          `One width is ${m(`${p - 2 * l} \\div 2 = ${w}`)} cm.`,
          answerStep(answer),
        ],
      };
    }
    const side = l;
    const answer: AnswerSpec = { kind: "numeric", value: R(side * side), accept: "any", unit: "cm²" };
    return {
      prompt: `A square has a perimeter of ${4 * side} cm. What is its area?`,
      answer,
      workedSolution: [
        `A square has 4 equal sides, so one side is ${m(`${4 * side} \\div 4 = ${side}`)} cm.`,
        `Area = side × side: ${m(`${side} \\times ${side} = ${side * side}`)}.`,
        answerStep(answer),
      ],
    };
  },
});

const templates = [rectangle, triangleParallelogram, missingSide];
export default templates;
