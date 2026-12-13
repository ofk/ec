import { expectedUnits } from "../../tools/validate.ts";
import { coverage, schoolWords, vocabulary } from "../../tools/coverage.ts";
import { lexicon, school } from "../../schemas/catalog.ts";
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { plan, lesson } from "../../schemas/model.ts";
import { essentialVocabulary, schoolVocabulary } from "../../schemas/catalog.ts";
import { checkContexts, checkEssentials } from "../../tools/contexts.ts";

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
test("all assigned headwords through L02 are taught by their chapter deadlines", () => {
  const lessons = expectedUnits
    .slice(0, 36)
    .map((id) => lesson.parse(load("data/lessons/" + id + ".json")));
  const report = vocabulary(
    readFileSync("reference-data/raw/NGSL_1.2_stats.csv"),
    lexicon.parse(load("reference-data/lexicon.json")),
    lessons,
  );
  expect(report.byLevel[2]).toMatchObject({ due: 652, onTime: 652, delayed: 0, notIntroduced: 0 });
  expect(schoolWords(lessons).primary).toBe(696);
  // School items follow the skill sequence. Basic gerunds are taught in L04-U06.
  const remaining = expectedUnits
    .slice(36, 60)
    .map((id) => lesson.parse(load("data/lessons/" + id + ".json")));
  const plans = expectedUnits
    .slice(0, 60)
    .map((id) => plan.parse(load("data/curriculum/units/" + id + ".json")));
  const baseline = school.parse(load("reference-data/school.json"));
  const covered = coverage(plans, [...lessons, ...remaining], baseline).school.primary;
  expect(
    coverage(plans.slice(0, 36), lessons, baseline)
      .school.primary.filter((r) => !r.taught)
      .map((r) => r.id),
  ).toEqual(["primary-041"]);
  expect(covered.filter((r) => r.assessed && r.taught && r.practiced)).toHaveLength(63);
  const short = lessons.map((l) => ({
    ...l,
    words: l.words.filter((w) => !w.id.includes(".scene.")),
  }));
  expect(
    coverage(plans, short, baseline).school.primary.find((r) => r.id === "primary-022")?.taught,
  ).toBe(false);
});
test("all assigned headwords through L03 are taught by their chapter deadlines", () => {
  const lessons = expectedUnits
    .slice(0, 48)
    .map((id) => lesson.parse(load("data/lessons/" + id + ".json")));
  const report = vocabulary(
    readFileSync("reference-data/raw/NGSL_1.2_stats.csv"),
    lexicon.parse(load("reference-data/lexicon.json")),
    lessons,
  );
  expect(report.byLevel[3]).toMatchObject({
    due: 1402,
    onTime: 1402,
    delayed: 0,
    notIntroduced: 0,
  });
  const venue = lessons.at(-1)!.activities.find((a) => a.id === "L03-U12.venue");
  expect(venue?.targets).toEqual(
    expect.arrayContaining([
      "L03-U12.scene.concert",
      "L03-U12.scene.theater",
      "L03-U12.suggestion",
    ]),
  );
  expect(venue?.objectiveRefs).toContain("L03-U12-goal-speaking");
  const previous = lessons.map((l) =>
    l.id.startsWith("L00-") ? { ...l, words: l.words.filter((w) => !w.id.includes(".scene.")) } : l,
  );
  expect(schoolWords(previous)).toMatchObject({ primary: 679, juniorNew: 773 });
  expect(lessons.filter((l) => l.words.some((w) => w.lemma === "eight")).map((l) => l.id)).toEqual([
    "L00-U08",
    "L03-U11",
  ]);
  expect(schoolWords(lessons)).toMatchObject({ primary: 696, juniorNew: 772, total: 1468 });
});

test("weekdays and counts have full practice independent of the ranked CSV", () => {
  const { units } = essentialVocabulary.parse(load("reference-data/essential-vocabulary.json"));
  const plans = units.map(({ unitRef }) =>
    plan.parse(load("data/curriculum/units/" + unitRef + ".json")),
  );
  const lessons = units.map(({ unitRef }) =>
    lesson.parse(load("data/lessons/" + unitRef + ".json")),
  );
  const report = checkEssentials(units, plans, lessons, true);
  expect(report.issues).toEqual([]);
  expect(report.progress.map((r) => r.linked)).toEqual([7, 10]);
  expect(checkEssentials(units, plans, [], true).issues.map((r) => r.code)).toEqual([
    "VOC-01",
    "VOC-01",
  ]);
  const friday = lessons[0].words.find((w) => w.lemma === "Friday")!;
  lessons[0].activities = lessons[0].activities.filter(
    (a) => a.stage !== "transfer" || !a.targets.includes(friday.id),
  );
  expect(
    checkEssentials(units, plans, lessons, false).issues.some((e) => e.code === "VOC-02"),
  ).toBe(true);
});
test("all assigned headwords through L04 are taught by their chapter deadlines", () => {
  const lessons = expectedUnits
    .slice(0, 60)
    .map((id) => lesson.parse(load("data/lessons/" + id + ".json")));
  const report = vocabulary(
    readFileSync("reference-data/raw/NGSL_1.2_stats.csv"),
    lexicon.parse(load("reference-data/lexicon.json")),
    lessons,
  );
  expect(report.byLevel[4]).toMatchObject({
    due: 2201,
    onTime: 2201,
    delayed: 0,
    notIntroduced: 0,
  });
  const plans = expectedUnits
    .slice(0, 60)
    .map((id) => plan.parse(load("data/curriculum/units/" + id + ".json")));
  const baseline = school.parse(load("reference-data/school.json"));
  const reportAll = coverage(plans, lessons, baseline);
  expect(reportAll.wordCounts).toMatchObject({ primary: 696, juniorNew: 1604, total: 2300 });
  expect(reportAll.school.junior.filter((i) => i.taught && i.assessed && i.practiced)).toHaveLength(
    79,
  );
  const proposal = lessons.at(-1)!.activities.find((a) => a.id === "L04-U12.serviceProposal");
  expect(proposal?.targets).toContain("L04-U12.scene.evaluate");
  const short = lessons.map((l) => ({
    ...l,
    words: l.id.startsWith("L04-") ? l.words.filter((w) => !w.id.includes(".scene.")) : l.words,
  }));
  expect(
    coverage(plans, short, baseline).school.junior.find((i) => i.id === "junior-023")?.taught,
  ).toBe(false);
  const checks = checkContexts(
    schoolVocabulary.parse(load("reference-data/school-vocabulary.json")).units,
    plans,
    lessons,
    true,
  );
  expect(checks.issues).toEqual([]);
  expect(checks.progress.reduce((n, r) => n + r.linked, 0)).toBe(2138);
});
