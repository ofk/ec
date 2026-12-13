import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { sha } from "../../tools/validate.ts";
import { plan } from "../../schemas/model.ts";
test("pilot scope and anchor freeze", () => {
  const bytes = readFileSync("data/curriculum/units/L00-U01.json");
  expect(sha(bytes)).toBe("6a97a23b6fd825c3b0624f936e091dca43d0b02def08dd8f0863939a3ec458f3");
  const prior = JSON.parse(bytes.toString());
  expect(prior.schoolMappings.pop().itemRef).toBe("activity-015");
  expect(sha(JSON.stringify(prior, null, 2) + "\n")).toBe(
    "e3a9c8198961940bc8c144de4fe47c78894057f13201869e8f2b30d253793c87",
  );
  const p = plan.parse(JSON.parse(bytes.toString()));
  expect(p.exam.sections.reduce((n, s) => n + s.count * s.points, 0)).toBe(100);
});

import { lesson, rights, source } from "../../schemas/model.ts";
import { validate } from "../../tools/validate.ts";
import { readdirSync } from "node:fs";
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const p = plan.parse(json("data/curriculum/units/L00-U01.json"));
const pilot = lesson.parse(json("data/lessons/L00-U01.json"));
// Model the unsigned draft separately from the reviewed canonical file.
const l = structuredClone(pilot);
for (const column of l.columns) column.reviewStatus = "pending";
const licenses = readdirSync("data/rights").map((f) => rights.parse(json("data/rights/" + f)));
const sources = readdirSync("data/sources").map((f) => source.parse(json("data/sources/" + f)));
function codes(row: typeof l, full = false, references = sources) {
  return validate([p], [row], licenses, references, "personal", full, (id) =>
    readFileSync("assets/" + id + ".wav"),
  )
    .filter((i) => i.severity === "error")
    .map((i) => i.code);
}
test("unsigned pilot is preview only", () => {
  expect(codes(l)).toEqual([]);
  expect(codes(l, true)).toContain("COL-02");
  const unsigned = sources.map((s) =>
    s.id === "cefr" ? { ...s, reviewStatus: "pending" as const } : s,
  );
  expect(codes(l, true, unsigned)).toContain("QA-01");
});
test("plan references may not reuse goal IDs for exercise IDs", () => {
  const copy = structuredClone(p);
  copy.schoolMappings[0].practiceRef = copy.objectives[0].id;
  expect(
    validate([copy], [], licenses, sources, "personal", false, () => undefined).some(
      (i) => i.code === "REF-01",
    ),
  ).toBe(true);
});
test("Japanese instructions must not conceal reused English answers in an anchor", () => {
  const row = structuredClone(l);
  const changed = structuredClone(p);
  row.activities[0].answer = "I send the file. ファイルを送ります。";
  changed.exam.sections[0].anchor = "I send the file. の動作主を指す。";
  expect(
    validate([changed], [row], licenses, sources, "personal", false, () => undefined).some(
      (i) => i.code === "ASM-02",
    ),
  ).toBe(true);
});
test("deliberate mutations block the pilot", () => {
  const cases: [string, (v: typeof l) => void][] = [
    ["VOC-01", (v) => v.words.pop()],
    ["GRM-02", (v) => (v.sentences[0].tokens[0].surface = "Other")],
    ["VOC-03", (v) => (v.sentences[0].tokens[0].senseRef = "future")],
    ["COL-01", (v) => (v.columns[0].requiredUnitRefs = ["L00-U02"])],
    ["REF-01", (v) => (v.activities[2].objectiveRefs = [v.columns[0].id])],
    [
      "VOC-02",
      (v) => {
        for (const a of v.activities.filter((a) => a.stage === "revisit"))
          a.targets = a.targets.filter((t) => t !== v.phonology[0].id);
      },
    ],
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

import { reviewTargets, accepted } from "../../tools/reviews.ts";
import { reviewRecord } from "../../schemas/review.ts";
test("verifying a shared source renews the entire chapter review, including columns", () => {
  expect(
    pilot.sourceRefs.filter((id) => sources.find((s) => s.id === id)?.reviewStatus !== "checked"),
  ).toEqual([]);
  const current = reviewTargets(pilot, p, sources);
  const previous = reviewTargets(
    pilot,
    p,
    sources.map((s) => (s.id === "ngsl" ? { ...s, reviewStatus: "pending" as const } : s)),
  );
  for (const [i, target] of current.entries()) {
    const record = reviewRecord.parse(json("data/reviews/verified-" + target.entityId + ".json"));
    const old = reviewRecord.parse(json("data/reviews/scope-" + target.entityId + ".json"));
    expect(accepted([old], target)).toBe(false);
    expect(accepted([record], target)).toBe(true);
    expect(accepted([record], previous[i])).toBe(false);
  }
});
test("review signatures follow the exact source, exam and chapter", () => {
  const target = reviewTargets(l, p, sources)[1];
  const evidence = target.sourceRefs.map((sourceRef) => ({
    sourceRef,
    locator: "fixture",
    check: "test",
  }));
  const record = reviewRecord.parse({
    schemaVersion: 1,
    id: "test-record",
    kind: "column",
    entityId: target.entityId,
    contentHash: target.contentHash,
    reviewedAt: "2026-12-13",
    reviewer: "fixture-reviewer",
    author: "fixture-writer",
    method: "independent-ai",
    evidence,
    findings: [],
    scores: {
      question: 20,
      mechanism: 25,
      evidence: 20,
      alternatives: 10,
      uncertainty: 5,
      connection: 5,
    },
    status: "accepted",
    rationale: "test threshold only",
  });
  expect(accepted([record], target)).toBe(true);
  expect(accepted([record], reviewTargets({ ...l, summary: "changed" }, p, sources)[1])).toBe(
    false,
  );
  expect(accepted([record], reviewTargets(l, { ...p, title: "changed" }, sources)[1])).toBe(false);
  expect(
    accepted(
      [record],
      reviewTargets(
        l,
        p,
        sources.map((s) => ({ ...s, version: "changed" })),
      )[1],
    ),
  ).toBe(false);
  expect(reviewRecord.safeParse({ ...record, reviewer: record.author }).success).toBe(false);
  if (record.kind !== "column") throw Error("fixture kind");
  expect(accepted([{ ...record, scores: { ...record.scores, connection: 4 } }], target)).toBe(
    false,
  );
  expect(
    accepted(
      [{ ...record, findings: [{ problem: "test", blocking: true, resolution: "open" }] }],
      target,
    ),
  ).toBe(false);
  const altered = structuredClone(l);
  altered.columns[0].reviewStatus = "reviewed";
  expect(codes(altered)).toContain("COL-01");
});

test("the reviewed pilot needs a distinct approval for each current target", () => {
  const records = readdirSync("data/reviews").map((file) =>
    reviewRecord.parse(json("data/reviews/" + file)),
  );
  const targets = reviewTargets(pilot, p, sources);
  for (const target of targets) {
    expect(accepted(records, target)).toBe(true);
    const omitted = records.filter((r) => r.entityId !== target.entityId);
    expect(accepted(omitted, target)).toBe(false);
    const changed = structuredClone(p);
    changed.exam.sections[0].anchor += "（別問題）";
    expect(accepted(records, reviewTargets(pilot, changed, sources)[0])).toBe(false);
  }
  expect(codes(pilot)).toContain("COL-01");
});

test("listening requires different recordings for recall, review and unseen transfer", () => {
  const check = (mutate: (activity: (typeof l.activities)[number]) => void) => {
    const draft = structuredClone(l);
    const transfer = draft.activities.find((a) => a.id === l.id + ".hear.transfer")!;
    mutate(transfer);
    expect(codes(draft)).toContain("PHO-01");
  };
  check((a) => {
    delete a.sentenceRef;
  });
  check((a) => {
    a.sentenceRef = l.activities.find((t) => t.stage === "listening")!.sentenceRef!;
  });
  check((a) => {
    a.prompt += l.sentences.find((s) => s.id === a.sentenceRef)!.en;
  });
  const draft = structuredClone(l);
  for (const revisit of draft.activities.filter((a) => a.stage === "revisit")) {
    revisit.sentenceRef = draft.activities.find(
      (a) => a.id === l.id + ".hear.retrieval",
    )!.sentenceRef!;
  }
  expect(codes(draft)).toContain("PHO-01");
});
test("a single column or the same question phrased with different punctuation cannot fill both slots", () => {
  const one = structuredClone(l);
  one.columns.pop();
  expect(codes(one, true)).toContain("COL-02");
  const duplicate = structuredClone(l);
  duplicate.columns[1].summaryQuestion = l.columns[0].summaryQuestion + "？";
  duplicate.columns[1].questions[0].question = duplicate.columns[1].summaryQuestion;
  expect(codes(duplicate)).toContain("COL-01");
});
