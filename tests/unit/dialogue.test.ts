import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { finalExam } from "../../schemas/final.ts";
import { lesson } from "../../schemas/model.ts";
import { renderBatch, type Recording } from "../../tools/audio-batch.ts";
import { dialogue, spokenTurn, renderRecording } from "../../tools/dialogue.ts";
import { sha } from "../../tools/validate.ts";
test("the two synthetic voices differ on identical input and a duplicate profile is rejected", () => {
  const words = "Could you repeat the last word?";
  expect(sha(spokenTurn(words, "en-us", 145))).not.toBe(sha(spokenTurn(words, "en", 145)));
  expect(() => dialogue("One. // Two.", ["en-us", "en-us"], 145)).toThrow();
  expect(() => dialogue("One. // ", ["en-us", "en"], 145)).toThrow();
});
test("dialogue recordings reproduce each turn in the assigned voice including the intervening silence", () => {
  const found: string[] = [];
  const recordings: Recording[] = [];
  for (const name of readdirSync("data/lessons").filter((f) => f >= "L06-U09.json")) {
    const l = lesson.parse(JSON.parse(readFileSync("data/lessons/" + name, "utf8")));
    for (const s of l.sentences.filter((row) => row.en.includes(" // "))) {
      recordings.push({ level: l.id.slice(0, 3), text: s.en, audio: s.audio, exam: false });
      found.push(s.id);
    }
  }
  renderBatch(recordings, true);
  for (const id of ["L06-U09", "L07-U10"]) {
    for (const number of [1, 2, 3, 4]) expect(found).toContain(id + ".listening." + number);
  }
  expect(found).toContain("L07-U10.worked");
  expect(found).toContain("L07-U12.listening.2");
  expect(found).toContain("L07-U12.listening.4");
}, 30000);
test("advanced exam recordings preserve the arguments and responses across the entire discussion", () => {
  const directory = "data/curriculum/finals/";
  const names = readdirSync(directory).filter((f) => f >= "final-L07.json" && f.endsWith(".json"));
  expect(names).toContain("final-L07.json");
  for (const name of names) {
    const { levelRef, listening } = finalExam.parse(
      JSON.parse(readFileSync(directory + name, "utf8")),
    );
    const { passage, audio } = listening;
    expect(passage.split(" // ").length, levelRef).toBeGreaterThanOrEqual(4);
    expect(sha(renderRecording(passage, audio, levelRef, true)), audio.id).toBe(
      sha(readFileSync("assets/" + audio.id + ".wav")),
    );
  }
});
test("audio verification rejects a transcript change even with an unchanged WAV and digest", () => {
  const unit = lesson.parse(JSON.parse(readFileSync("data/lessons/L00-U01.json", "utf8")));
  const row = unit.sentences[0];
  expect(() =>
    renderBatch([{ level: "L00", exam: false, text: row.en + " Again.", audio: row.audio }], true),
  ).toThrow(/合成結果と記録が不一致/);
});
