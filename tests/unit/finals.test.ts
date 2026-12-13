import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { finalExam, finalReview } from "../../schemas/final.ts";
import { outline } from "../../schemas/catalog.ts";
import { rights, plan, lesson } from "../../schemas/model.ts";
import { checkOverlap } from "../../tools/exam-overlap.ts";
import { checkFinals, examKit, scoreFinal, reviewFinals } from "../../tools/finals.ts";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const all = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => read(dir + "/" + f));
const exams = all("data/curriculum/finals").map((x) => finalExam.parse(x));
const exam = exams[0];
test("four skills are required and neither threshold alone is enough", () => {
  const { blank } = examKit(exam);
  expect(() => scoreFinal(exam, blank)).toThrow();
  const good = {
    ...blank,
    reading: [5, 5, 5, 0, 0],
    listening: [5, 5, 5, 5, 5],
    writing: [4, 4, 4, 4, 4],
    speaking: [4, 4, 4, 4, 4],
  };
  expect(scoreFinal(exam, good)).toMatchObject({ total: 80, pass: true });
  expect(scoreFinal(exam, { ...good, writing: [4, 4, 4, 4, 3] })).toMatchObject({
    total: 79,
    pass: false,
  });
  expect(
    scoreFinal(exam, { ...good, reading: [5, 5, 5, 5, 5], speaking: [3, 3, 3, 3, 2] }),
  ).toMatchObject({ total: 84, pass: false });
  for (const altered of [
    { ...good, version: good.version + 1 },
    { ...good, version: 1 },
    { ...good, extra: 5 },
    { ...good, speaking: [0, 0, 0, 0, 6] },
    { ...good, reading: [5, 5, 5, 0, 1] },
  ])
    expect(() => scoreFinal(exam, altered)).toThrow();
  expect(() => scoreFinal({ ...exam, guide: "変更" }, good)).toThrow();
  expect(finalExam.safeParse({ ...exam, skillMinimum: 59 }).success).toBe(false);
});
test("the guide, both comprehension headings and examiner use the same answer languages", () => {
  expect(exams.map((f) => f.levelRef).sort()).toEqual(
    Array.from({ length: 10 }, (_, i) => "L0" + i),
  );
  for (const f of exams) {
    const { paper, examiner } = examKit(f);
    const both = ["L07", "L08", "L09"].includes(f.levelRef);
    const language = both ? "日本語または英語" : "日本語";
    expect(/日本語または英語|英語または日本語/u.test(f.guide), f.id).toBe(both);
    if (both)
      expect(f.guide.replaceAll(/日本語または英語|英語または日本語/gu, "両言語")).not.toMatch(
        /(?:日本語|英語)(?:のみ)?で答え/u,
      );
    expect(paper).toContain("読解　英文を読み、" + language + "で答えます。");
    expect(paper).toContain("聴解　問題を先に読み、音声を2回聞いて" + language + "で答えます。");
    expect(examiner).toContain("読解と聴解の解答言語は" + language + "です。");
    expect(paper).toContain("作文　英語で書きます。");
    expect(paper).toContain("発話　相手役と英語で話します。");
  }
});
test("the first level exam recombines familiar words without copying practice sentences", () => {
  const material = all("data/lessons")
    .filter((l) => l.id.startsWith("L00-"))
    .map((l) => lesson.parse(l));
  const forms = new Set(
    material.flatMap((l) => l.words.flatMap((w) => w.forms.map((f) => f.toLowerCase()))),
  );
  const sentences = (s: string) =>
    s
      .split(/[.!?\n]/)
      .map((part) =>
        part
          .replace(/^[ABC]　/u, "")
          .toLowerCase()
          .match(/[a-z']+/g)
          ?.join(" "),
      )
      .filter((part): part is string => Boolean(part));
  const practice = new Set(
    material.flatMap((l) =>
      [...l.sentences.map((s) => s.en), ...l.activities.map((a) => a.answer)].flatMap(sentences),
    ),
  );
  const prompts = [exam.reading.passage, exam.listening.passage].flatMap(sentences);
  expect(prompts.filter((s) => practice.has(s))).toEqual([]);
  expect(prompts.flatMap((s) => s.split(" ")).filter((word) => !forms.has(word))).toEqual([
    "max",
    "sue",
    "jo",
    "tom",
    "lisa",
  ]);
  expect(exam.listening.units).toContain("L00-U07");
  expect(exams[2].listening.units).toContain("L02-U11");
  for (const f of [exam, exams[2]]) {
    expect(f.version).toBeGreaterThanOrEqual(2);
    expect(examKit(f).paper).toContain("カナ");
  }
});
test("each level exam covers current goals and enforces scope, permissions and separation", () => {
  const course = outline.parse(read("data/curriculum/outline.json"));
  const licenses = all("data/rights").map((x) => rights.parse(x));
  const plans = all("data/curriculum/units").map((x) => plan.parse(x));
  const lessons = all("data/lessons").map((x) => lesson.parse(x));
  const check = (rows: typeof exams, target: "personal" | "public" = "personal") =>
    checkFinals(rows, course, plans, lessons, licenses, target, (id) =>
      readFileSync("assets/" + id + ".wav"),
    ).map((i) => i.code);
  expect(check(exams)).toEqual([]);
  expect(check([exam], "public")).toContain("RGT-01");
  const altered = structuredClone(exam);
  altered.reading.units[0] = "L04-U01";
  altered.listening.audio.sha256 = "f".repeat(64);
  altered.reading.items[0][0] = altered.reading.items[1][0];
  altered.writing.task = altered.speaking.model;
  altered.objectiveRefs[0] = "other";
  expect(check([altered])).toEqual(expect.arrayContaining(["ASM-01", "ASM-02", "PHO-01"]));
  for (const f of exams) {
    const kit = examKit(f);
    expect(kit.examiner).toContain(f.listening.passage);
    for (const secret of [
      f.listening.passage,
      f.speaking.model,
      f.speaking.followUp,
      f.writing.model,
      ...f.reading.items.map((i) => i[1]),
      ...f.listening.items.map((i) => i[1]),
    ])
      expect(kit.paper).not.toContain(secret);
  }
});
test("reviewing a different revision cannot approve a level exam", () => {
  const reviews = all("data/final-reviews").map((r) => finalReview.parse(r));
  expect(exams.slice(0, 5).map((f) => f.id)).toEqual([
    "final-L00",
    "final-L01",
    "final-L02",
    "final-L03",
    "final-L04",
  ]);
  expect(reviewFinals(exams, reviews, true)).toEqual([]);
  expect(reviewFinals(exams, [], true).every((i) => i.severity === "error")).toBe(true);
  expect(reviewFinals(exams, [...reviews, reviews[0]], true)).not.toEqual([]);
  expect(
    reviewFinals(exams, [{ ...reviews[0], fingerprint: "0".repeat(64) }], true).some(
      (i) => i.field === "fingerprint",
    ),
  ).toBe(true);
});
test("the examiner set rejects sentences reused inside longer text or with substituted names and quantities", () => {
  const altered = structuredClone(exam);
  altered.listening.passage = "Go ahead. Please send Sam three files by Friday.";
  const practice = lesson.parse(read("data/lessons/L05-U01.json"));
  practice.activities[0].answer = "解答例　Please send Kim 5 files by Monday. Check your email.";
  expect(checkOverlap([altered], [], [practice], [], []).map((i) => i.field)).toEqual([
    "listening",
  ]);
  expect(
    checkOverlap([altered], [], [], [], ["Please send Tom two files by Friday."]),
  ).toHaveLength(1);
  expect(checkOverlap([altered], [], [], [], ["Please check all three files by Friday."])).toEqual(
    [],
  );
});
