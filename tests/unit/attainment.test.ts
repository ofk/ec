import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { plan } from "../../schemas/model.ts";
import { finalExam } from "../../schemas/final.ts";
import { identity } from "../../tools/finals.ts";
import {
  addSitting,
  attainment,
  empty,
  parseSitting,
  restore,
  ruleOf,
  type Catalog,
} from "../../src/lib/progress.ts";
import { grade } from "../../src/lib/level-score.ts";
const rows = (dir: string) =>
  readdirSync(dir)
    .filter((f) => /^((final-)?L0[0-4])/.test(f))
    .map((f) => JSON.parse(readFileSync(dir + "/" + f, "utf8")));
const finals = rows("data/curriculum/finals").map((x) => identity(finalExam.parse(x)));
const plans = rows("data/curriculum/units").map((x) => plan.parse(x));
const catalog: Catalog = {
  version: "0.1.0",
  rules: plans.map((p) => ruleOf(p, [])),
  finals,
  levels: finals.map((f) => ({ id: f.id.slice(6), exam: f.id, cefr: "A1", hints: "", goal: "" })),
  mapped: plans.flatMap((p) =>
    p.schoolMappings.map((m) => ({ id: m.itemRef, objective: m.objectiveRef, unit: p.id })),
  ),
};
const complete = (key: (typeof finals)[number]) => ({
  ...key,
  reading: [5, 5, 5, 5, 0],
  listening: [5, 5, 5, 0, 5],
  writing: [4, 4, 4, 4, 4],
  speaking: [4, 4, 4, 4, 4],
});
const day = "2026-01-01";
test("use the original marks sheet. Never import a declared pass, a partial result or a stale version", () => {
  const raw = complete(finals[0]);
  const s = empty(catalog);
  const sitting = parseSitting(JSON.stringify(raw), day, "24", catalog);
  expect(grade(sitting.sheet, finals)).toMatchObject({ pass: true, total: 80 });
  expect(addSitting(s, sitting)).toBe(true);
  expect(addSitting(s, { ...sitting, minutes: 23 })).toBe(false);
  expect(addSitting(s, { ...sitting, day: "2026-02-01" })).toBe(true);
  expect(restore(JSON.stringify(s), catalog)).toEqual(s);
  expect(restore(JSON.stringify({ ...s, finals: undefined }), catalog).finals).toEqual([]);
  for (const patch of [
    { pass: true },
    { reading: [5, 4, 5, 5, 5] },
    { listening: [null, 5, 5, 5, 5] },
    { writing: [4, 4, 4, 4] },
    { speaking: [5, 6, 5, 5, 5] },
    { version: 0 },
    { fingerprint: "0".repeat(64) },
  ]) {
    const fake = { ...raw, ...patch };
    expect(() => parseSitting(JSON.stringify(fake), day, "", catalog)).toThrow();
    expect(() =>
      restore(JSON.stringify({ ...s, finals: [{ ...sitting, sheet: fake }] }), catalog),
    ).toThrow();
  }
  expect(() => parseSitting(JSON.stringify(raw), "2999-01-01", "", catalog)).toThrow();
  expect(() => parseSitting(JSON.stringify(raw), day, "0", catalog)).toThrow();
  expect(() => restore(JSON.stringify({ ...s, finals: [sitting, sitting] }), catalog)).toThrow();
});
test("only level tests and actual required skill evidence can complete the school milestone", () => {
  const s = empty(catalog);
  s.skips = catalog.rules.map((r) => ({ unit: r.unit, at: new Date().toISOString() }));
  expect(attainment(s, catalog).levels.some((l) => l.complete)).toBe(false);
  for (const f of finals) addSitting(s, { day, minutes: null, sheet: complete(f) });
  expect(attainment(s, catalog).levels.every((l) => l.complete)).toBe(true);
  expect(attainment(s, catalog)).toMatchObject({ covered: 0, done: false });
  s.attempts = catalog.rules.map((r) => ({
    assessmentId: r.exam,
    attemptId: crypto.randomUUID(),
    mode: "written",
    method: "text-ai",
    scores: Array(10).fill(4),
    at: new Date().toISOString(),
  }));
  expect(attainment(s, catalog).covered).toBeGreaterThan(0);
  expect(attainment(s, catalog).done).toBe(false);
  for (const a of s.attempts) {
    a.mode = "qualification";
    a.method = "audio-ai";
    a.scores = Array(20).fill(4);
  }
  expect(attainment(restore(JSON.stringify(s), catalog), catalog)).toMatchObject({
    covered: 142,
    done: true,
  });
  expect(attainment(s, { ...catalog, mapped: catalog.mapped!.slice(1) }).done).toBe(false);
  s.finals.pop();
  expect(attainment(s, catalog).done).toBe(false);
});
test("measured reading speed applies only to the first unseen paper and preserves accuracy", () => {
  const c = { ...catalog, readingLengths: { "final-L00": 30 } };
  const state = empty(c);
  const s = parseSitting(JSON.stringify(complete(finals[0])), day, "12", c, "15");
  addSitting(state, s);
  expect(attainment(state, c).levels[0].attempts[0]).toMatchObject({
    wordsPerMinute: 120,
    parts: expect.arrayContaining([{ skill: "reading", score: 20 }]),
  });
  expect(() => addSitting(state, { ...s, day: "2026-02-01" })).toThrow();
  expect(() => parseSitting(JSON.stringify(s.sheet), day, "2", c, "121")).toThrow();
  expect(() =>
    restore(JSON.stringify({ ...state, finals: [s, { ...s, day: "2026-02-01" }] }), c),
  ).toThrow();
  expect(restore(JSON.stringify(state), c)).toEqual(state);
});
test("optional dated learning time records are bounded, reversible and never confer credit", () => {
  const s = empty(catalog);
  const row = { unit: "L00-U01", day, minutes: 12, prior: "見覚えがある" };
  s.study.push(row);
  expect(restore(JSON.stringify(s), catalog)).toEqual(s);
  expect(restore(JSON.stringify({ ...s, study: undefined }), catalog).study).toEqual([]);
  expect(attainment(s, catalog).covered).toBe(0);
  for (const extra of [
    {},
    { unit: "L00-U02", minutes: 1440 },
    { day: "2026-02-02" },
    { unit: "absent" },
    { day: "2026-02-31", prior: null },
  ]) {
    expect(() =>
      restore(JSON.stringify({ ...s, study: [row, { ...row, ...extra }] }), catalog),
    ).toThrow();
  }
});
