import { test, expect } from "vitest";
import { plan, lesson, rights, text, type Plan } from "../../schemas/model.ts";
import { readJson } from "../../tools/json.ts";
import { validate, permitted, expectedUnits } from "../../tools/validate.ts";
const license = rights.parse({
  id: "A",
  schemaVersion: 1,
  origin: "original",
  transformation: "original",
  license: "LicenseRef-Test",
  attribution: "Test",
  allowedTargets: ["personal", "public"],
  allowGitCloud: true,
  allowRedistribution: false,
  allowAIInput: false,
  verification: "verified",
  basis: "unit test",
  dependencies: [],
});
test.each(['{"a":2,"\\u0061":1}', "1e900", '{"__proto__":{}}', "[1,]", "/*x*/{}"])(
  "strict input %s",
  (s) => expect(() => readJson(s)).toThrow(),
);
test("format, markup and schema", () => {
  expect(readJson('{"a":[{"a":1}]}')).toEqual({ a: [{ a: 1 }] });
  for (const s of ["<img>", "e\u0301", "TODO", " "]) expect(text.safeParse(s).success).toBe(false);
  expect(lesson.safeParse({ id: "L00-U01" }).success).toBe(false);
  expect(rights.safeParse({ ...license, passed: true }).success).toBe(false);
});
test("permissions are cumulative and denied by default", () => {
  const dependent = { ...license, id: "B", dependencies: ["A"], allowAIInput: true };
  expect(permitted([license, dependent], "personal", "B")).toBe(true);
  for (const denied of [
    [],
    [dependent],
    [dependent, { ...license, verification: "pending" as const }],
    [dependent, { ...license, dependencies: ["B"] }],
  ])
    expect(permitted(denied, "personal", "B")).toBe(false);
  expect(permitted([license, dependent], "personal", "B", true)).toBe(false);
  expect(permitted([license], "public", "A")).toBe(false);
  expect(permitted([license], "restricted", "A")).toBe(false);
  const restricted = rights.parse({ ...license, allowedTargets: ["restricted"] });
  expect(permitted([restricted], "restricted", "A")).toBe(true);
  expect(permitted([restricted], "public", "A")).toBe(false);
  expect(permitted([restricted], "restricted", "A", true)).toBe(false);
});
const objectives = (["reading", "listening", "writing", "speaking"] as const).map((skill) => ({
  id: "obj-" + skill,
  skill,
  canDo: skill,
  criterion: skill,
}));
const p: Plan = {
  id: "L00-U01",
  schemaVersion: 1,
  title: "Test",
  rightsRef: "A",
  prerequisites: [],
  objectives,
  schoolMappings: [],
  senseRefs: ["s"],
  constructionRefs: ["g"],
  phonologyRefs: ["p"],
  exam: {
    id: "test",
    version: 1,
    mode: "qualification",
    minutes: 15,
    minimum: 80,
    skillMinimum: 60,
    sections: objectives.map((o) => ({
      skill: o.skill,
      objectiveRef: o.id,
      count: 5,
      points: 5,
      anchor: o.skill,
      instructions: o.skill,
      rubric: o.skill,
    })),
  },
};
const check = (plans: Plan[], full = false) =>
  validate(
    plans,
    [],
    [{ ...license, allowAIInput: true }],
    [],
    "personal",
    full,
    () => undefined,
  ).map((i) => i.code);
test("DAG, references, distribution, required units", () => {
  expect(check([plan.parse(p)])).toEqual([]);
  expect(check([p, p])).toContain("REF-01");
  expect(check([{ ...p, prerequisites: ["L00-U01"] }])).toContain("CUR-01");
  expect(check([{ ...p, exam: { ...p.exam, sections: p.exam.sections.slice(1) } }])).toContain(
    "ASM-01",
  );
  expect(plan.safeParse({ ...p, exam: { ...p.exam, minimum: 79 } }).success).toBe(false);
  expect(expectedUnits.at(-1)).toBe("L09-U12");
  expect(check([p], true).filter((c) => c === "CUR-01")).toHaveLength(120);
});
