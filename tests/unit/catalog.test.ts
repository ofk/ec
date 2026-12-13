import { test, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { outline, lexicon, school } from "../../schemas/catalog.ts";
import { source } from "../../schemas/model.ts";
import { vocabulary, checkOutline } from "../../tools/coverage.ts";
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
test("official frequency list is independent from lessons", () => {
  const csv = readFileSync("reference-data/raw/NGSL_1.2_stats.csv");
  const ref = lexicon.parse(json("reference-data/lexicon.json"));
  const report = vocabulary(csv, ref, []);
  expect(report.missing).toHaveLength(2809);
  expect(report.assignments.find((a) => a.lemma === "hello")).toMatchObject({
    unitRef: "L00-U01",
    rank: 2803,
  });
  expect(report.assignments.every((a) => a.unitRef <= "L08-U12")).toBe(true);
  expect(() => vocabulary(csv.subarray(1), ref, [])).toThrow();
});
test("school scope and readiness cannot award a qualification", () => {
  const s = school.parse(json("reference-data/school.json"));
  expect(s.items.filter((x) => x.section === "junior")).toHaveLength(79);
  expect(s.items.every((x) => x.unitRef <= "L04-U12")).toBe(true);
  const c = outline.parse(json("data/curriculum/outline.json"));
  const sources = readdirSync("data/sources").map((f) => source.parse(json("data/sources/" + f)));
  expect(checkOutline(c, sources, [])).toEqual([]);
  const m = c.levels[0].milestones[1];
  m.label = "5級は公式CEFR換算A1";
  expect(outline.safeParse(c).success).toBe(false);
  expect(checkOutline(c, sources, [])[0].code).toBe("MS-01");
  m.label = "5級準備";
  c.levels[4].milestones.pop();
  expect(checkOutline(c, sources, [])[0].code).toBe("MS-01");
});
