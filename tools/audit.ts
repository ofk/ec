import type { BuildSettings } from "./build-settings.ts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Lesson } from "../schemas/model.ts";
import type { FinalExam } from "../schemas/final.ts";
import type { Workshop } from "../schemas/workshop.ts";
import { groupOf } from "./workshops.ts";
import type { Spiral } from "../schemas/spiral.ts";
import { identity } from "./finals.ts";
import { spiralHash } from "./spiral.ts";
import { sha } from "./validate.ts";

type Case = {
  id: string;
  unit: string;
  group: string;
  cue: string;
  notes: string;
  path: string;
  audio?: string;
  fingerprint: string;
};
export function auditList(
  lessons: Lesson[],
  recaps: Spiral[],
  finals: FinalExam[],
  index: { entityId: string; contentHash: string; accepted: boolean }[],
  workshops: Workshop[] = [],
) {
  const result: Case[] = [];
  const hashes = new Map(index.filter((t) => t.accepted).map((t) => [t.entityId, t.contentHash]));
  const covered = new Set<string>();
  function add(
    unit: string,
    group: string,
    id: string,
    cue: string,
    notes: string,
    path: string,
    hash: string | undefined,
    audio?: Lesson["words"][number]["audio"],
  ) {
    if (!hash || covered.has(id)) throw Error("点検対象の重複または版情報不足 " + id);
    covered.add(id);
    const fingerprint = sha(JSON.stringify({ id, group, hash, cue, notes, audio }));
    result.push({
      unit,
      group,
      id,
      cue,
      notes,
      path,
      fingerprint,
      ...(audio ? { audio: audio.id } : {}),
    });
  }
  for (const l of lessons) {
    const unit = l.id,
      path = "lessons/" + unit;
    for (const w of l.words)
      add(
        unit,
        "単語の音声",
        w.audio.id,
        w.lemma,
        [w.ipa, w.stress, w.pos, w.meaning, w.pattern].join("　"),
        path,
        w.audio.sha256,
        w.audio,
      );
    for (const s of l.sentences)
      add(unit, "例文の音声", s.audio.id, s.en, s.ja, path, s.audio.sha256, s.audio);
    add(
      unit,
      "章本文",
      unit,
      l.introduction,
      "語義と用法、訳、音と綴り、初見課題の難度、章試験との分離を確認。",
      path,
      hashes.get(unit),
    );
    for (const c of l.columns)
      add(
        unit,
        "発展コラム",
        c.id,
        c.title,
        c.summaryQuestion + "　原典の該当箇所、機序と代替説明、限界、既習事項との関係を確認。",
        path,
        hashes.get(c.id),
      );
    const b = recaps.find((b) => b.id === unit)!;
    const book = "spiral/" + unit;
    add(
      unit,
      "復習本文",
      unit + ".recap",
      unit + " 導入分",
      "対象語義を異なる文脈で使えているか、語注と訳を確認。",
      book,
      spiralHash(b, l),
    );
    for (const e of b.entries)
      add(unit, "復習の音声", e.audio.id, e.en, e.ja, book, e.audio.sha256, e.audio);
  }
  for (const w of workshops) {
    const unit = groupOf(w.id).last;
    const path = "workshops/" + w.id;
    add(
      unit,
      "課程実習",
      "workshop-" + w.id,
      w.goal,
      "別件への転移、設問・解答例、再挑戦先を点検。",
      path,
      sha(JSON.stringify(w)),
    );
    for (const c of w.cases)
      add(
        unit,
        "課程実習の音声",
        c.audio.id,
        c.transcript,
        c.title + "　数・条件・話者交替が聞き取れるか確認。",
        path,
        c.audio.sha256,
        c.audio,
      );
  }
  for (const f of finals) {
    const s = f.listening,
      path = "curriculum/finals/" + f.id;
    add(
      f.levelRef,
      "段階試験",
      f.id,
      f.title,
      "出題範囲、未知語、設問の曖昧さ、別解と採点条件を確認。",
      path,
      identity(f).fingerprint,
    );
    add(
      f.levelRef,
      "段階試験の音声",
      s.audio.id,
      s.passage,
      "数、固有名、語の切れ目と解答の根拠が聞き取れるか確認。",
      path,
      s.audio.sha256,
      s.audio,
    );
  }
  return result;
}
export function outputAudit(rows: Case[], { edition, outputKey }: BuildSettings) {
  const dir = "generated/audit-" + outputKey + "/";
  mkdirSync(dir, { recursive: true });
  const shell = readFileSync("tools/audit.html", "utf8");
  writeFileSync(
    dir + "index.html",
    shell
      .replaceAll(
        "学校教材",
        edition === "school"
          ? "学校教材"
          : edition === "course"
            ? "英語教材"
            : "英語教材（" + edition.toUpperCase() + "）",
      )
      .replace("<!--cases-->", () => JSON.stringify(rows).replaceAll("<", "\\u003c")),
  );
  writeFileSync(dir + "player.js", readFileSync("tools/audit-player.js"));
}
