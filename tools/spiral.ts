import type { Lesson, Plan, Rights, Target } from "../schemas/model.ts";
import type { FinalExam } from "../schemas/final.ts";
import type { Spiral, SpiralReview } from "../schemas/spiral.ts";
import { requiredUnits, issue, sha, permitted, type Scope, type Issue } from "./validate.ts";
const course = requiredUnits("course");
export const endReview = "school-end";
export const boundaries = [
  { id: endReview, last: "L04-U12", title: "学校課程の総復習" },
  { id: "b1-end", last: "L06-U12", title: "B1課程の総復習" },
  { id: "b2-end", last: "L08-U12", title: "B2課程の総復習" },
  { id: "c1-end", last: "L09-U12", title: "C1志向課程の総復習" },
];
export function terminalReview(id: string) {
  return boundaries.find((b) => b.id === id);
}
export function destination(id: string, index: number) {
  const pos = course.indexOf(id);
  if (pos < 0 || index < 0 || !Number.isInteger(index)) throw Error("復習の章と位置を確認");
  const boundary = boundaries.find((b) => id <= b.last)!;
  const next = course[pos + 1 + (index % 3)];
  return next && next <= boundary.last ? next : boundary.id;
}
export function wordForms(s: string) {
  return s.match(/[\p{L}’'-]+/gu)?.map((t) => t.toLowerCase()) ?? [];
}
const phrase = (s: string) => wordForms(s).join(" ");
export function spiralHash(b: Spiral, l: Lesson) {
  return sha(
    JSON.stringify({
      b,
      words: l.words.map(({ id, forms, pos, meaning, pattern, exampleRef }) => ({
        id,
        forms,
        pos,
        meaning,
        pattern,
        exampleRef,
      })),
      examples: l.sentences.map((s) => s.en),
      destinations: b.entries.map((_, i) => destination(b.id, i)),
    }),
  );
}
export function checkSpiral(
  batches: Spiral[],
  records: SpiralReview[],
  plans: Plan[],
  lessons: Lesson[],
  finals: FinalExam[],
  licenses: Rights[],
  target: Target,
  asset: (id: string) => Buffer | undefined,
  strict: boolean,
  scope: Scope = "school",
) {
  const units = requiredUnits(scope);
  const issues: Issue[] = [];
  const required = plans.filter((p) => units.includes(p.id)).flatMap((p) => p.senseRefs);
  const known = new Map<string, string>();
  const texts = new Set<string>(),
    ids = new Set<string>();
  for (const l of lessons) {
    for (const w of l.words)
      for (const form of w.forms) {
        const key = form.toLowerCase();
        if ((known.get(key) ?? "Z") > l.id) known.set(key, l.id);
      }
    for (const w of l.words) if (l.id >= "L05-U01") texts.add(phrase(w.pattern.split("　")[0]));
    for (const s of l.sentences) texts.add(phrase(s.en));
    for (const a of l.activities) texts.add(phrase(a.answer));
  }
  for (const f of finals)
    for (const s of [f.reading.passage, f.listening.passage, f.speaking.model, f.writing.model]) {
      texts.add(phrase(s));
      for (const sentence of s.split(/[.?!\n]/)) texts.add(phrase(sentence));
    }
  const claims = new Set<string>();
  const schedule: { source: string; at: string; id: string; targets: string[] }[] = [];
  const count = new Set<string>();
  for (const b of batches) {
    const l = lessons.find((l) => l.id === b.id),
      p = plans.find((p) => p.id === b.id);
    if (!l || !p || !units.includes(b.id) || count.has(b.id)) {
      issues.push(issue("REF-01", b.id, "spiral", "参照章または重複を確認"));
      continue;
    }
    count.add(b.id);
    if (!permitted(licenses, target, b.rightsRef))
      issues.push(issue("RGT-01", b.id, "spiral", "利用範囲を確認"));
    const reviews = records.filter((r) => r.id === b.id);
    if (
      reviews.length !== 1 ||
      reviews[0].status !== "accepted" ||
      reviews[0].findings.some((x) => x.blocking) ||
      reviews[0].fingerprint !== spiralHash(b, l)
    )
      issues.push(issue("QA-01", b.id, "spiral", "別の担当による現行版の照合が必要"));
    b.entries.forEach((row, i) => {
      const at = destination(b.id, i);
      const words = wordForms(row.en);
      const error = (code: string, message: string) =>
        issues.push(issue(code, row.id, "spiral", message));
      if (ids.has(row.id) || row.id !== b.id + ".recap." + (i + 1))
        error("REF-01", "復習IDと順序を確認");
      ids.add(row.id);
      if (
        texts.has(phrase(row.en)) ||
        !/[ぁ-んァ-ン一-龠]/u.test(row.ja) ||
        /[ぁ-んァ-ン一-龠]/u.test(row.en)
      )
        error("PED-01", "既出の英文・言語を確認");
      texts.add(phrase(row.en));
      for (const id of row.targets) {
        const w = l.words.find((w) => w.id === id);
        if (
          !w ||
          claims.has(id) ||
          !p.senseRefs.includes(id) ||
          !w.forms.some((f) => words.includes(f.toLowerCase()))
        )
          error("VOC-02", "復習語義と語形、重複を確認 " + id);
        else claims.add(id);
      }
      const forms = row.notes.map((n) => n.form.toLowerCase());
      if (new Set(forms).size !== forms.length || forms.some((f) => !words.includes(f)))
        error("VOC-03", "語注と語形を確認");
      for (const w of new Set(words)) {
        if (!forms.includes(w) && (known.get(w) ?? "~") > (terminalReview(at)?.last ?? at))
          error("VOC-03", "復習時点にない表記に語注が必要 " + w);
      }
      if (!permitted(licenses, target, row.audio.rightsRef)) error("RGT-01", "音声の権利を確認");
      const bytes = asset(row.audio.id);
      if (
        row.audio.id !== b.id + "-recap-" + (i + 1) ||
        !bytes ||
        bytes.length < 45 ||
        bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WAVE" ||
        sha(bytes) !== row.audio.sha256
      )
        error("PHO-01", "復習音声のIDと指紋を確認");
      schedule.push({ source: b.id, at, id: row.id, targets: row.targets });
    });
    if (p.senseRefs.some((id) => !claims.has(id)))
      issues.push(issue("VOC-02", b.id, "spiral", "章別の復習語義が不足"));
  }
  for (const r of records)
    if (!count.has(r.id)) issues.push(issue("REF-01", r.id, "spiral", "復習審査の対象なし"));
  const missing = required.filter((id) => !claims.has(id));
  if (strict)
    for (const id of units)
      if (!count.has(id)) issues.push(issue("VOC-02", id, "spiral", "章をまたぐ復習が未定義"));
  const terminal = schedule.filter((row) => terminalReview(row.at));
  return {
    issues,
    coverage: {
      required: required.length,
      linked: claims.size,
      missing,
      inLaterChapters: schedule
        .filter((row) => !terminalReview(row.at))
        .flatMap((row) => row.targets).length,
      finalReview: {
        questions: terminal.length,
        senses: terminal.flatMap((row) => row.targets).length,
      },
      schedule,
    },
  };
}
type Entry = Spiral["entries"][number];
export function reviewSets(recaps: Spiral[]) {
  const mixed = new Map<string, (Entry & { source: string; turn: number })[]>();
  for (const b of recaps)
    b.entries.forEach((row, i) => {
      const at = destination(b.id, i);
      const list = mixed.get(at) ?? [];
      list.push({ ...row, source: b.id, turn: Math.floor(i / 3) });
      mixed.set(at, list);
    });
  for (const list of mixed.values())
    list.sort((a, b) => a.turn - b.turn || a.source.localeCompare(b.source, "en"));
  return mixed;
}
export function cloze(row: Entry, words: Lesson["words"]) {
  const targets = new Set(
    row.targets.flatMap((ref) =>
      words.find((w) => w.id === ref)!.forms.map((f) => f.toLowerCase()),
    ),
  );
  return row.en.replace(/[\p{L}’'-]+/gu, (word) =>
    targets.has(word.toLowerCase()) ? "____" : word,
  );
}
