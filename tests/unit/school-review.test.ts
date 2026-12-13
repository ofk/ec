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

test("every school chapter and column retains current approval and checked sources", () => {
  const sources = readdirSync("data/sources").map((f) => source.parse(read("data/sources/" + f)));
  const records = readdirSync("data/reviews").map((f) =>
    reviewRecord.parse(read("data/reviews/" + f)),
  );
  for (const id of expectedUnits.slice(0, 60)) {
    const material = lesson.parse(read("data/lessons/" + id + ".json"));
    const scope = plan.parse(read("data/curriculum/units/" + id + ".json"));
    const targets = reviewTargets(material, scope, sources);
    expect(material.columns.length, id).toBeGreaterThan(0);
    for (const target of targets) {
      expect(accepted(records, target), target.entityId).toBe(true);
      for (const ref of target.sourceRefs) {
        expect(sources.find((s) => s.id === ref)?.reviewStatus, ref).toBe("checked");
      }
    }
  }
});
