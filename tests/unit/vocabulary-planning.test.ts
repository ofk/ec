import { expect, test } from "vitest";
import { inputProfile, schoolPlanning } from "../../tools/vocabulary-planning.ts";

test("input statistics count repeats, isolate unseen forms and keep test passages private", () => {
  const report = inputProfile(
    [
      {
        id: "L01-U01",
        words: [{ lemma: "walk", forms: ["walk", "walked"] }],
        sentences: [],
        activities: [],
      },
      {
        id: "L00-U01",
        words: [{ lemma: "walk", forms: ["walk"] }],
        sentences: [
          { id: "a", tokens: ["Walk", "walk", "walked", "Jo"].map((surface) => ({ surface })) },
          { id: "b", tokens: [{ surface: "walk" }] },
        ],
        activities: [{ sentenceRef: "a" }, { sentenceRef: "a" }],
      },
    ],
    [
      {
        id: "final-L00",
        levelRef: "L00",
        reading: { passage: "Jo walked." },
        listening: { passage: "Walk!" },
      },
    ],
  );
  expect(report.units[0].examples).toMatchObject({ total: 5, prior: 0, current: 3, unmatched: 2 });
  expect(report.units[0].listening).toMatchObject({ total: 4, unmatchedRate: 0.5 });
  expect(report.units[1].examples.unmatchedRate).toBeNull();
  expect(report.finals[0].reading.unmatchedRate).toBe(1);
  expect(report.finals[0].listening.prior).toBe(1);
  expect(JSON.stringify(report)).not.toContain("Jo");
});

function unit(id: string, lemmas: string[], examples: string[] = []) {
  return {
    id,
    words: lemmas.map((lemma) => ({ lemma, forms: [lemma, lemma + "s"] })),
    sentences: [{ tokens: examples.map((surface) => ({ surface })) }],
  };
}

test("distinguishes later forms from same-chapter repetitions and gloss-only candidates", () => {
  const units = [
    unit("L05-U01", ["box"], ["fans", "desk"]),
    unit("L04-U12", ["Motor", "stop"], ["Motors", "stop", "box", "box"]),
    unit("L00-U01", ["motor", "fan"], ["Fan", "fan", "Box", "desks", "tomorrow"]),
  ];
  const due = [
    { lemma: "box", unitRef: "L03-U04" },
    { lemma: "desk", unitRef: "L04-U03" },
    { lemma: "tomorrow", unitRef: "L05-U01" },
  ];
  const result = schoolPlanning(units, due);
  expect(result).toEqual(schoolPlanning(units.toReversed(), due));
  expect(result.through).toBe("L04-U12");
  expect(result.byUnit).toEqual([
    { unitRef: "L00-U01", introduced: ["motor", "fan"], noLaterForm: ["fan"] },
    { unitRef: "L04-U12", introduced: ["stop"], noLaterForm: ["stop"] },
  ]);
  expect(result.unlistedInExamples).toEqual([
    {
      lemma: "box",
      unitRef: "L03-U04",
      chapters: 2,
      tokens: 3,
      occurrences: { "L00-U01": 1, "L04-U12": 2 },
    },
  ]);
  expect(result.byLevel.map((l) => l.introduced)).toEqual([2, 1]);
});

test("keeps both school floors when bringing late and early words into primary", () => {
  const units = [unit("L02-U12", ["bus", "pin"]), unit("L03-U01", ["door", "Bus", "meeting"])];
  const result = schoolPlanning(units, [
    { lemma: "door", unitRef: "L02-U07" },
    { lemma: "bus", unitRef: "L03-U03" },
    { lemma: "list", unitRef: "L04-U12" },
  ]);
  expect(result.projection).toEqual({
    primaryDue: 1,
    primaryOther: 2,
    bringForward: ["door"],
    juniorDue: 2,
    juniorAlreadyInPrimary: 1,
    juniorOther: 1,
    juniorNewAfterMoves: 2,
    juniorSupplement: 1598,
    minimumPrimary: 600,
    minimumJuniorNew: 1600,
    minimumTotal: 2200,
    minimumAdditions: 2196,
  });
});

test("scheduled words above the floors survive the projection even without lesson data", () => {
  const due = (unitRef: string, length: number) =>
    Array.from({ length }, (_, i) => ({ lemma: unitRef + i, unitRef }));
  const result = schoolPlanning([], [...due("L01-U01", 652), ...due("L03-U01", 1602)]);
  expect(result.through).toBeNull();
  expect(result.projection).toMatchObject({
    minimumPrimary: 652,
    minimumJuniorNew: 1602,
    juniorSupplement: 0,
    minimumTotal: 2254,
    minimumAdditions: 2254,
  });
});
