import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { renderBatch } from "./audio-batch.ts";
import { readJson } from "./json.ts";
import { lesson } from "../schemas/model.ts";
import { workshop } from "../schemas/workshop.ts";
import { groupOf } from "./workshops.ts";
import { spiral } from "../schemas/spiral.ts";
import { finalExam } from "../schemas/final.ts";

const target = process.argv[2];
const audit = target === "--audit";
if (!target) throw Error("教材ファイルまたは --audit を指定");
function recordings(path) {
  const input = readJson(readFileSync(path, "utf8"));
  if (input?.levelRef) {
    const exam = finalExam.parse(input);
    return { level: exam.levelRef, exam: true, rows: [exam.listening] };
  }
  if (input?.cases) {
    const w = workshop.parse(input);
    return { level: groupOf(w.id).last.slice(0, 3), exam: false, rows: w.cases };
  }
  if (input?.entries) {
    const block = spiral.parse(input);
    return { level: block.id.slice(0, 3), exam: false, rows: block.entries };
  }
  const unit = lesson.parse(input);
  return { level: unit.id.slice(0, 3), exam: false, rows: [...unit.words, ...unit.sentences] };
}
const directories = ["data/lessons", "data/spiral", "data/curriculum/finals", "data/workshops"];
const files = audit
  ? directories.flatMap((dir) =>
      readdirSync(dir)
        .filter((n) => n.endsWith(".json"))
        .map((n) => dir + "/" + n),
    )
  : [target];
if (!audit) mkdirSync("generated/audio", { recursive: true });
const seen = new Set();
const rowsToRender = [];
for (const file of files) {
  const { level, exam, rows } = recordings(file);
  for (const row of rows) {
    const { audio } = row;
    if (seen.has(audio.id)) throw Error("重複 " + audio.id);
    seen.add(audio.id);
    const text = row.en ?? row.lemma ?? row.transcript ?? row.passage;
    rowsToRender.push({ audio, text, level, exam });
  }
}
renderBatch(rowsToRender, audit);
if (!seen.size) throw Error("対象音声なし");
console.log(audit ? "Verified" : "Rendered", seen.size);
