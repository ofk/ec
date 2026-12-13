import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { finalReview } from "../../schemas/final.ts";
import { lesson, plan, source } from "../../schemas/model.ts";
import { schoolReview, reviewRecord } from "../../schemas/review.ts";
import { reviewTargets, accepted } from "../../tools/reviews.ts";
import { school } from "../../schemas/catalog.ts";
import { coverage } from "../../tools/coverage.ts";
import { checkSchoolReviews } from "../../tools/school-reviews.ts";
import { expectedUnits, sha } from "../../tools/validate.ts";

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
  expect(available).toEqual(expectedUnits);
  expect(available).toHaveLength(120);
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

test("school semantic checks bind every item to the baseline, its current lesson and an independent reader", () => {
  const id = "L00-U11";
  const load = (p: string) => JSON.parse(readFileSync("data/" + p + ".json", "utf8"));
  const raw = readFileSync("reference-data/school.json");
  const baseline = school.parse(JSON.parse(raw.toString("utf8")));
  const rows = coverage(
    [plan.parse(load("curriculum/units/" + id))],
    [lesson.parse(load("lessons/" + id))],
    baseline,
  ).school;
  const sample = { primary: rows.primary.filter((x) => x.unitRef === id), junior: [] };
  const record = schoolReview.parse(load("school-reviews/" + id));
  const review = reviewRecord.parse(load("reviews/" + record.reviewRef));
  const target = { entityId: id, kind: "lesson", contentHash: review.contentHash, accepted: true };
  const check = (change: Partial<typeof record> = {}) =>
    checkSchoolReviews(sample, sha(raw), [{ ...record, ...change }], [target], [review], true);
  expect(sample.primary).toHaveLength(4);
  expect(check().issues).toEqual([]);
  expect(check().school.primary.every((r) => "review" in r)).toBe(true);
  for (const change of [
    { items: record.items.slice(1) },
    { items: record.items.map((item) => ({ ...item, assessment: record.items[0].assessment })) },
    { items: record.items.map(() => record.items[0]) },
    { reviewer: review.author.split("/")[0].trim() },
    { baselineHash: "0".repeat(64) },
    { contentHash: "0".repeat(64) },
    { reviewRef: "old" },
    { status: "revision" as const },
  ])
    expect(check(change).issues.length).toBeGreaterThan(0);
  target.accepted = false;
  expect(check().issues.length).toBeGreaterThan(0);
  target.accepted = true;
  sample.primary[0].practiced = false;
  expect(check().issues.length).toBeGreaterThan(0);
  expect(check().school.primary[0]).not.toHaveProperty("review");
});
