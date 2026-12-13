import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { lesson, plan, rights } from "../../schemas/model.ts";
import { workshop, workshopReview, type Workshop } from "../../schemas/workshop.ts";
import { checkWorkshops, workshopHash, workshopTexts } from "../../tools/workshops.ts";
import { expectedUnits } from "../../tools/validate.ts";
import { checkOverlap } from "../../tools/exam-overlap.ts";
import { finalExam } from "../../schemas/final.ts";
const read = (p: string) => JSON.parse(readFileSync("data/" + p + ".json", "utf8"));
const licenses = ["author", "formant"].map((id) => rights.parse(read("rights/" + id)));
const unitIds = expectedUnits.slice(60, 84);
const lessons = unitIds.map((id) => lesson.parse(read("lessons/" + id)));
const plans = unitIds.map((id) => plan.parse(read("curriculum/units/" + id)));
const w = workshop.parse(read("workshops/b1"));
const review = workshopReview.parse(read("workshop-reviews/b1"));
const asset = (id: string) => readFileSync("assets/" + id + ".wav");
const run = (row: Workshop) =>
  checkWorkshops([row], [review], lessons, plans, unitIds, licenses, "personal", asset, true);
test("review ties both cases to the actual training, including audio used for transfer", () => {
  expect(run(w)).toEqual([]);
  const altered = structuredClone(lessons);
  const a = altered.at(-1)!.activities.find((a) => a.stage === "transfer" && a.sentenceRef)!;
  altered.at(-1)!.sentences.find((s) => s.id === a.sentenceRef)!.en += " The terms have changed.";
  expect(workshopHash(w, altered, plans)).not.toBe(review.fingerprint);
  const changed = structuredClone(w);
  changed.cases[1].speaking.reply += " Please check again.";
  expect(run(changed).map((i) => i.code)).toContain("REV-01");
});
test("reject cross-group and mismatched activities, cut passages, duplicates and tampered recordings", () => {
  const changed = structuredClone(w);
  changed.repairs[1].activityRef = "L07-U03-audio-task-1";
  changed.retries[0].activityRef = changed.retries[1].activityRef;
  changed.retries.pop();
  changed.cases[1].passage = changed.cases[0].passage;
  changed.cases[1].writing.model = "One sentence.";
  changed.cases[1].audio.sha256 = "0".repeat(64);
  expect(run(changed).map((i) => i.code)).toEqual(
    expect.arrayContaining(["REF-01", "CUR-02", "ASM-02", "RGT-01", "REV-01"]),
  );
  expect(run(changed).map((i) => i.field)).toEqual(
    expect.arrayContaining(["retries", "listening", "L05-U01", "cases.1"]),
  );
});
test("final prompts cannot be reused even as supplementary vocabulary examples", () => {
  const f = finalExam.parse(read("curriculum/finals/final-L06"));
  const changed = structuredClone(w);
  changed.vocabulary[0].example = f.reading.passage;
  expect(
    checkOverlap([f], [], [], [], workshopTexts(changed)).some((i) => i.field === "reading"),
  ).toBe(true);
});
