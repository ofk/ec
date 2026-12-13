import { expectedUnits } from "../../tools/validate.ts";
import { vocabulary } from "../../tools/coverage.ts";
import { lexicon } from "../../schemas/catalog.ts";
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { plan, lesson } from "../../schemas/model.ts";
import { schoolVocabulary } from "../../schemas/catalog.ts";
import { checkContexts } from "../../tools/contexts.ts";

const load = (path: string) => JSON.parse(readFileSync(path, "utf8"));
test("the independently pinned school list has no duplicates, even before material is available", () => {
  const { units } = schoolVocabulary.parse(load("reference-data/school-vocabulary.json"));
  const report = checkContexts(units, [], [], true);
  expect(report.progress.flatMap((r) => r.missing)).toHaveLength(2138);
  expect(report.issues.map((i) => i.code)).toEqual(Array(48).fill("VOC-01"));
  const extra = structuredClone(units);
  extra[5].lemmas.push(extra[2].lemmas[0]);
  expect(checkContexts(extra, [], [], false).issues.some((i) => i.code === "CUR-02")).toBe(true);
});
test("a gloss, repeated answer or an unrelated production cannot satisfy a context", () => {
  const id = "L01-U01";
  const p = plan.parse(load("data/curriculum/units/" + id + ".json"));
  const l = lesson.parse(load("data/lessons/" + id + ".json"));
  const w = l.words.find((w) => w.lemma === "motor")!;
  const example = l.sentences.find((s) => s.id === w.exampleRef)!;
  const ref = id + ".scene.motor";
  w.id = ref;
  p.senseRefs = [ref];
  for (const s of p.exam.sections) s.instructions = "motor";
  const frame = {
    ...l.constructions[0],
    lexicalRefs: [ref],
    exampleRef: example.id,
    form: example.en,
    meaning: example.ja,
  };
  l.constructions = [frame];
  const answers = ["The motor stops.", "Two motors start.", "The motor starts here."];
  l.activities = (["retrieval", "revisit", "transfer"] as const).map((stage, i) => ({
    ...l.activities[0],
    stage,
    targets: [ref, frame.id],
    answer: answers[i],
    objectiveRefs: [p.objectives.find((o) => o.skill === "writing")!.id],
  }));
  const codes = () =>
    checkContexts([{ unitRef: id, lemmas: ["motor"] }], [p], [l], false).issues.map((i) => i.code);
  expect(codes()).toEqual([]);
  l.activities[2].answer = "THE MOTOR STOPS!";
  expect(codes()).toContain("PED-01");
  l.activities[2].answer = "The motorcycle stops.";
  expect(codes()).toContain("VOC-02");
  p.exam.sections[1].instructions = "motorcycle";
  expect(codes()).toContain("ASM-01");
  frame.lexicalRefs = [];
  expect(codes()).toContain("VOC-01");
});
test("all assigned headwords through L01 are taught by their chapter deadlines", () => {
  const lessons = expectedUnits
    .slice(0, 24)
    .map((id) => lesson.parse(load("data/lessons/" + id + ".json")));
  const report = vocabulary(
    readFileSync("reference-data/raw/NGSL_1.2_stats.csv"),
    lexicon.parse(load("reference-data/lexicon.json")),
    lessons,
  );
  expect(report.byLevel[1]).toMatchObject({ due: 322, onTime: 322, delayed: 0, notIntroduced: 0 });
});
