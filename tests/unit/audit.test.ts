import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { lesson, plan, source } from "../../schemas/model.ts";
import { spiral } from "../../schemas/spiral.ts";
import { finalExam } from "../../schemas/final.ts";
import { reviewTargets, accepted } from "../../tools/reviews.ts";
import { reviewRecord } from "../../schemas/review.ts";
import { auditList } from "../../tools/audit.ts";
const data = (path: string) => JSON.parse(readFileSync("data/" + path + ".json", "utf8"));
test("the local inspection queue binds playable sources, checked chapters and scripts to their versions", () => {
  const l = lesson.parse(data("lessons/L00-U01"));
  const b = spiral.parse(data("spiral/L00-U01"));
  const f = finalExam.parse(data("curriculum/finals/final-L00"));
  const p = plan.parse(data("curriculum/units/L00-U01"));
  const targets = reviewTargets(
    l,
    p,
    l.sourceRefs.map((s) => source.parse(data("sources/" + s))),
  ).map((t) => ({
    ...t,
    accepted: accepted([reviewRecord.parse(data("reviews/verified-" + t.entityId))], t),
  }));
  const rows = auditList([l], [b], [f], targets);
  const audio = [...l.words, ...l.sentences, ...b.entries, f.listening].map((r) => r.audio.id);
  expect(rows.filter((row) => row.audio).map((r) => r.id)).toEqual(audio);
  expect(rows.filter((row) => !row.audio)).toHaveLength(l.columns.length + 3);
  expect(rows.at(-1)!.cue).toBe(f.listening.passage);
  expect(() => auditList([l], [b], [f], targets.slice(1))).toThrow();
  expect(() => auditList([l, l], [b], [f], targets)).toThrow();
  l.words[0].audio.sha256 = "a".repeat(64);
  expect(auditList([l], [b], [f], targets)[0].fingerprint).not.toBe(rows[0].fingerprint);
});
