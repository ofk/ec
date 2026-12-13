import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { plan } from "../../schemas/model.ts";
import {
  chapterPass,
  retention,
  setSkipped,
  ruleOf,
  slots,
  restore,
  empty,
  addAttempt,
  parseResult,
  review,
  summarize,
  mastered,
  localDay,
} from "../../src/lib/progress.ts";
import { prompt } from "../../tools/prompt.ts";
const p = plan.parse(JSON.parse(readFileSync("data/curriculum/units/L00-U01.json", "utf8")));
const rule = ruleOf(p, ["start"]),
  catalog = { version: "0.1.0", rules: [rule] };
const session = {
  attemptId: crypto.randomUUID(),
  assessmentId: rule.exam,
  mode: "qualification" as const,
};
const items = slots(rule).map((q) => ({ ...q, earned: 4 }));
const raw = {
  ...session,
  method: "audio-ai",
  assessmentVersion: 1,
  schemaVersion: 1,
  curriculumVersion: "0.1.0",
  items,
};
const parse = (obj: unknown) => parseResult(JSON.stringify(obj), catalog, session);
const attempt = parse(raw);
test("fixed contract is emitted without keys", () => {
  const output = prompt(p, catalog.version)
    .replaceAll("{attempt}", session.attemptId)
    .replaceAll("{mode}", session.mode);
  const json = JSON.parse(output.split("\n").at(-1)!);
  expect(json.items.every((q: { earned: unknown }) => q.earned === null)).toBe(true);
  expect(summarize(parse(json), rule).total).toBeNull();
  expect(summarize(attempt, rule).total).toBe(80);
  expect(summarize(attempt, rule).passed).toBe(true);
  const below = { ...attempt, scores: items.map((_, i) => (i < 5 ? 2 : 5)) };
  expect(summarize(below, rule).passed).toBe(false);
  expect(summarize({ ...attempt, scores: items.map((_, i) => (i < 5 ? 3 : 5)) }, rule).passed).toBe(
    true,
  );
});
test("reject tampering, mismatched attempt, unassessed voice and omissions", () => {
  for (const patch of [
    { passed: true },
    { mode: "practice" },
    { attemptId: crypto.randomUUID() },
    { method: "text-ai" },
    { curriculumVersion: "0" },
    { items: items.slice(1) },
    { items: items.map(() => items[0]) },
    ...[{ earned: 6 }, { earned: 0.5 }, { possible: 6 }, { objectiveRef: "other" }].map(
      (patch) => ({ items: items.map((q) => ({ ...q, ...patch })) }),
    ),
  ])
    expect(() => parse({ ...raw, ...patch })).toThrow();
  expect(() => parseResult(" ".repeat(32001), catalog, session)).toThrow();
  const missing = parse({
    ...raw,
    items: items.map((q, i) => (i === 19 ? { ...q, earned: null } : q)),
  });
  expect(summarize(missing, rule).passed).toBe(false);
});
test("backup replay cannot promote a practice or an old version", () => {
  const s = empty(catalog);
  addAttempt(s, { ...attempt, mode: "practice" });
  expect(mastered(s, rule)).toBe(false);
  expect(() => addAttempt(s, attempt)).toThrow();
  s.attempts = [];
  addAttempt(s, attempt);
  addAttempt(s, attempt);
  expect(s.attempts.length).toBe(1);
  expect(mastered(restore(JSON.stringify(s), catalog), rule)).toBe(true);
  for (const patch of [
    { schemaVersion: 0 },
    { passed: true },
    { attempts: [attempt, attempt] },
    { attempts: [{ ...attempt, method: "text-ai" }] },
  ])
    expect(() => restore(JSON.stringify({ ...s, ...patch }), catalog)).toThrow();
});
test("skips are reversible per chapter, without scores or retention", () => {
  const s = empty(catalog);
  setSkipped(s, rule, true);
  setSkipped(s, rule, true);
  expect(s.skips).toHaveLength(1);
  expect(s.attempts).toEqual([]);
  expect(s.visits).toEqual([]);
  expect(retention(s, rule)).toEqual([]);
  expect(chapterPass(s, rule)).toBe("skip");
  expect(mastered(s, { ...rule, unit: "L00-U02", exam: "other" })).toBe(false);
  const loaded = restore(JSON.stringify(s), catalog);
  expect(mastered(loaded, rule)).toBe(true);
  setSkipped(loaded, rule, false);
  expect(mastered(loaded, rule)).toBe(false);
  addAttempt(s, attempt);
  expect(chapterPass(s, rule)).toBe("qualification");
  setSkipped(s, rule, false);
  setSkipped(s, rule, true);
  expect(s.skips).toEqual([]);
  expect(s.attempts).toEqual([attempt]);
  expect(mastered(s, rule)).toBe(true);
});
test("restore migrates previous v1 and validates each skip", () => {
  const s = empty(catalog);
  addAttempt(s, attempt);
  expect(restore(JSON.stringify({ ...s, skips: undefined }), catalog)).toEqual(s);
  const entry = { unit: rule.unit, at: attempt.at };
  for (const skips of [
    null,
    {},
    [entry, entry],
    [{ ...entry, unit: "L99-U99" }],
    [{ ...entry, at: "never" }],
    [{ ...entry, passed: true }],
  ])
    expect(() => restore(JSON.stringify({ ...s, skips }), catalog)).toThrow();
});
const writtenSession = { ...session, mode: "written" as const, attemptId: crypto.randomUUID() };
const writtenItems = items.filter((i) => i.skill === "reading" || i.skill === "writing");
const writtenResult = { ...raw, ...writtenSession, method: "text-ai", items: writtenItems };
const parseWritten = (value: unknown) =>
  parseResult(JSON.stringify(value), catalog, writtenSession);
