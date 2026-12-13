import type { Lesson, Plan } from "../schemas/model.ts";
import type { UpperVocabulary, SchoolVocabulary } from "../schemas/catalog.ts";
import { expectedUnits, issue, type Issue } from "./validate.ts";

function tokens(s: string) {
  return new Set(s.toLowerCase().match(/[\p{L}’'-]+/gu) ?? []);
}

export function checkContexts(
  units: SchoolVocabulary["units"],
  plans: Plan[],
  lessons: Lesson[],
  full: boolean,
) {
  return inspect(units, plans, lessons, full, expectedUnits.slice(12, 60));
}

export function checkEssentials(
  units: SchoolVocabulary["units"],
  plans: Plan[],
  lessons: Lesson[],
  full: boolean,
) {
  return inspect(units, plans, lessons, full, ["L00-U07", "L00-U08"]);
}

export function checkUpper(
  units: UpperVocabulary["units"],
  plans: Plan[],
  lessons: Lesson[],
  full: boolean,
  order: string[],
) {
  const entries = units
    .slice(0, order.length)
    .map(({ unitRef, frames }) => ({ unitRef, lemmas: frames.flat() }));
  const report = inspect(entries, plans, lessons, full, order, true);
  const index = new Map(plans.map((p) => [p.id, p]));
  const scripts = new Set<string>();
  for (const { unitRef, frames, listeningSample } of units.slice(0, order.length)) {
    const p = index.get(unitRef);
    const l = lessons.find((row) => row.id === unitRef);
    const matches = frames.every((group) => {
      const ref = unitRef + ".usage." + group[0];
      return (
        p?.constructionRefs.includes(ref) &&
        group.every((w) => p.senseRefs.includes(unitRef + ".scene." + w)) &&
        (!l ||
          l.constructions.find((c) => c.id === ref)?.lexicalRefs?.join() ===
            group.map((w) => unitRef + ".scene." + w).join())
      );
    });
    if (!matches || p?.senseRefs.length !== frames.flat().length + 1)
      report.issues.push(issue("CUR-02", unitRef, "frames", "場面の構文と語義の割当を確認"));
    if (
      scripts.has(listeningSample) ||
      JSON.stringify(p ?? {}).includes(listeningSample) ||
      l?.sentences.some((s) => s.en === listeningSample)
    )
      report.issues.push(issue("ASM-02", unitRef, "listening", "試験官用の原稿と指示・練習を分離"));
    if (
      l &&
      unitRef >= "L07-" &&
      !l.activities.some(
        (a) =>
          a.stage === "processing" &&
          a.prompt.split(/\n\s*\n/).filter((paragraph) => /[A-Za-z]+\s+[A-Za-z]+/.test(paragraph))
            .length >= 2,
      )
    ) {
      report.issues.push(
        issue("PED-01", unitRef, "processing", "B2以降の読解には複数の英文段落を用意する"),
      );
    }
    scripts.add(listeningSample);
  }
  return report;
}

function inspect(
  units: SchoolVocabulary["units"],
  plans: Plan[],
  lessons: Lesson[],
  full: boolean,
  order: string[],
  plannedAhead = false,
) {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const progress = units.map(({ unitRef, lemmas }, i) => {
    const l = lessons.find((l) => l.id === unitRef);
    const p = plans.find((p) => p.id === unitRef);
    const required = lemmas.map((lemma) => unitRef + ".scene." + lemma);
    const frames = l?.constructions.filter((g) => g.lexicalRefs) ?? [];
    const linked = frames.flatMap((f) => f.lexicalRefs!);
    const teaching = required.filter(
      (ref, j) =>
        l?.words.some((w) => w.id === ref && w.lemma === lemmas[j]) &&
        p?.senseRefs.includes(ref) &&
        linked.includes(ref),
    );
    const missing = required.filter((ref) => !teaching.includes(ref));
    const started =
      linked.length ||
      p?.senseRefs.some((ref) => ref.startsWith(unitRef + ".scene.")) ||
      l?.words.some((w) => w.id.startsWith(unitRef + ".scene."));
    if (order[i] !== unitRef || lemmas.some((lemma) => seen.has(lemma)))
      issues.push(issue("CUR-02", unitRef, "schoolVocabulary", "順序・重複を確認"));
    for (const lemma of lemmas) seen.add(lemma);
    if ((full || (started && (!plannedAhead || l))) && missing.length)
      issues.push(issue("VOC-01", unitRef, "contexts", "未指導の場面語彙 " + missing.join("、")));
    if (new Set(linked).size !== linked.length || linked.some((id) => !required.includes(id)))
      issues.push(issue("VOC-01", unitRef, "contexts", "場面内の語義に重複または範囲外の参照"));
    if (l && p)
      for (const frame of frames) {
        const refs = frame.lexicalRefs!;
        const example = l.sentences.find((s) => s.id === frame.exampleRef);
        const words = l.words.filter((w) => refs.includes(w.id));
        if (
          !example ||
          example.en !== frame.form ||
          example.ja !== frame.meaning ||
          words.length !== refs.length ||
          words.some((w) => w.exampleRef !== frame.exampleRef)
        )
          issues.push(issue("VOC-02", frame.id, "exampleRef", "用例と対象語を照合"));
        for (const word of words)
          if (p.exam.sections.some((s) => !tokens(s.instructions).has(word.lemma.toLowerCase())))
            issues.push(issue("ASM-01", word.id, "instructions", "語が出題範囲にない技能"));
        const answers = new Set<string>();
        for (const stage of ["retrieval", "revisit", "transfer"]) {
          const acts = l.activities.filter(
            (a) => a.stage === stage && a.targets.includes(frame.id),
          );
          const task = acts[0];
          if (
            acts.length !== 1 ||
            !task ||
            !p.objectives.some(
              (o) =>
                (o.skill === "writing" || o.skill === "speaking") &&
                task.objectiveRefs.includes(o.id),
            ) ||
            words.some(
              (w) =>
                !task.targets.includes(w.id) ||
                !w.forms.some((form) => tokens(task.answer).has(form.toLowerCase())),
            )
          )
            issues.push(issue("VOC-02", frame.id, stage, "対象語を使った産出課題が不足"));
          if (task)
            answers.add(
              [...task.answer.toLowerCase().matchAll(/[\p{L}’'-]+/gu)].map(([t]) => t).join(" "),
            );
        }
        if (answers.size !== 3)
          issues.push(issue("PED-01", frame.id, "answers", "想起・再訪・転移の解答を区別"));
      }
    return {
      unitRef,
      planned: required.length,
      linked: teaching.length,
      frames: frames.length,
      missing,
    };
  });
  return { progress, issues };
}
