import type { Outline, School, Lexicon, Sequence } from "../schemas/catalog.ts";
import type { Source, Plan, Lesson } from "../schemas/model.ts";
import { expectedUnits, requiredUnits, type Scope, issue, sha, type Issue } from "./validate.ts";
import {
  primaryEnd,
  juniorEnd,
  primaryMinimum,
  juniorMinimum,
  schoolPlanning,
} from "./vocabulary-planning.ts";
export function checkOutline(course: Outline, sources: Source[], plans: Plan[]) {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const add = (k: string) => {
    if (seen.has(k)) issues.push(issue("REF-01", k, "id", "重複"));
    seen.add(k);
  };
  course.levels.forEach((level, i) => {
    const { id, objectives, milestones, assessmentId } = level;
    [id, assessmentId, ...objectives.map((o) => o.id), ...milestones.map((m) => m.id)].forEach(add);
    const fail = (field: string) =>
      issues.push(issue("MS-01", id, field, "目標・出典・判定条件・区分を確認"));
    if (
      id !== "L0" + i ||
      assessmentId !== "final-" + id ||
      new Set(objectives.map((o) => o.domain)).size !== 5
    )
      fail("objectives");
    const types = [
      "cefr_target",
      "school_ability_hint",
      "eiken_readiness_hint",
      ...(i === 4 ? ["school_content"] : []),
    ];
    if (
      milestones.length !== types.length ||
      types.some((t) => !milestones.some((m) => m.type === t))
    )
      fail("milestones");
    for (const m of milestones) {
      const policy = m.type === "school_ability_hint" && (i === 2 || i === 4);
      const required =
        m.type === "school_content"
          ? ["primary", "junior", "primaryGuide", "juniorGuide"]
          : m.type === "cefr_target"
            ? ["cefr"]
            : m.type === "eiken_readiness_hint"
              ? ["eiken", "grades", "criteria"]
              : policy
                ? ["policy"]
                : ["primary", "junior"];
      if (
        m.levelRef !== id ||
        m.assessmentRef !== assessmentId ||
        m.objectiveRefs.length !== 5 ||
        objectives.some((o) => !m.objectiveRefs.includes(o.id)) ||
        m.sourceRefs.some((s) => !sources.some((r) => r.id === s)) ||
        required.some((s) => !m.sourceRefs.includes(s)) ||
        m.interpretation !==
          (m.type === "school_content" ? "coverage" : policy ? "policy" : "internal")
      )
        fail(m.id);
      if (
        m.type === "eiken_readiness_hint" &&
        (!/^[1-5準級プラス備〜]+$/.test(m.label) || !m.label.includes("級"))
      )
        fail(m.id);
      if (
        m.type === "cefr_target" &&
        !m.label.startsWith(["Pre-A1", "A1", "A1", "A2", "A2", "B1", "B1", "B2", "B2", "C1"][i])
      )
        fail(m.id);
    }
    level.units.forEach((u, j) => {
      const k = i * 12 + j;
      const p = plans.find((row) => row.id === u.id);
      if (
        u.id !== expectedUnits[k] ||
        u.prerequisites.join() !== (expectedUnits[k - 1] ?? "") ||
        (p && (p.title !== u.title || p.prerequisites.join() !== u.prerequisites.join()))
      )
        issues.push(issue("CUR-01", u.id, "outline", "順序・題名・前提を確認"));
    });
  });
  return issues;
}
export function vocabulary(csv: Buffer, baseline: Lexicon, lessons: Lesson[]) {
  if (sha(csv) !== baseline.sha256) throw Error("NGSL checksum");
  const limits = baseline.cumulativeRanks;
  if (
    limits.length !== 9 ||
    limits[8] !== baseline.count ||
    limits.some((v, i) => i > 0 && v <= limits[i - 1])
  )
    throw Error("累積順位");
  const rows = csv.toString("utf8").trimEnd().split(/\r?\n/).slice(1);
  const priority = new Map(
    baseline.priority.flatMap((p) => p.lemmas.map((l) => [l, p.unitRef] as const)),
  );
  const assignments = rows.map((row, index) => {
    const [lemma, sfi] = row.split(",");
    const rank = index + 1;
    if (rank !== Number(sfi) || !/^[A-Za-z]+$/.test(lemma)) throw Error("NGSL lemma / rank");
    const level = limits.findIndex((n) => rank <= n);
    const start = limits[level - 1] ?? 0,
      offset = level === 0 ? 1 : 0;
    const chapter =
      offset + Math.floor(((index - start) * (12 - offset)) / (limits[level] - start));
    return { lemma, rank, unitRef: priority.get(lemma) ?? expectedUnits[level * 12 + chapter] };
  });
  const lemmas = new Set(assignments.map((a) => a.lemma));
  if (
    rows.length !== baseline.count ||
    lemmas.size !== rows.length ||
    Array.from(priority.keys()).some((k) => !lemmas.has(k))
  )
    throw Error("NGSL 分母・重複・前倒し");
  const words = lessons.flatMap((l) => l.words.map((w) => ({ lemma: w.lemma, unitRef: l.id })));
  const introduced = new Set(words.map((w) => w.lemma));
  const first = new Map<string, string>();
  for (const w of words)
    if (!first.has(w.lemma) || w.unitRef < first.get(w.lemma)!) first.set(w.lemma, w.unitRef);
  // Include priority moves such as greetings in each deadline, not merely a rank cutoff.
  const byLevel = limits.map((_, i) => {
    const level = "L0" + i;
    const end = level + "-U12";
    const due = assignments.filter((row) => row.unitRef <= end);
    const onTime = due.filter(
      (row) => first.has(row.lemma) && first.get(row.lemma)! <= row.unitRef,
    );
    const delayed = due.filter(
      (row) =>
        first.has(row.lemma) && first.get(row.lemma)! > row.unitRef && first.get(row.lemma)! <= end,
    );
    const absent = due.filter((row) => !first.has(row.lemma) || first.get(row.lemma)! > end);
    return {
      level,
      due: due.length,
      onTime: onTime.length,
      delayed: delayed.length,
      notIntroduced: absent.length,
    };
  });
  const byUnit = expectedUnits.slice(0, limits.length * 12).map((unitRef) => {
    const due = assignments.filter((row) => row.unitRef === unitRef);
    return {
      unitRef,
      due: due.length,
      missing: due.filter((row) => !first.has(row.lemma)).map((row) => row.lemma),
      late: due
        .filter((row) => first.has(row.lemma) && first.get(row.lemma)! > unitRef)
        .map((row) => ({ lemma: row.lemma, first: first.get(row.lemma) })),
    };
  });
  return {
    attribution:
      "NGSL 1.2, Browne, Culligan & Phillips (2023), https://www.newgeneralservicelist.com/new-general-service-list / 章割当を追加 / https://creativecommons.org/licenses/by-sa/4.0/",
    assignments,
    schoolPlanning: schoolPlanning(lessons, assignments),
    byLevel,
    byUnit,
    missing: assignments.filter((a) => !introduced.has(a.lemma)).map((a) => a.lemma),
    extra: [...introduced].filter((l) => !lemmas.has(l)),
    duplicates: [],
    excluded: [],
    late: assignments.filter(
      (a) =>
        introduced.has(a.lemma) &&
        !words.some((w) => w.lemma === a.lemma && w.unitRef <= a.unitRef),
    ),
  };
}
export function checkSequence(
  sequence: Sequence,
  plans: Plan[],
  lessons: Lesson[],
  sources: Source[],
) {
  const issues: Issue[] = [];
  for (const ref of sequence.sourceRefs)
    if (!sources.some((s) => s.id === ref))
      issues.push(issue("REF-01", ref, "sequence", "根拠が未定義"));
  const ids = new Set<string>();
  sequence.units.forEach((row, i) => {
    const p = plans.find((p) => p.id === row.id);
    const l = lessons.find((l) => l.id === row.id);
    if (row.id !== expectedUnits[i])
      issues.push(issue("CUR-01", row.id, "sequence", "章の順序または重複"));
    for (const ref of [row.constructionRef, row.phonologyRef]) {
      if (ids.has(ref)) issues.push(issue("CUR-02", row.id, ref, "重点IDの重複"));
      ids.add(ref);
    }
    if (
      p &&
      (!p.constructionRefs.includes(row.constructionRef) ||
        !p.phonologyRefs.includes(row.phonologyRef))
    )
      issues.push(issue("CUR-02", row.id, "sequence", "章の重点構文・音声が未割当"));
    for (const lemma of row.lemmas)
      if (l && !l.words.some((w) => w.lemma.toLowerCase() === lemma))
        issues.push(issue("VOC-01", row.id, lemma, "章の重点語が未導入"));
  });
  return issues;
}
export function schoolWords(lessons: Pick<Lesson, "id" | "words">[]) {
  const through = (unit: string) =>
    new Set(
      lessons.filter((l) => l.id <= unit).flatMap((l) => l.words.map((w) => w.lemma.toLowerCase())),
    );
  const primary = through(primaryEnd),
    all = through(juniorEnd);
  return {
    unit: "本教材の重複しない見出し語。学校の公的な語彙一覧ではない",
    primary: primary.size,
    juniorNew: all.size - primary.size,
    total: all.size,
  };
}
export function coverage(
  plans: Plan[],
  lessons: Lesson[],
  baseline: School,
  validatedFinals: string[] = [],
  scope: Scope = "course",
) {
  function summarize(kind: "senseRefs" | "constructionRefs" | "phonologyRefs" | "skills") {
    const listed = plans.flatMap((p) =>
      kind === "skills" ? p.objectives.map((o) => o.id) : p[kind],
    );
    const introduced = lessons.flatMap((l) =>
      kind === "skills"
        ? (plans.find((p) => p.id === l.id)?.objectives.map((o) => o.id) ?? [])
        : (kind === "senseRefs"
            ? l.words
            : kind === "constructionRefs"
              ? l.constructions
              : l.phonology
          ).map((a) => a.id),
    );
    const hearing = new Set(
      plans.flatMap((p) => p.objectives.filter((o) => o.skill === "listening").map((o) => o.id)),
    );
    const addressed = new Map<string, Set<string>>();
    for (const l of lessons) {
      const recordings = new Set(l.sentences.map((s) => s.id));
      for (const a of l.activities) {
        const ids = addressed.get(a.stage) ?? new Set<string>();
        for (const id of kind === "skills" ? a.objectiveRefs : a.targets)
          if (
            a.stage === "explanation" ||
            !hearing.has(id) ||
            (a.sentenceRef && recordings.has(a.sentenceRef))
          )
            ids.add(id);
        addressed.set(a.stage, ids);
      }
    }
    const stage = (name: string) => listed.filter((id) => addressed.get(name)?.has(id));
    return {
      listed,
      introduced,
      explained: stage("explanation"),
      practiced: stage("retrieval"),
      revisited: stage("revisit"),
      transferred: stage("transfer"),
      assessed: listed,
    };
  }
  const wordCounts = schoolWords(lessons);
  const schools = (primary: boolean) =>
    baseline.items
      .filter((r) => (r.section !== "junior") === primary)
      .map((r) => {
        const p = plans.find((plan) => plan.id === r.unitRef);
        const m = p?.schoolMappings.find((row) => row.itemRef === r.id);
        const activities = lessons.find((l) => l.id === r.unitRef)?.activities ?? [];
        const enoughWords =
          (r.id !== "primary-022" || wordCounts.primary >= primaryMinimum) &&
          (r.id !== "junior-023" || wordCounts.juniorNew >= juniorMinimum);
        const taught =
          !!m &&
          enoughWords &&
          activities.some(
            (a) =>
              a.stage === "explanation" &&
              a.id === m.teachingRef &&
              a.objectiveRefs.includes(m.objectiveRef),
          );
        const practiced =
          !!m &&
          activities.some(
            (a) =>
              ["retrieval", "processing", "writing", "listening", "speaking", "transfer"].includes(
                a.stage,
              ) &&
              a.id === m.practiceRef &&
              a.objectiveRefs.includes(m.objectiveRef),
          );
        const assessed = !!m && !!p?.exam.sections.some((s) => s.objectiveRef === m.objectiveRef);
        return {
          ...r,
          taught,
          practiced,
          assessed,
          mapping: m,
          status: taught && practiced && assessed ? "意味レビュー待ち" : "対応根拠未確定",
        };
      });
  return {
    scope: "章別仕様確定分のみ。assessed は試験仕様の範囲",
    senses: summarize("senseRefs"),
    constructions: summarize("constructionRefs"),
    phonology: summarize("phonologyRefs"),
    skills: summarize("skills"),
    // Separate objective references from a recorded task a learner can actually hear.
    listening: lessons.map((l) => ({
      unitRef: l.id,
      tasks: l.activities
        .filter(
          (a) =>
            a.sentenceRef &&
            l.sentences.some((s) => s.id === a.sentenceRef) &&
            plans
              .find((p) => p.id === l.id)
              ?.objectives.some((o) => o.skill === "listening" && a.objectiveRefs.includes(o.id)),
        )
        .map((a) => ({ id: a.id, stage: a.stage, sentenceRef: a.sentenceRef })),
    })),
    wordCounts,
    school: { primary: schools(true), junior: schools(false) },
    missingPlans: requiredUnits(scope).filter((id) => !plans.some((p) => p.id === id)),
    missingFinals: requiredUnits(scope)
      .filter((id) => id.endsWith("U12"))
      .map((id) => "final-" + id.slice(0, 3))
      .filter((id) => !validatedFinals.includes(id)),
  };
}