const writtenAttempt = parseWritten(writtenResult);

test("written prompt includes only reading and writing, with matching rubric and scoring slots", () => {
  const output = prompt(p, catalog.version, "written")
    .replaceAll("{attempt}", writtenSession.attemptId)
    .replaceAll("{mode}", writtenSession.mode);
  expect(output).toContain("読解・作文の全10問をまとめて提示");
  expect(output).toContain("全10問を1メッセージで送る");
  expect(output).not.toContain("聴解・発話をそれぞれ5問単位で実施");
  const standard = prompt(p, catalog.version);
  expect(standard).toContain("読解・作文の全10問をまとめて提示");
  expect(standard).toContain("聴解・発話をそれぞれ5問単位で実施");
  expect(standard).toContain("聴解の素材は音声のみで提示");
  for (const section of p.exam.sections) {
    const active = section.skill === "reading" || section.skill === "writing";
    expect(output.includes(section.anchor)).toBe(active);
    expect(output.includes(section.rubric)).toBe(active);
  }
  for (const ref of p.phonologyRefs) expect(output).not.toContain(ref);
  const json = JSON.parse(output.split("\n").at(-1)!);
  expect(json).toEqual({
    ...writtenResult,
    items: writtenItems.map((q) => ({ ...q, earned: null })),
  });
  expect(summarize(parseWritten(json), rule).passed).toBe(false);
});
test("written score out of 50, minimum score and missing result", () => {
  expect(summarize(writtenAttempt, rule)).toEqual({
    totals: [20, null, 20, null],
    total: 40,
    maximum: 50,
    passed: true,
    weak: [],
  });
  const boundary = [3, 3, 3, 3, 3, 5, 5, 5, 5, 5];
  expect(summarize({ ...writtenAttempt, scores: boundary }, rule)).toMatchObject({
    total: 40,
    passed: true,
    weak: [rule.objectives[0]],
  });
  expect(
    summarize({ ...writtenAttempt, scores: [...boundary.slice(0, 9), 4] }, rule),
  ).toMatchObject({ total: 39, passed: false });
  expect(
    summarize({ ...writtenAttempt, scores: [...boundary.slice(0, 9), null] }, rule),
  ).toMatchObject({ total: null, passed: false });
});
test("written mode is bound to the session and can't be inferred from a text-only submission", () => {
  for (const patch of [
    { method: "audio-ai" },
    { mode: "qualification" },
    { items },
    { items: writtenItems.slice(1) },
    { items: items.slice(0, 10) },
    { attemptId: session.attemptId },
    { passed: true },
  ])
    expect(() => parseWritten({ ...writtenResult, ...patch })).toThrow();
  const incomplete = parse({
    ...raw,
    method: "text-ai",
    items: items.map((q) => (writtenItems.includes(q) ? q : { ...q, earned: null })),
  });
  const s = empty(catalog);
  addAttempt(s, incomplete);
  expect(mastered(restore(JSON.stringify(s), catalog), rule)).toBe(false);
  for (const patch of [
    { method: "audio-ai" },
    { mode: "qualification" },
    { scores: attempt.scores },
    { scores: Array(10).fill(6) },
  ])
    expect(() =>
      restore(JSON.stringify({ ...s, attempts: [{ ...writtenAttempt, ...patch }] }), catalog),
    ).toThrow();
});
test("written passes survive restore and skip removal, only full passes initiate delayed assessments", () => {
  const s = empty(catalog);
  setSkipped(s, rule, true);
  addAttempt(s, writtenAttempt);
  const restored = restore(JSON.stringify(s), catalog);
  expect(chapterPass(restored, rule)).toBe("written");
  setSkipped(restored, rule, false);
  expect(mastered(restored, rule)).toBe(true);
  expect(retention(restored, rule)).toHaveLength(0);
  addAttempt(restored, attempt);
  expect(chapterPass(restored, rule)).toBe("qualification");
  expect(retention(restored, rule)).toHaveLength(2);
});
test("local calendar, leap day, repeated answers and lapse", () => {
  const c = review("x", undefined, true, "2024-02-28");
  expect(c.due).toBe("2024-02-29");
  expect(review("x", c, true, c.day)).toEqual(c);
  const d = review("x", c, true, c.due);
  expect(d.due).toBe("2024-03-03");
  expect(review("x", d, false, d.due).due).toBe("2024-03-04");
  expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
});

test("only the first complete assessment per elapsed interval measures retention", () => {
  const start = Date.parse("2026-12-01T01:00:00Z"),
    day = 86400000;
  const state = empty(catalog);
  const at = (days: number) => new Date(start + days * day).toISOString();
  state.attempts.push({ ...attempt, mode: "retention", at: at(0) });
  expect(retention(state, rule)).toEqual([]);
  state.attempts.push({ ...attempt, at: at(1) });
  const delayed = { ...attempt, mode: "retention" as const };
  state.attempts.push(
    { ...delayed, at: at(2) },
    { ...delayed, at: at(8), scores: Array(20).fill(null) },
  );
  const status = (d: number) => retention(state, rule, Date.parse(at(d))).map((t) => t.status);
  expect(status(7.99)).toEqual(["予定", "予定"]);
  expect(status(8)).toEqual(["受験時期", "予定"]);
  expect(status(31)).toEqual(["未測定", "受験時期"]);
  state.attempts.push(
    { ...delayed, at: at(8.5), scores: Array(20).fill(0) },
    { ...delayed, at: at(10) },
    { ...delayed, at: at(31) },
  );
  expect(status(31)).toEqual(["要再練習", "基準到達"]);
  expect(mastered(state, rule)).toBe(true);
});
