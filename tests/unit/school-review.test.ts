import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { finalReview } from "../../schemas/final.ts";
import { lesson, plan, source } from "../../schemas/model.ts";
import { reviewRecord } from "../../schemas/review.ts";
import { reviewTargets, accepted } from "../../tools/reviews.ts";
import { expectedUnits } from "../../tools/validate.ts";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
test("a co-author cannot sign off on a lesson, column or level exam", () => {
  const overlap = { author: "alice / Bob / carol", reviewer: "bob" };
  for (const id of ["L00-U01", "names-in-dialogue"]) {
    const record = reviewRecord.parse(read("data/reviews/scope-" + id + ".json"));
    expect(reviewRecord.safeParse({ ...record, ...overlap }).success).toBe(false);
  }
  const exam = finalReview.parse(read("data/final-reviews/final-L00.json"));
  expect(finalReview.safeParse({ ...exam, ...overlap }).success).toBe(false);
});

test("every released chapter and column retains current approval and checked sources", () => {
  const sources = readdirSync("data/sources").map((f) => source.parse(read("data/sources/" + f)));
  const records = readdirSync("data/reviews").map((f) =>
    reviewRecord.parse(read("data/reviews/" + f)),
  );
  const questions = new Set<string>();
  const available = readdirSync("data/lessons")
    .map((f) => f.replace(/\.json$/, ""))
    .sort();
  expect(available).toEqual(expectedUnits.slice(0, available.length));
  expect(available.length).toBeGreaterThanOrEqual(60);
  for (const id of available) {
    const material = lesson.parse(read("data/lessons/" + id + ".json"));
    const scope = plan.parse(read("data/curriculum/units/" + id + ".json"));
    const targets = reviewTargets(material, scope, sources);
    expect(material.columns.length, id).toBeGreaterThanOrEqual(2);
    for (const column of material.columns) {
      const body =
        column.blocks.map((b) => b.body).join("") +
        column.claims.map((c) => c.statement + c.limitations).join("");
      const threshold = { phenomenon: 800, mechanism: 2000, synthesis: 3000 }[column.depth];
      expect(body.length, column.id).toBeGreaterThanOrEqual(threshold);
      expect(questions.has(column.summaryQuestion), column.id).toBe(false);
      questions.add(column.summaryQuestion);
      expect(column.requiredUnitRefs).toContain(id);
    }
    for (const target of targets) {
      expect(accepted(records, target), target.entityId).toBe(true);
      for (const ref of target.sourceRefs) {
        expect(sources.find((s) => s.id === ref)?.reviewStatus, ref).toBe("checked");
      }
    }
  }
});
