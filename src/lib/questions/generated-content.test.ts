import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { templateSeedSql } from "../../../scripts/generate-content";

describe("generated content", () => {
  it("supabase/seed_templates.sql matches the templates in code (run `npm run content` if not)", () => {
    const onDisk = readFileSync(new URL("../../../supabase/seed_templates.sql", import.meta.url), "utf8");
    expect(onDisk).toBe(templateSeedSql());
  });
});
