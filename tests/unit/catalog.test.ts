import { test, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { outline, lexicon, school, sequence } from "../../schemas/catalog.ts";
import { source, lesson, plan } from "../../schemas/model.ts";
import { vocabulary, checkOutline, checkSequence, schoolWords } from "../../tools/coverage.ts";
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
test("sequence rejects omitted focus, duplicates, reordering and missing lemmas", () => {
  const matrix = sequence.parse(json("reference-data/sequence.json"));
  const p = plan.parse(json("data/curriculum/units/L00-U01.json"));
  const l = lesson.parse(json("data/lessons/L00-U01.json"));
  const sources = readdirSync("data/sources").map((f) => source.parse(json("data/sources/" + f)));
  const errors = () => checkSequence(matrix, [p], [l], sources).map((x) => x.code);
  expect(errors()).toEqual([]);
  matrix.units[0].constructionRef = matrix.units[1].constructionRef;
  matrix.units[1].id = matrix.units[0].id;
  l.words.pop();
  expect(errors()).toEqual(expect.arrayContaining(["CUR-02", "CUR-01", "VOC-01"]));
});
test("school totals exclude revisions, repeated lemmas and post-compulsory material", () => {
  const l = lesson.parse(json("data/lessons/L00-U01.json"));
  const row = (id: string, lemma: string) => ({ id, words: [{ ...l.words[0], lemma }] });
  expect(
    schoolWords([
      l,
      row("L02-U12", "one"),
      row("L03-U01", "One"),
      row("L04-U12", "two"),
      row("L05-U01", "three"),
    ]),
  ).toMatchObject({ primary: 3, juniorNew: 1, total: 4 });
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

test("school alignment keeps all missing teaching and word-count requirements visible", () => {
  const baseline = school.parse(json("reference-data/school.json"));
  const plans = readdirSync("data/curriculum/units")
    .map((f) => plan.parse(json("data/curriculum/units/" + f)))
    .filter((p) => p.id <= "L04-U12");
  expect(plans).toHaveLength(60);
  const items = plans.flatMap((p) => p.schoolMappings.map((m) => m.itemRef));
  expect(new Set(items).size).toBe(items.length);
  for (const item of baseline.items.filter(
    (x) => !["activity-015", "primary-022", "junior-023"].includes(x.id),
  )) {
    expect(
      plans.find((p) => p.id === item.unitRef)?.schoolMappings.some((m) => m.itemRef === item.id),
    ).toBe(true);
  }
});
