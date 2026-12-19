/** The 12 Year 7 topics in the MVP. Mirrored by supabase/seed.sql (ids must match). */
export const TOPICS = [
  { id: 1, slug: "place-value-rounding", name: "Place value and rounding" },
  { id: 2, slug: "negative-numbers", name: "Negative numbers" },
  { id: 3, slug: "order-of-operations", name: "Order of operations" },
  { id: 4, slug: "fractions", name: "Fractions" },
  { id: 5, slug: "decimals", name: "Decimals" },
  { id: 6, slug: "percentages", name: "Percentages" },
  { id: 7, slug: "ratio", name: "Ratio" },
  { id: 8, slug: "algebraic-notation", name: "Algebraic notation" },
  { id: 9, slug: "simple-equations", name: "Solving simple equations" },
  { id: 10, slug: "perimeter-area", name: "Perimeter and area" },
  { id: 11, slug: "angles", name: "Angles" },
  { id: 12, slug: "averages", name: "Averages" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];
export type Topic = (typeof TOPICS)[number];

export function topicBySlug(slug: TopicSlug): Topic {
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) throw new Error(`Unknown topic ${slug}`);
  return topic;
}
