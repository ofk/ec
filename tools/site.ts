import { settingsFromEnv, type BuildSettings } from "./build-settings.ts";
import { availableGroups, type Group } from "../src/lib/groups.ts";
import { readFileSync } from "node:fs";
import type { Plan, Lesson, Source } from "../schemas/model.ts";
import type { Outline } from "../schemas/catalog.ts";
import type { Workshop } from "../schemas/workshop.ts";
import type { Spiral } from "../schemas/spiral.ts";
import { reviewSets, boundaries, terminalReview } from "./spiral.ts";
import { prompt } from "./prompt.ts";
import { ruleOf, type Catalog } from "../src/lib/progress.ts";
export function citationOf(source: Source) {
  const { id, title, authors, version, locator, retrievedAt } = source;
  // Link learners to the list's overview rather than starting a CSV download.
  const url = id === "ngsl" ? source.licenseEvidenceUrl : source.url;
  return { id, title, authors, version, locator, retrievedAt, url };
}
type Course = Pick<BuildSettings, "profile" | "edition"> & {
  outline: Outline;
  lessons: Lesson[];
  recaps: Spiral[];
  workshops: Workshop[];
  readingLengths: Record<string, number>;
  plans: Plan[];
  finals: NonNullable<Catalog["finals"]>;
  mapped: NonNullable<Catalog["mapped"]>;
  sources: ReturnType<typeof citationOf>[];
  school: { primary: number; junior: number; assessed: number };
};
let buildCourse: Course | undefined;
export function readCourse() {
  const { profile, edition } = settingsFromEnv();
  if (buildCourse?.profile === profile && buildCourse.edition === edition) return buildCourse;
  const course: Course = JSON.parse(readFileSync("generated/course.json", "utf8"));
  if (course.profile !== profile || course.edition !== edition)
    throw Error("compile this profile before rendering");
  // Keep the CSV spelling in the canonical records, identifiers and rank checks.
  for (const l of course.lessons)
    for (const w of l.words)
      if (w.lemma === "TRUE" || w.lemma === "FALSE") w.lemma = w.lemma.toLowerCase();
  buildCourse = course;
  return course;
}
export function progressCatalog({
  lessons,
  plans,
  outline,
  finals,
  mapped,
  readingLengths,
}: Course): Catalog {
  return {
    version: outline.version,
    readingLengths,
    finals,
    mapped,
    levels: outline.levels.map((l) => ({
      id: l.id,
      exam: l.assessmentId,
      cefr: l.milestones.find((m) => m.type === "cefr_target")!.label,
      hints: l.milestones
        .filter((m) => m.type !== "cefr_target")
        .map((m) => (m.type === "eiken_readiness_hint" ? "英検 " + m.label + " 受験目安" : m.label))
        .join(" · "),
      goal: l.objectives[3].canDo,
    })),
    rules: plans.map((p) => {
      const l = lessons.find((row) => row.id === p.id)!;
      const scenes = l.constructions.filter((g) => g.lexicalRefs);
      return ruleOf(
        p,
        [...l.activities, ...scenes].map((a) => a.id),
      );
    }),
  };
}
export function routes(course: Course) {
  const { lessons, plans, outline } = course;
  const catalog = progressCatalog(course);
  const pages: {
    slug: string;
    title: string;
    unit?: string;
    group?: Group;
    practice?: { id: string; index: number };
    recap?: string;
    recapCount?: number;
    lastReview?: { id: string; title: string } | undefined;
    level?: string;
    sense?: string;
    prompt?: { standard: string; written: string };
  }[] = [
    { slug: "", title: "今日の英語" },
    { slug: "course", title: "課程一覧" },
    { slug: "words", title: "語彙索引" },
    { slug: "grammar", title: "構文索引" },
    { slug: "columns", title: "発展コラム" },
    { slug: "cards", title: "単語帳" },
    { slug: "progress", title: "学習記録" },
    { slug: "sources", title: "出典" },
  ];
  for (const group of availableGroups(catalog))
    pages.push({ slug: "groups/" + group.key, title: group.name + "のまとめ", group });
  for (const level of outline.levels)
    pages.push({ slug: "levels/" + level.id, title: level.id + " の目標", level: level.id });
  for (const w of course.workshops)
    for (const [index, c] of w.cases.entries()) {
      pages.push({
        slug: "groups/" + w.id + "/practice-" + (index + 1),
        title: c.title,
        practice: { id: w.id, index },
      });
    }
  const sets = reviewSets(course.recaps);
  for (const [id, entries] of sets) {
    if (course.edition === "preview" || terminalReview(id) || plans.some((p) => p.id === id))
      pages.push({
        slug: "recap/" + id,
        title: terminalReview(id)?.title ?? "前の章の語彙を使う",
        recap: id,
        recapCount: entries.length,
      });
  }
  for (const p of plans) {
    pages.push(
      {
        slug: "units/" + p.id,
        title: p.title,
        unit: p.id,
        recapCount: sets.get(p.id)?.length,
        lastReview: boundaries.find((b) => b.last === p.id && sets.has(b.id)),
      },
      {
        slug: "exam/" + p.id,
        title: "章試験",
        unit: p.id,
        prompt: {
          standard: prompt(p, outline.version),
          written: prompt(p, outline.version, "written"),
        },
      },
    );
  }
  for (const l of lessons)
    for (const w of l.words)
      pages.push({ slug: "words/" + w.id, title: w.lemma, sense: w.id, unit: l.id });
  return pages.map((page) => ({
    params: { path: page.slug || undefined },
    props: { ...page, catalog },
  }));
}
