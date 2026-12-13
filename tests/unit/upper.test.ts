import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { upperVocabulary, sequence } from "../../schemas/catalog.ts";
import { plan } from "../../schemas/model.ts";
import { prompt } from "../../tools/prompt.ts";
import { checkUpper } from "../../tools/contexts.ts";
import { expectedUnits, validate } from "../../tools/validate.ts";
const json = (s: string) => JSON.parse(readFileSync(s + ".json", "utf8"));
const plans = expectedUnits.map((id) => plan.parse(json("data/curriculum/units/" + id)));
const order = expectedUnits.slice(60);
const units = upperVocabulary.parse(json("reference-data/upper-vocabulary")).units;
test("the upper course reserves 60 independent exams, vocabulary frames and earlier explanations", () => {
  const matrix = sequence.parse(json("reference-data/sequence"));
  expect(checkUpper(units, plans, [], false, order).issues).toEqual([]);
  expect(
    checkUpper(units, plans, [], true, order).issues.filter((i) => i.code === "VOC-01"),
  ).toHaveLength(60);
  expect(
    [0, 12, 24, 36, 48].map((i) => units.slice(i, i + 12).flatMap((r) => r.frames.flat()).length),
  ).toEqual([174, 140, 124, 95, 48]);
  for (const [i, p] of plans.slice(60).entries()) {
    expect(p.senseRefs[0]).toBe(p.id + ".focus." + matrix.units[i + 60].lemmas[0]);
    expect(p.coaching!.previous < p.id).toBe(true);
    expect(new Set(p.exam.sections.map((s) => s.skill))).toHaveLength(4);
    expect(prompt(p, "1")).not.toContain(units[i].listeningSample);
    expect(prompt(p, "1", "written")).not.toContain(units[i].listeningSample);
  }
});
test("a missing skill context, a leaked listening sample and future remediation cannot pass", () => {
  const altered = structuredClone(plans);
  const first = altered[60];
  first.senseRefs.pop();
  first.coaching!.previous = altered[61].id;
  first.exam.sections[1].anchor += units[0].listeningSample;
  expect(checkUpper(units, altered, [], false, order).issues.map((i) => i.code)).toEqual([
    "CUR-02",
    "ASM-02",
  ]);
  expect(
    validate(altered, [], [], [], "personal", false, () => undefined).some(
      (i) => i.field === "coaching" && i.entityId === first.id,
    ),
  ).toBe(true);
});
