import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { sha } from "../../tools/validate.ts";
import { plan } from "../../schemas/model.ts";
test("pilot scope and anchor freeze", () => {
  const bytes = readFileSync("data/curriculum/units/L00-U01.json");
  expect(sha(bytes)).toBe("e3a9c8198961940bc8c144de4fe47c78894057f13201869e8f2b30d253793c87");
  const p = plan.parse(JSON.parse(bytes.toString()));
  expect(p.exam.sections.reduce((n, s) => n + s.count * s.points, 0)).toBe(100);
});
