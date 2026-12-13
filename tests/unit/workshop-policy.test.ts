import { expect, test } from "vitest";
import { workshopReview } from "../../schemas/workshop.ts";
import { checkWorkshops, minimumWords } from "../../tools/workshops.ts";
import { requiredUnits, type Scope } from "../../tools/validate.ts";
test("require independent workshop coverage even if every file is missing", () => {
  const missing = (scope: Scope) =>
    checkWorkshops([], [], [], [], requiredUnits(scope), [], "personal", () => undefined, true).map(
      (i) => i.entityId,
    );
  expect(missing("school")).toEqual([]);
  expect(missing("b1")).toEqual(["b1"]);
  expect(missing("b2")).toEqual(["b1", "b2"]);
  expect(missing("course")).toEqual(["b1", "b2", "c1"]);
  expect(minimumWords).toEqual({
    b1: [145, 95, 60, 40],
    b2: [250, 165, 110, 75],
    c1: [330, 210, 150, 95],
  });
});
test("workshop attestation rejects self-review and non-group identifiers", () => {
  const r = {
    schemaVersion: 1,
    id: "b1",
    author: "a",
    reviewer: "b",
    method: "independent-ai",
    reviewedAt: "2026-12-14",
    fingerprint: "a".repeat(64),
    status: "accepted",
    assessment: "テスト用",
    findings: [],
  };
  expect(workshopReview.safeParse(r).success).toBe(true);
  expect(workshopReview.safeParse({ ...r, reviewer: "A" }).success).toBe(false);
  expect(workshopReview.safeParse({ ...r, id: "L06-U12" }).success).toBe(false);
});
