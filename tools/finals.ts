import type { BuildSettings } from "./build-settings.ts";
import { mkdirSync, writeFileSync } from "node:fs";
import type { Outline } from "../schemas/catalog.ts";
import { marks, type FinalExam, type FinalReview } from "../schemas/final.ts";
import { skills, type Lesson, type Plan, type Rights, type Target } from "../schemas/model.ts";
import { issue, permitted, sha, type Issue } from "./validate.ts";

export function checkFinals(
  exams: FinalExam[],
  course: Outline,
  plans: Plan[],
  lessons: Lesson[],
  licenses: Rights[],
  target: Target,
  asset: (id: string) => Buffer | undefined,
) {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const audioIds = new Set(
    lessons.flatMap((l) => [...l.words, ...l.sentences].map((s) => s.audio.id)),
  );
  const practice = new Set(
    lessons.flatMap((l) => [
      ...l.sentences.map((s) => s.en),
      ...l.activities.flatMap((a) => [a.prompt, a.answer]),
    ]),
  );
  for (const p of plans) for (const s of p.exam.sections) practice.add(s.anchor);
  for (const exam of exams) {
    const level = course.levels.find((row) => row.id === exam.levelRef);
    const error = (code: string, field: string, message: string) =>
      issues.push(issue(code, exam.id, field, message, "data/curriculum/finals"));
    if (
      !level ||
      level.assessmentId !== exam.id ||
      seen.has(exam.id) ||
      !level.objectives.every((o) => exam.objectiveRefs.includes(o.id))
    )
      error("ASM-01", "id", "段階・目標・試験の参照不一致");
    if (level?.units.some((u) => !lessons.some((l) => l.id === u.id)))
      error("CUR-01", "levelRef", "対象段階の教材不足");
    seen.add(exam.id);
    for (const skill of skills) {
      const section = exam[skill];
      if (
        !section.units.some((u) => u.startsWith(exam.levelRef + "-")) ||
        section.units.some(
          (u) =>
            u.slice(0, 3) > exam.levelRef ||
            !lessons.some((l) => l.id === u) ||
            !plans.some((p) => p.id === u && p.objectives.some((o) => o.skill === skill)),
        )
      )
        error("ASM-01", skill, "出題範囲に未履修章または対象段階の欠落");
      const rows =
        "items" in section ? [section.passage, ...section.items.map((i) => i[0])] : [section.task];
      for (const row of rows) {
        if (seen.has(row) || practice.has(row)) error("ASM-02", skill, "出題文の重複");
        seen.add(row);
      }
    }
    const a = exam.listening.audio;
    if (audioIds.has(a.id) || a.id !== exam.id + "-audio-1")
      error("REF-01", "audio", "音声IDを専用にする");
    audioIds.add(a.id);
    if (![a.rightsRef, exam.rightsRef].every((r) => permitted(licenses, target, r)))
      error("RGT-01", "rightsRef", "試験または音声の権利不足");
    const bytes = asset(a.id);
    if (
      !bytes ||
      bytes.length <= 44 ||
      bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WAVE" ||
      sha(bytes) !== a.sha256
    )
      error("PHO-01", "audio", "聴解音声の形式・指紋不一致");
    const paper = examKit(exam).paper;
    for (const answer of [
      exam.listening.passage,
      ...[...exam.reading.items, ...exam.listening.items].map((item) => item[1]),
      exam.writing.model,
      exam.speaking.model,
      exam.speaking.followUp,
    ])
      if (paper.includes(answer)) error("ASM-02", "paper", "試験官用の文が問題用紙に含まれる");
  }
  return issues;
}
export function reviewFinals(exams: FinalExam[], reviews: FinalReview[], full: boolean) {
  const issues: Issue[] = [];
  for (const r of reviews) {
    const exam = exams.find((f) => f.id === r.id);
    if (!exam || identity(exam).fingerprint !== r.fingerprint)
      issues.push(issue("QA-01", r.id, "fingerprint", "段階試験の審査記録と原稿が不一致"));
  }
  for (const f of exams) {
    const matches = reviews.filter((r) => r.id === f.id);
    if (matches.length !== 1 || matches[0].status !== "accepted")
      issues.push(
        issue(
          "QA-01",
          f.id,
          "review",
          "段階試験の独立審査が必要",
          "data/final-reviews",
          full ? "error" : "review",
        ),
      );
  }
  return issues;
}
function identity(exam: FinalExam) {
  return { id: exam.id, version: exam.version, fingerprint: sha(JSON.stringify(exam)) };
}
export function scoreFinal(exam: FinalExam, raw: unknown) {
  const result = marks.parse(raw);
  const key = identity(exam);
  if (
    result.id !== key.id ||
    result.version !== key.version ||
    result.fingerprint !== key.fingerprint
  )
    throw Error("試験・版・原稿の不一致");
  const parts = skills.map((skill) => ({
    skill,
    score: result[skill].reduce<number>((a, b) => a + b, 0),
  }));
  const total = parts.reduce((s, p) => s + p.score, 0);
  return {
    ...key,
    parts,
    total,
    pass: total >= exam.minimum && parts.every((p) => p.score * 4 >= exam.skillMinimum),
  };
}
export function examKit(exam: FinalExam) {
  const number = (rows: string[]) => rows.map((row, i) => i + 1 + ". " + row).join("\n");
  const key = identity(exam);
  const title = [
    exam.id + " v" + exam.version + "　" + exam.title,
    "内部評価　" + exam.minutes + "分　四技能 各25点　総合80点以上かつ各15点以上",
    "初回・再受験の別と実施日を手元に記録してください。",
  ].join("\n");
  const paper =
    [
      title,
      exam.guide,
      "読解　英文を読み、日本語で答えます。",
      exam.reading.passage,
      number(exam.reading.items.map((x) => x[0])),
      "聴解　問題を先に読み、音声を2回聞いて日本語で答えます。",
      number(exam.listening.items.map((x) => x[0])),
      "作文　英語で書きます。",
      exam.writing.task,
      "発話　相手役と英語で話します。",
      exam.speaking.task,
    ].join("\n\n") + "\n";
  const examiner =
    [
      title,
      "受験者には paper.txt だけを渡し、聴解で listen.wav を2回再生します。聞き取れない音声や実施できない技能があれば判定を保留します。",
      "発話での相手役の台詞・追質問",
      exam.speaking.followUp,
      "読解と聴解は各問5点または0点。意味が一致する別解を認めます。採点は全技能が済んでから行います。",
      "読解の解答",
      number(exam.reading.items.map((x) => x[1])),
      "聴解の台本",
      exam.listening.passage,
      "聴解の解答",
      number(exam.listening.items.map((x) => x[1])),
      "産出は各観点について達成5、軽い誤り4、大意は成立3、一部のみ2、断片1、未達0。言い換えを認め、同じ誤りを二重に引きません。",
      "作文の一例",
      exam.writing.model,
      number(exam.writing.checks),
      "発話の一例",
      exam.speaking.model,
      number(exam.speaking.checks),
      "各観点を順番に採点票へ転記します。初見性や難度は再受験で変わり得ます。外部の認定には使えません。",
    ].join("\n\n") + "\n";
  const empty = Array.from({ length: 5 }, () => null);
  return {
    paper,
    examiner,
    blank: {
      ...key,
      reading: [...empty],
      listening: [...empty],
      writing: [...empty],
      speaking: [...empty],
    },
  };
}
export function outputFinals(
  exams: FinalExam[],
  { profile, edition, outputKey }: BuildSettings,
  asset: (id: string) => Buffer | undefined,
) {
  for (const exam of exams) {
    const kit = examKit(exam);
    const dir = "generated/finals-" + outputKey + "/" + exam.id;
    const bytes = asset(exam.listening.audio.id);
    if (!bytes || sha(bytes) !== exam.listening.audio.sha256) throw Error("試験音声の差し替え");
    mkdirSync(dir, { recursive: true });
    const files: Record<string, string | Buffer> = {
      "paper.txt": kit.paper,
      "examiner.txt": kit.examiner,
      "listen.wav": bytes,
      "marks.json": JSON.stringify(kit.blank, null, 2) + "\n",
    };
    const hashes: Record<string, string> = {};
    for (const [file, content] of Object.entries(files)) {
      writeFileSync(dir + "/" + file, content);
      hashes[file] = sha(content);
    }
    writeFileSync(
      dir + "/manifest.json",
      JSON.stringify({ profile, edition, ...identity(exam), hashes }, null, 2) + "\n",
    );
  }
}
