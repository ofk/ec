import type { Lesson } from "../schemas/model.ts";
import type { FinalExam } from "../schemas/final.ts";

export const primaryEnd = "L02-U12";
export const juniorEnd = "L04-U12";
export const primaryMinimum = 600;
export const juniorMinimum = 1600;

type Allocation = { lemma: string; unitRef: string };
type Material = {
  id: string;
  words: Pick<Lesson["words"][number], "lemma" | "forms">[];
  sentences: { tokens: { surface: string }[] }[];
};

type Sample = Omit<Material, "sentences"> & {
  activities: { sentenceRef?: string }[];
  sentences: { id: string; tokens: { surface: string }[] }[];
};
type Paper = Pick<FinalExam, "id" | "levelRef"> &
  Record<"reading" | "listening", { passage: string }>;

// Never use future inflections, even when a lemma already occurs in an earlier chapter.
export function inputProfile(lessons: Sample[], exams: Paper[]) {
  const first = new Map<string, string>();
  const ordered = lessons.toSorted((a, b) => a.id.localeCompare(b.id, "en"));
  for (const l of ordered)
    for (const w of l.words)
      for (const form of w.forms) {
        const key = form.toLowerCase();
        if (!first.has(key)) first.set(key, l.id);
      }
  function count(tokens: string[], end: string, unit?: string) {
    let prior = 0;
    let current = 0;
    for (const t of tokens) {
      const introduced = first.get(t.toLowerCase());
      if (!introduced || introduced > end) continue;
      if (introduced === unit) current++;
      else prior++;
    }
    const total = tokens.length;
    const unmatched = total - prior - current;
    return { total, prior, current, unmatched, unmatchedRate: total ? unmatched / total : null };
  }
  return {
    scope:
      "章の全例文と活動で音声参照された例文（部分集合、各例一度）。別紙試験は段階末までの登録語形と読解・聴解本文を照合し、本文を出力しない。延べ語数。大小文字を無視し、語注・固有名・短縮形でも登録のない表記は未一致。語義や習得を判定しない。",
    units: ordered.map((l) => {
      const refs = new Set(l.activities.map((a) => a.sentenceRef).filter(Boolean));
      const all = l.sentences.flatMap((s) => s.tokens.map((t) => t.surface));
      const heard = l.sentences
        .filter((s) => refs.has(s.id))
        .flatMap((s) => s.tokens.map((t) => t.surface));
      return {
        unitRef: l.id,
        examples: count(all, l.id, l.id),
        listening: count(heard, l.id, l.id),
      };
    }),
    finals: exams.map((f) => {
      const sample = (s: string) =>
        count(s.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [], f.levelRef + "-U12");
      return {
        examRef: f.id,
        reading: sample(f.reading.passage),
        listening: sample(f.listening.passage),
      };
    }),
  };
}

// Project the two school counts after all scheduled introductions have taken place.
// Keep the earliest deadline or actual lesson for each spelling, including early moves.
function project(first: Map<string, string>, due: Map<string, string>) {
  const primary = new Set<string>();
  const junior = new Set<string>();
  const bringForward: string[] = [];
  for (const [word, unit] of due) {
    if (unit <= primaryEnd) primary.add(word);
    else junior.add(word);
  }
  const primaryDue = primary.size;
  const juniorDue = junior.size;
  for (const [word, unit] of first) {
    if (unit <= primaryEnd) primary.add(word);
    else if (primary.has(word)) bringForward.push(word);
    else junior.add(word);
  }
  const juniorBeforeMoves = junior.size;
  for (const word of primary) junior.delete(word);
  const minimumPrimary = Math.max(primaryMinimum, primary.size);
  const minimumJuniorNew = Math.max(juniorMinimum, junior.size);
  return {
    primaryDue,
    primaryOther: primary.size - primaryDue,
    bringForward,
    juniorDue,
    juniorAlreadyInPrimary: juniorBeforeMoves - junior.size,
    juniorOther: juniorBeforeMoves - juniorDue,
    juniorNewAfterMoves: junior.size,
    juniorSupplement: minimumJuniorNew - junior.size,
    minimumPrimary,
    minimumJuniorNew,
    minimumTotal: minimumPrimary + minimumJuniorNew,
    minimumAdditions: minimumPrimary + minimumJuniorNew - first.size,
  };
}

export function schoolPlanning(lessons: Material[], assignments: Allocation[]) {
  const units = lessons
    .filter((l) => l.id <= juniorEnd)
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  const due = new Map(
    assignments
      .filter((a) => a.unitRef <= juniorEnd)
      .map((a) => [a.lemma.toLowerCase(), a.unitRef]),
  );
  const first = new Map<string, string>();
  const forms = new Map<string, Set<string>>();
  const examples = new Map<string, Map<string, number>>();
  for (const unit of units) {
    for (const word of unit.words) {
      const key = word.lemma.toLowerCase();
      if (!first.has(key)) first.set(key, unit.id);
      const spellings = forms.get(key) ?? new Set<string>();
      for (const form of word.forms) spellings.add(form.toLowerCase());
      forms.set(key, spellings);
    }
    for (const sentence of unit.sentences) {
      for (const token of sentence.tokens) {
        const key = token.surface.toLowerCase();
        const counts = examples.get(key) ?? new Map<string, number>();
        counts.set(unit.id, (counts.get(unit.id) ?? 0) + 1);
        examples.set(key, counts);
      }
    }
  }
  const byUnit = units.map(({ id }) => {
    const introduced = [...first].filter(([, start]) => start === id).map(([word]) => word);
    const noLaterForm = introduced.filter(
      (word) =>
        ![...forms.get(word)!].some((form) =>
          [...(examples.get(form)?.keys() ?? [])].some((ref) => ref > id),
        ),
    );
    return { unitRef: id, introduced, noLaterForm };
  });
  const byLevel = [...new Set(units.map((u) => u.id.slice(0, 3)))].map((level) => {
    const rows = byUnit.filter((row) => row.unitRef.startsWith(level));
    return {
      level,
      introduced: rows.flatMap((row) => row.introduced).length,
      noLaterForm: rows.flatMap((row) => row.noLaterForm).length,
    };
  });
  const unlistedInExamples = [...due]
    .flatMap(([lemma, unitRef]) => {
      const counts = examples.get(lemma);
      if (!counts || first.has(lemma)) return [];
      return [
        {
          lemma,
          unitRef,
          chapters: counts.size,
          tokens: [...counts.values()].reduce((a, b) => a + b, 0),
          occurrences: Object.fromEntries(counts),
        },
      ];
    })
    .sort((a, b) => b.chapters - a.chapters || b.tokens - a.tokens);
  return {
    scope:
      "L00〜L04の見出しと例文。大文字小文字を無視。未導入語は見出し、導入後は登録語形と照合。終章も含む。語義・学習・定着の判定には使えない。",
    through: units.at(-1)?.id ?? null,
    byLevel,
    byUnit,
    unlistedInExamples,
    projection: project(first, due),
  };
}
