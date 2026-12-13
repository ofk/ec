import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { lesson, plan, rights } from "../../schemas/model.ts";
import { spiral, spiralReview, type Spiral } from "../../schemas/spiral.ts";
import { finalExam } from "../../schemas/final.ts";
import {
  checkSpiral,
  cloze,
  destination,
  reviewSets,
  spiralHash,
  endReview,
} from "../../tools/spiral.ts";
import { expectedUnits } from "../../tools/validate.ts";
const read = (path: string) => JSON.parse(readFileSync("data/" + path + ".json", "utf8"));
const ids = expectedUnits.slice(0, 12);
// L00-U12 is also reviewed in the first three lessons of L01.
const lessons = expectedUnits.slice(0, 15).map((id) => lesson.parse(read("lessons/" + id)));
const plans = ids.map((id) => plan.parse(read("curriculum/units/" + id)));
const rows = ids.map((id) => spiral.parse(read("spiral/" + id)));
const checks = ids.map((id) => spiralReview.parse(read("spiral-reviews/" + id)));
const rightsList = ["author", "formant"].map((id) => rights.parse(read("rights/" + id)));
const asset = (id: string) => readFileSync("assets/" + id + ".wav");
function compiled(b: Spiral[], strict = false) {
  return checkSpiral(b, checks, plans, lessons, [], rightsList, "personal", asset, strict);
}
test("spaced review uses the fixed denominator, never schedules outside school, and mixes units", () => {
  const result = compiled(rows);
  expect(result.issues).toEqual([]);
  expect(result.coverage.missing).toEqual([]);
  expect(result.coverage.linked).toBe(plans.flatMap((p) => p.senseRefs).length);
  expect(compiled(rows, true).issues).toHaveLength(48);
  expect(
    new Set(
      reviewSets(rows)
        .get("L00-U05")!
        .slice(0, 3)
        .map((r) => r.source),
    ).size,
  ).toBe(3);
  for (const [i, id] of expectedUnits.slice(0, 60).entries())
    for (const n of [0, 1, 2, 3, 11, 19]) {
      const at = destination(id, n);
      if (i + 1 + (n % 3) >= 60) expect(at).toBe(endReview);
      else expect(expectedUnits.indexOf(at) - i).toBe(1 + (n % 3));
    }
  expect(() => destination("L10-U01", 0)).toThrow();
  expect(destination("L05-U12", 2)).toBe("L06-U03");
  expect(destination("L07-U12", 0)).toBe("L08-U01");
  for (const [level, end] of [
    ["L06", "b1-end"],
    ["L08", "b2-end"],
    ["L09", "c1-end"],
  ]) {
    expect(destination(level + "-U10", 2)).toBe(end);
    expect(destination(level + "-U11", 0)).toBe(level + "-U12");
    expect(destination(level + "-U12", 0)).toBe(end);
  }
  expect(cloze(rows[1].entries[0], lessons[1].words)).toBe("A ____ for Max.");
});
test("dropping, duplicating or relabelling a target, leaking answers, missing notes and tampering are detected", () => {
  const code = (change: (b: Spiral) => void) => {
    const copy = structuredClone(rows);
    change(copy[1]);
    return compiled(copy).issues.map((i) => i.code);
  };
  expect(code((b) => b.entries.shift())).toContain("VOC-02");
  expect(code((b) => b.entries.push(b.entries[0]))).toContain("VOC-02");
  expect(code((b) => (b.entries[0].en = "Max."))).toContain("VOC-02");
  expect(code((b) => (b.entries[0].notes = []))).toContain("VOC-03");
  expect(code((b) => (b.entries[0].en = lessons[0].sentences[0].en))).toContain("PED-01");
  expect(code((b) => (b.entries[0].en = lessons[1].activities[0].answer))).toContain("PED-01");
  expect(code((b) => (b.entries[0].audio.sha256 = "0".repeat(64)))).toContain("PHO-01");
  expect(code((b) => (b.entries[0].audio.rightsRef = "missing"))).toContain("RGT-01");
  expect(code((b) => (b.entries[0].ja += "変更"))).toContain("QA-01");
  const altered = structuredClone(lessons[1]);
  altered.words[0].meaning += "変更";
  expect(spiralHash(rows[1], altered)).not.toEqual(checks[1].fingerprint);
  const r = checks[1];
  expect(spiralReview.safeParse({ ...r, reviewer: r.author }).success).toBe(false);
  const exam = finalExam.parse(read("curriculum/finals/final-L00"));
  const copy = structuredClone(rows);
  copy[1].entries[0].en = exam.listening.passage;
  expect(
    checkSpiral(
      copy,
      checks,
      plans,
      lessons,
      [exam],
      rightsList,
      "personal",
      asset,
      false,
    ).issues.map((i) => i.code),
  ).toContain("PED-01");
});
test("each primary sense is retrieved once, including the bridge to L03", () => {
  const primary = expectedUnits.slice(0, 36);
  const groups = primary.map((id) => spiral.parse(read("spiral/" + id)));
  const required = primary.flatMap((id) => plan.parse(read("curriculum/units/" + id)).senseRefs);
  const scheduled = reviewSets(groups);
  const targets = [...scheduled.values()].flatMap((rows) => rows.flatMap((r) => r.targets));
  expect(targets.toSorted()).toEqual(required.toSorted());
  expect(scheduled.get("L03-U01")!.some((r) => r.source === "L02-U12")).toBe(true);
});
test("every planned school sense has a different, signed context and audio within the five levels", () => {
  const school = expectedUnits.slice(0, 60);
  const groups = school.map((id) => spiral.parse(read("spiral/" + id)));
  const syllabus = school.map((id) => plan.parse(read("curriculum/units/" + id)));
  const units = school.map((id) => lesson.parse(read("lessons/" + id)));
  const approved = school.map((id) => spiralReview.parse(read("spiral-reviews/" + id)));
  const exams = Array.from({ length: 5 }, (_, i) =>
    finalExam.parse(read("curriculum/finals/final-L0" + i)),
  );
  const res = checkSpiral(
    groups,
    approved,
    syllabus,
    units,
    exams,
    rightsList,
    "personal",
    asset,
    true,
  );
  expect(res.issues).toEqual([]);
  expect(res.coverage.required).toBe(2433);
  expect(res.coverage.linked).toEqual(res.coverage.required);
  expect(res.coverage.inLaterChapters + res.coverage.finalReview.senses).toBe(2433);
  expect(res.coverage.missing).toEqual([]);
  const sets = reviewSets(groups);
  expect([...sets.keys()].toSorted()).toEqual([...school.slice(1), endReview]);
  expect(sets.get(endReview)!.filter((e) => e.source === "L04-U12")).toHaveLength(
    groups.at(-1)!.entries.length,
  );
  expect(res.coverage.schedule.every((r) => r.at === endReview || r.at > r.source)).toBe(true);
});
