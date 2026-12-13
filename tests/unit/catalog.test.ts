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

test("school policy and exam level claims depend on different verified references", () => {
  const c = outline.parse(json("data/curriculum/outline.json"));
  const sources = readdirSync("data/sources").map((f) => source.parse(json("data/sources/" + f)));
  for (const id of ["policy", "criteria", "grades", "eiken"]) {
    const record = sources.find((s) => s.id === id)!;
    expect(record.reviewStatus).toBe("checked");
    expect(record.hashScope).toBe("file");
    expect(new URL(record.url).hostname).toBe(
      id === "policy" ? "www.mext.go.jp" : "www.eiken.or.jp",
    );
    const issues = checkOutline(
      c,
      sources.filter((s) => s.id !== id),
      [],
    );
    expect(issues.some((e) => e.code === "MS-01")).toBe(true);
  }
});

test("school alignment keeps all missing teaching and word-count requirements visible", () => {
  const baseline = school.parse(json("reference-data/school.json"));
  const plans = readdirSync("data/curriculum/units")
    .map((f) => plan.parse(json("data/curriculum/units/" + f)))
    .filter((p) => p.id <= "L04-U12");
  expect(plans).toHaveLength(60);
  const items = plans.flatMap((p) => p.schoolMappings.map((m) => m.itemRef));
  expect(new Set(items).size).toBe(items.length);
  for (const item of baseline.items.filter((x) => !["primary-022", "junior-023"].includes(x.id))) {
    expect(
      plans.find((p) => p.id === item.unitRef)?.schoolMappings.some((m) => m.itemRef === item.id),
    ).toBe(true);
  }
});

test("initial level teaches every due frequency item with real examples and three productive tasks", () => {
  const lessons = readdirSync("data/lessons")
    .filter((f) => f.startsWith("L00-"))
    .map((f) => lesson.parse(json("data/lessons/" + f)));
  const result = vocabulary(
    readFileSync("reference-data/raw/NGSL_1.2_stats.csv"),
    lexicon.parse(json("reference-data/lexicon.json")),
    lessons,
  );
  expect(result.byLevel[0]).toEqual({
    level: "L00",
    due: 82,
    onTime: 82,
    delayed: 0,
    notIntroduced: 0,
  });
  expect(result.byUnit.flatMap((r) => r.missing)).toEqual(result.missing);
  expect(result.byUnit.filter((r) => r.unitRef.startsWith("L00")).flatMap((r) => r.late)).toEqual(
    [],
  );
  for (const l of lessons.slice(1)) {
    const p = plan.parse(json("data/curriculum/units/" + l.id + ".json"));
    const words = l.words.filter((w) => w.id.startsWith(l.id + "."));
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) {
      expect(
        l.sentences
          .find((s) => s.id === word.exampleRef)
          ?.tokens.some((t) => t.senseRef === word.id),
      ).toBe(true);
      for (const stage of ["retrieval", "revisit", "transfer"]) {
        const activity = l.activities.find((a) => a.stage === stage && a.targets.includes(word.id));
        const tokens: string[] = activity?.answer.toLowerCase().match(/[\p{L}’'-]+/gu) ?? [];
        expect(
          word.forms.some((form) => tokens.includes(form.toLowerCase())),
          word.id + " " + stage,
        ).toBe(true);
      }
      for (const section of p.exam.sections) expect(section.instructions).toContain(word.lemma);
    }
  }
});

test("time and travel words have distinct productive practice and recur in the meeting lesson", () => {
  const next = lesson.parse(json("data/lessons/L02-U08.json"));
  const later = next.activities.filter((a) =>
    ["L02-U08.readSchedule", "L02-U08.hearRideChange", "L02-U08.sendRideChange"].includes(a.id),
  );
  const formsIn = (s: string): string[] => s.toLowerCase().match(/[a-z']+/g) ?? [];
  const reuse = later.flatMap((a) => {
    const sentence = next.sentences.find((s) => s.id === a.sentenceRef);
    return formsIn(sentence?.en ?? a.answer);
  });
  for (const [unit, words] of [
    ["L01-U01", ["where", "here", "back", "every", "day", "after", "hour"]],
    ["L01-U07", ["train", "car", "walk", "drive"]],
  ] as const) {
    const p = plan.parse(json("data/curriculum/units/" + unit + ".json"));
    const l = lesson.parse(json("data/lessons/" + unit + ".json"));
    const productive = p.objectives
      .filter((o) => o.skill === "speaking" || o.skill === "writing")
      .map((o) => o.id);
    for (const lemma of words) {
      const word = l.words.find((w) => w.lemma === lemma)!;
      expect(p.senseRefs).toContain(word.id);
      for (const section of p.exam.sections) expect(formsIn(section.instructions)).toContain(lemma);
      const answers = new Set<string>();
      for (const stage of ["retrieval", "revisit", "transfer"]) {
        const task = l.activities.find(
          (a) =>
            a.stage === stage &&
            a.targets.includes(word.id) &&
            a.objectiveRefs.some((id) => productive.includes(id)) &&
            word.forms.some((form) => formsIn(a.answer).includes(form)),
        );
        expect(task, word.id + " " + stage).toBeDefined();
        answers.add(task!.answer);
      }
      expect(answers.size, word.id).toBe(3);
      expect(
        word.forms.some((form) => reuse.includes(form)),
        word.id,
      ).toBe(true);
    }
  }
});

test("the new listening transfer changes the equipment and timing of the rehearsed report", () => {
  const l = lesson.parse(json("data/lessons/L01-U01.json"));
  const rehearsal = l.activities.find((a) => a.id === "L01-U01.trial.revisit.interval")!;
  const transfer = l.activities.find((a) => a.id === "L01-U01.trial.transfer.exhibit")!;
  const recording = l.sentences.find((s) => s.id === transfer.sentenceRef)!;
  expect(rehearsal.answer).toContain("fans start every hour");
  expect(recording.en).toContain("motor stops every day");
  expect(recording.en).toContain("after an hour");
  expect(transfer.answer).toContain(recording.en);
  expect(transfer.prompt).not.toMatch(/motor|モーター|毎日|一時間/);
});
