import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { attainment, empty, ruleOf, type Catalog } from "../../src/lib/progress.ts";
import { availableGroups, cardScope } from "../../src/lib/groups.ts";
import { practiceLinks } from "../../src/lib/practice.ts";
import { lesson, plan } from "../../schemas/model.ts";
import { expectedUnits } from "../../tools/validate.ts";
import { finalExam } from "../../schemas/final.ts";
import { identity } from "../../tools/finals.ts";
const read = (file: string) =>
  JSON.parse(readFileSync("data/curriculum/" + file + ".json", "utf8"));
const levels = Array.from({ length: 10 }, (_, i) => ({
  id: "L0" + i,
  exam: "final-L0" + i,
  cefr: "",
  hints: "",
  goal: "",
}));
const finals = levels.map((l) => identity(finalExam.parse(read("finals/" + l.exam))));
const catalog: Catalog = {
  version: "1",
  levels,
  finals,
  rules: expectedUnits.map((id) => ruleOf(plan.parse(read("units/" + id)), [])),
};
test("group credit needs every included stage, never a prior or later sitting", () => {
  for (const group of availableGroups(catalog)) {
    const state = empty(catalog);
    const rules = catalog.rules.filter((r) => group.levels.includes(r.unit.slice(0, 3)));
    const result = () => attainment(state, catalog).groups.find((g) => g.key === group.key)!;
    state.skips = rules.map((r) => ({ unit: r.unit, at: new Date().toISOString() }));
    state.finals = finals
      .filter((f) => group.levels.includes(f.id.slice(6)))
      .map((k) => ({
        sheet: {
          ...k,
          reading: [5, 5, 5, 5, 0],
          listening: [5, 5, 5, 5, 0],
          speaking: [4, 4, 4, 4, 4],
          writing: [4, 4, 4, 4, 4],
        },
        day: "2026-01-01",
        minutes: null,
      }));
    expect(result()).toMatchObject({
      complete: group.key !== "school",
      skipped: rules.length,
      written: 0,
    });
    const first = state.finals.shift()!;
    expect(result().complete).toBe(false);
    state.finals.unshift(first);
    state.skips.shift();
    expect(result().complete).toBe(false);
    expect(result().missing.map((r) => r.unit)).toEqual([rules[0].unit]);
    state.attempts.push({
      mode: "written",
      scores: Array(10).fill(4),
      assessmentId: rules[0].exam,
      method: "text-ai",
      attemptId: crypto.randomUUID(),
      at: new Date().toISOString(),
    });
    expect(result()).toMatchObject({
      complete: group.key !== "school",
      written: 1,
      skipped: rules.length - 1,
    });
  }
});
test("each group selects precisely its own cards and requires complete delivery", () => {
  expect(availableGroups(catalog).map((g) => cardScope(catalog, g.key).size)).toEqual([
    2433 * 3,
    338 * 3,
    243 * 3,
    60 * 3,
  ]);
  expect(cardScope(catalog, "L05").size).toBe(186 * 3);
  expect(cardScope(catalog, null).size).toBe(3074 * 3);
  expect(
    availableGroups({ ...catalog, rules: catalog.rules.filter((r) => r.unit !== "L05-U03") }).map(
      (g) => g.key,
    ),
  ).toEqual(["school", "b2", "c1"]);
});
test("all 480 exam objectives return to exercises of the same skill", () => {
  let total = 0;
  for (const unit of expectedUnits) {
    const l = lesson.parse(JSON.parse(readFileSync("data/lessons/" + unit + ".json", "utf8")));
    const p = plan.parse(read("units/" + unit));
    const links = practiceLinks(p, l);
    expect(new Set(links.map((link) => link.skill)).size).toBe(4);
    for (const link of links) {
      const activity = l.activities.find((a) => link.href === "/units/" + unit + "/#" + a.id)!;
      expect(activity.objectiveRefs).toContain(link.objectiveRef);
      expect(activity.stage).toBe(link.skill === "reading" ? "processing" : link.skill);
      total++;
    }
  }
  expect(total).toBe(480);
});
