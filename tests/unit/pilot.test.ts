import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { sha } from "../../tools/validate.ts";
import { plan } from "../../schemas/model.ts";
test("pilot scope and anchor freeze", () => {
  const bytes = readFileSync("data/curriculum/units/L00-U01.json");
  expect(sha(bytes)).toBe("e3a9c8198961940bc8c144de4fe47c78894057f13201869e8f2b30d253793c87");
  const p = plan.parse(JSON.parse(bytes.toString()));
  expect(p.exam.sections.reduce((n, s) => n + s.count * s.points, 0)).toBe(100);
});

import { lesson, rights, source } from "../../schemas/model.ts";
import { validate } from "../../tools/validate.ts";
import { readdirSync } from "node:fs";
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const p = plan.parse(json("data/curriculum/units/L00-U01.json"));
const l = lesson.parse(json("data/lessons/L00-U01.json"));
const licenses = readdirSync("data/rights").map((f) => rights.parse(json("data/rights/" + f)));
const sources = readdirSync("data/sources").map((f) => source.parse(json("data/sources/" + f)));
function codes(row: typeof l, full = false) {
  return validate([p], [row], licenses, sources, "personal", full, (id) =>
    readFileSync("assets/" + id + ".wav"),
  )
    .filter((i) => i.severity === "error")
    .map((i) => i.code);
}
test("pilot is preview only", () => {
  expect(codes(l)).toEqual([]);
  expect(codes(l, true)).toContain("COL-02");
  expect(codes(l, true)).toContain("QA-01");
});
test("deliberate mutations block the pilot", () => {
  const cases: [string, (v: typeof l) => void][] = [
    ["VOC-01", (v) => v.words.pop()],
    ["GRM-02", (v) => (v.sentences[0].tokens[0].surface = "Other")],
    ["VOC-03", (v) => (v.sentences[0].tokens[0].senseRef = "future")],
    ["COL-01", (v) => (v.columns[0].requiredUnitRefs = ["L00-U02"])],
    ["REF-01", (v) => (v.activities[2].objectiveRefs = [v.columns[0].id])],
    ["VOC-02", (v) => v.activities.find((a) => a.stage === "revisit")!.targets.pop()],
    ["PHO-01", (v) => (v.words[0].audio.sha256 = "0".repeat(64))],
    ["RGT-01", (v) => (v.words[0].audio.rightsRef = "restricted")],
    ["ASM-02", (v) => (v.activities[0].prompt = p.exam.sections[0].anchor)],
    ["PED-01", (v) => v.activities.reverse()],
  ];
  for (const [code, mutate] of cases) {
    const copy = structuredClone(l);
    mutate(copy);
    expect(codes(copy)).toContain(code);
  }
});
