import { skills, type Lesson, type Plan, type Rights, type Target } from "../schemas/model.ts";
import type { Workshop, WorkshopReview } from "../schemas/workshop.ts";
import { expectedUnits, issue, sha, permitted, type Issue } from "./validate.ts";
import { boundaries } from "../src/lib/groups.ts";
import { examSentences } from "./exam-overlap.ts";
import { wordForms } from "./spiral.ts";

// Independent lower bounds for the two practice rounds, not exam cut scores.
export const minimumWords = {
  b1: [145, 95, 60, 40],
  b2: [250, 165, 110, 75],
  c1: [330, 210, 150, 95],
};
export function groupOf(id: Workshop["id"]) {
  return boundaries.find((g) => g.key === id)!;
}
export function workshopHash(w: Workshop, lessons: Lesson[], plans: Plan[]) {
  const units = expectedUnits.filter((u) => groupOf(w.id).levels.includes(u.slice(0, 3)));
  return sha(
    JSON.stringify({
      w,
      links: units.map((unit) => {
        const l = lessons.find((l) => l.id === unit);
        const coaching = plans.find((p) => p.id === unit)?.coaching;
        const refs = [
          w.retries.find((r) => r.unit === unit)?.activityRef,
          ...w.repairs.map((r) => r.activityRef),
          coaching?.retry,
          coaching?.from,
          ...(l?.activities
            .filter((a) => a.stage === "transfer" && a.sentenceRef)
            .map((a) => a.id) ?? []),
        ];
        const activities = l?.activities.filter((a) => refs.includes(a.id));
        return [
          unit,
          coaching,
          activities,
          l?.sentences.filter((s) => activities?.some((a) => a.sentenceRef === s.id)),
        ];
      }),
    }),
  );
}
export function workshopTexts(w: Workshop) {
  return [
    w.goal,
    w.compare,
    ...w.cases.flatMap((c) => [
      c.title,
      c.passage,
      c.transcript,
      ...c.notes.flatMap((n) => [n.form, n.meaning]),
      ...skills.flatMap((skill) => Object.values(c[skill])),
    ]),
    ...w.vocabulary.flatMap((v) => [v.form, v.meaning, v.example]),
    ...w.repairs.flatMap((r) => [r.when, r.action, r.check]),
    ...w.retries.map((r) => r.instruction),
  ];
}
const words = (s: string) => wordForms(s).filter((token) => /[a-z]/i.test(token));
const contains = (text: string, form: string) =>
  (" " + words(text).join(" ") + " ").includes(" " + words(form).join(" ") + " ");
export function lengths(c: Workshop["cases"][number]) {
  return [c.passage, c.transcript, c.writing.model, c.speaking.model].map((t) => words(t).length);
}
export function checkWorkshops(
  rows: Workshop[],
  reviews: WorkshopReview[],
  lessons: Lesson[],
  plans: Plan[],
  required: string[],
  licenses: Rights[],
  target: Target,
  asset: (id: string) => Buffer | undefined,
  strict: boolean,
) {
  const issues: Issue[] = [];
  const needed = boundaries.filter((g) => g.key !== "school" && required.includes(g.last));
  for (const g of needed) {
    if (rows.filter((w) => w.id === g.key).length !== 1 && strict)
      issues.push(issue("CUR-02", g.key, "workshops", "課程実習が必要"));
  }
  for (const r of reviews)
    if (!rows.some((w) => w.id === r.id))
      issues.push(issue("REF-01", r.id, "workshopReview", "実習のないレビュー"));
  const seen = new Set<string>();
  for (const w of rows) {
    const g = groupOf(w.id);
    const error = (field: string, message: string, code = "CUR-02") => {
      issues.push(issue(code, w.id, field, message));
    };
    if (!needed.includes(g) || !permitted(licenses, target, w.rightsRef))
      error("rightsRef", "課程範囲と権利を確認", "RGT-01");
    const units = expectedUnits.filter((u) => g.levels.includes(u.slice(0, 3)));
    const chapters = lessons.filter((l) => units.includes(l.id));
    if (
      w.retries.length !== units.length ||
      !units.every((u) => w.retries.some((r) => r.unit === u))
    )
      error("retries", "課程の全章で再挑戦が必要");
    for (const r of w.retries) {
      const chapter = chapters.find((l) => l.id === r.unit);
      if (!chapter?.activities.some((a) => a.id === r.activityRef))
        error(r.unit, "同章の再挑戦先を確認", "REF-01");
    }
    const covered = new Set<string>();
    for (const skill of skills) {
      const repair = w.repairs.find((r) => r.skill === skill);
      const chapter = chapters.find((l) =>
        l.activities.some(
          (a) =>
            a.id === repair?.activityRef &&
            a.stage === (skill === "reading" ? "processing" : skill) &&
            (skill !== "listening" || a.sentenceRef),
        ),
      );
      if (!chapter) error(skill, "同じ課程内の該当技能の練習が必要", "REF-01");
      else covered.add(chapter.id.slice(0, 3));
    }
    if (g.levels.some((level) => !covered.has(level))) error("repairs", "各段階の練習を使うこと");
    if (
      w.vocabulary.some((v) => !contains(v.example, v.form)) ||
      new Set(w.vocabulary.map((v) => v.form.toLowerCase())).size !== w.vocabulary.length
    )
      error("vocabulary", "重複と用例内の語形を確認");
    for (const [i, c] of w.cases.entries()) {
      const label = "cases." + i;
      if (
        lengths(c).some((n, j) => n < minimumWords[w.id][j]) ||
        [c.passage, c.writing.model].some(
          (t) => t.split(/\n\s*\n/).filter((s) => s.trim()).length < 2,
        )
      )
        error(label, "読解・聴解・作文・発話の語数と段落を確認");
      if (c.notes.some((n) => !contains(c.passage + " " + c.transcript, n.form)))
        error(label, "語注の引用を確認");
      const turns = c.transcript.split(" // ");
      const a = c.audio;
      const bytes = asset(a.id);
      if (
        turns.length < 4 ||
        turns.some((t) => !words(t).length) ||
        a.method !== "TTS" ||
        a.voice !== "meSpeak 2.0.2 en-us / en" ||
        a.rightsRef !== "formant" ||
        !permitted(licenses, target, a.rightsRef) ||
        a.id !== "workshop-" + w.id + "-" + (i + 1) ||
        !bytes ||
        bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WAVE" ||
        sha(bytes) !== a.sha256
      )
        error(label, "対話・話者・権利・音声指紋を確認", "RGT-01");
      const phrases = new Set(
        [
          c.passage,
          c.transcript,
          c.writing.model,
          c.speaking.model,
          c.speaking.followUp,
          c.speaking.reply,
        ].flatMap(examSentences),
      );
      if ([...phrases].some((p) => seen.has(p)))
        error(label, "人名・数詞を含め、別件の英文を作成", "ASM-02");
      for (const p of phrases) seen.add(p);
    }
    const review = reviews.find((r) => r.id === w.id);
    if (
      (strict || review) &&
      (!review ||
        review.author !== w.author ||
        review.status !== "accepted" ||
        review.findings.some((f) => f.blocking) ||
        review.fingerprint !== workshopHash(w, lessons, plans))
    )
      error("review", "現在の原稿と参照先に対応した独立レビューが必要", "REV-01");
  }
  return issues;
}
