import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { upperVocabulary, sequence } from "../../schemas/catalog.ts";
import { spiral } from "../../schemas/spiral.ts";
import { destination, checkSpiral } from "../../tools/spiral.ts";
import { plan, lesson } from "../../schemas/model.ts";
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
test("the opening B1 unit reserves distinct retrieval, later use and review in the next three chapters", () => {
  const id = "L05-U01";
  const l = lesson.parse(json("data/lessons/" + id));
  const b = spiral.parse(json("data/spiral/" + id));
  expect(l.words.map((w) => w.id)).toEqual(plans[60].senseRefs);
  expect(l.columns).toHaveLength(2);
  expect(b.entries.flatMap((e) => e.targets).toSorted()).toEqual(plans[60].senseRefs.toSorted());
  expect(new Set(b.entries.map((_, i) => destination(id, i)))).toEqual(
    new Set(["L05-U02", "L05-U03", "L05-U04"]),
  );
  const repeated = structuredClone(b);
  repeated.entries[0].en = l.words[0].pattern.split("　")[0];
  const issues = checkSpiral(
    [repeated],
    [],
    [plans[60]],
    [l],
    [],
    [],
    "personal",
    () => undefined,
    false,
    "course",
  ).issues;
  expect(issues.some((i) => i.code === "PED-01" && i.entityId === repeated.entries[0].id)).toBe(
    true,
  );
});
test("a single block or a detached Japanese question cannot stand in for two English paragraphs", () => {
  const l = lesson.parse(json("data/lessons/L07-U01"));
  const a = l.activities.find((a) => a.stage === "processing")!;
  const errors = () =>
    checkUpper(units, plans, [l], false, order).issues.filter((i) => i.field === "processing");
  expect(errors()).toEqual([]);
  a.prompt = a.prompt.replaceAll("\n", " ");
  expect(errors()).toHaveLength(1);
  a.prompt += "\n\nどのように判断しますか。";
  expect(errors()).toHaveLength(1);
});
test("each upper reading objective has two different short texts for recall and later practice", () => {
  for (const p of plans.slice(60)) {
    const l = lesson.parse(json("data/lessons/" + p.id));
    const goal = p.objectives.find((o) => o.skill === "reading")!.id;
    const readings = ["retrieval", "revisit"].map((stage) =>
      l.activities.find(
        (a) => a.stage === stage && !a.sentenceRef && a.objectiveRefs.includes(goal),
      ),
    );
    const passages = readings.map((a) => a!.prompt.split(/[ぁ-んァ-ヶ一-龯]/u)[0].trim());
    for (const s of passages) expect(s, p.id).toMatch(/[A-Za-z]+\s+[A-Za-z]+/);
    expect(passages[0]).not.toBe(passages[1]);
  }
});
test("reading cannot borrow listening credit, reuse the first passage or lose its revisit", () => {
  const id = "L05-U01";
  const unit = lesson.parse(json("data/lessons/" + id));
  const check = () =>
    validate(plans, [unit], [], [], "personal", false, () => undefined).filter(
      (i) => i.code === "PED-01",
    );
  const first = unit.activities.find((a) => a.id === id + "-read-retrieval")!;
  const later = unit.activities.find((a) => a.id === id + "-read-revisit")!;
  expect(check()).toEqual([]);
  later.prompt = first.prompt.split("。")[0] + "。もう一度考えます。";
  expect(check().some((i) => i.field === "reading")).toBe(true);
  later.prompt = "この音声を聞いてください。";
  later.sentenceRef = unit.sentences[0].id;
  expect(check().some((i) => i.field === "reading")).toBe(true);
  later.objectiveRefs = [plans[60].objectives.find((o) => o.skill === "writing")!.id];
  expect(check().some((i) => i.entityId.endsWith("goal-reading") && i.field === "revisit")).toBe(
    true,
  );
});
test("the B1, B2 and C1 groups revisit every planned sense before leaving the group", () => {
  for (const [start, end, last] of [
    [60, 84, "b1-end"],
    [84, 108, "b2-end"],
    [108, 120, "c1-end"],
  ] as const) {
    const group = plans.slice(start, end);
    const expected = group.flatMap((p) => p.senseRefs);
    const retrieved: string[] = [];
    for (const [i, p] of group.entries()) {
      const batch = spiral.parse(json("data/spiral/" + p.id));
      for (const [n, e] of batch.entries.entries()) {
        retrieved.push(...e.targets);
        const next = group[i + 1 + (n % 3)]?.id ?? last;
        expect(destination(p.id, n), e.id).toBe(next);
      }
    }
    expect(retrieved.toSorted()).toEqual(expected.toSorted());
  }
});
