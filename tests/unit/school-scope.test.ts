import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { plan } from "../../schemas/model.ts";
import { prompt } from "../../tools/prompt.ts";
import { school } from "../../schemas/catalog.ts";
import { coverage } from "../../tools/coverage.ts";
import { requiredUnits, validate } from "../../tools/validate.ts";

test("the school edition requires exactly five full levels without altering the default course", () => {
  const baseline = school.parse(JSON.parse(readFileSync("reference-data/school.json", "utf8")));
  for (const [scope, count] of [
    ["school", 60],
    ["b1", 84],
    ["b2", 108],
    ["course", 120],
  ] as const) {
    const ids = requiredUnits(scope);
    expect(ids).toHaveLength(count);
    expect(ids.at(-1)).toBe("L0" + (count / 12 - 1) + "-U12");
    const report = coverage([], [], baseline, ["final-L00"], scope);
    expect(report.missingFinals).toHaveLength(count / 12 - 1);
    expect(report.missingFinals).toContain("final-L04");
    expect(report.missingPlans).toEqual(ids);
    const issues = validate([], [], [], [], "personal", true, () => undefined, [], scope);
    expect(issues.filter((i) => i.code === "CUR-01").map((i) => i.entityId)).toEqual(ids);
    expect(issues.some((i) => i.code === "CUR-02")).toBe(true);
  }
  expect(coverage([], [], baseline).missingFinals).toHaveLength(10);
});
test("written punctuation belongs to writing even when common guidance repeats it across skills", () => {
  const p = plan.parse(JSON.parse(readFileSync("data/curriculum/units/L01-U09.json", "utf8")));
  for (const mode of ["qualification", "written"] as const) {
    const text = prompt(p, "1", mode);
    expect(text).toContain("解答者の句読点は作文でのみ採点する");
    expect(text).toContain("観察できない動作は採点しない");
    expect(text).toContain(p.exam.sections.find((s) => s.skill === "writing")!.rubric);
  }
});
