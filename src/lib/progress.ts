import type { Plan } from "../../schemas/model.ts";
import { readJson } from "../../tools/json.ts";
export const key = "english-curriculum:state:v1";
export const modes = ["qualification", "written", "practice", "retention"] as const;
type Mode = (typeof modes)[number];
export const domains = ["reading", "listening", "writing", "speaking"] as const;
export type Rule = {
  unit: string;
  exam: string;
  objectives: string[];
  blocks: string[];
  cards: string[];
};
export type Catalog = { version: string; rules: Rule[] };
export function ruleOf(p: Plan, blocks: string[]): Rule {
  return {
    unit: p.id,
    exam: p.exam.id,
    objectives: domains.map(
      (skill) => p.exam.sections.find((s) => s.skill === skill)!.objectiveRef,
    ),
    blocks,
    cards: p.senseRefs.flatMap((id) => ["meaning", "word", "sound"].map((dir) => id + "." + dir)),
  };
}
type Skill = (typeof domains)[number];
const writtenSkills: readonly Skill[] = ["reading", "writing"];
export function assessedSkills(mode: Mode): readonly Skill[] {
  return mode === "written" ? writtenSkills : domains;
}
export function slots(rule: Rule, mode: Mode = "qualification") {
  return assessedSkills(mode).flatMap((skill) =>
    Array.from({ length: 5 }, (_, j) => ({
      id: skill + "-" + (j + 1),
      skill,
      objectiveRef: rule.objectives[domains.indexOf(skill)],
      possible: 5,
    })),
  );
}
export type Session = { assessmentId: string; attemptId: string; mode: Mode };
export type Attempt = Session & {
  at: string;
  scores: (number | null)[];
  method: "audio-ai" | "text-ai";
};
type Card = { id: string; day: string; due: string; step: number };
export type Progress = {
  schemaVersion: 1;
  curriculumVersion: string;
  scheduler: 1;
  attempts: Attempt[];
  skips: { unit: string; at: string }[];
  cards: Card[];
  visits: { unit: string; first: string; last: string; block: string; read: boolean }[];
  external: { id: string; day: string; name: string; skill: string; score: string }[];
};
export function empty(catalog: Catalog): Progress {
  return {
    schemaVersion: 1,
    curriculumVersion: catalog.version,
    scheduler: 1,
    attempts: [],
    skips: [],
    cards: [],
    visits: [],
    external: [],
  };
}
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("形式・版・受験ID・技能・配点を確認してください。");
}
function shape(v: unknown, keys: string): asserts v is Record<string, unknown> {
  check(
    v !== null &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      Object.keys(v).sort().join(" ") === keys.split(" ").sort().join(" "),
  );
}
function same(v: unknown, expected: Record<string, unknown>) {
  shape(v, Object.keys(expected).join(" "));
  for (const [k, x] of Object.entries(expected)) check(v[k] === x);
}
function validScore(n: unknown) {
  return n === null || (typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 5);
}
export function summarize(a: Attempt, rule: Rule) {
  const skills = assessedSkills(a.mode);
  check(
    a.assessmentId === rule.exam &&
      a.scores.length === skills.length * 5 &&
      a.scores.every(validScore),
  );
  check(a.method === "text-ai" || (a.method === "audio-ai" && a.mode !== "written"));
  const scores = skills.map((skill, i) => {
    const part = a.scores.slice(i * 5, i * 5 + 5);
    if (a.method === "text-ai" && !writtenSkills.includes(skill))
      check(part.every((n) => n === null));
    return part.includes(null) ? null : part.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  });
  const total = scores.includes(null) ? null : scores.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const maximum = skills.length * 25;
  const passed =
    total !== null && total >= maximum * 0.8 && scores.every((n) => n !== null && n >= 15);
  const totals = domains.map((skill) => scores[skills.indexOf(skill)] ?? null);
  const weak = rule.objectives.filter(
    (_, i) => skills.includes(domains[i]) && (totals[i] ?? 0) < 20,
  );
  return { total, maximum, totals, passed, weak };
}
export function chapterPass(state: Progress, rule: Rule) {
  for (const mode of ["qualification", "written"] as const) {
    if (
      state.attempts.some(
        (a) => a.mode === mode && a.assessmentId === rule.exam && summarize(a, rule).passed,
      )
    )
      return mode;
  }
  if (state.skips.some((s) => s.unit === rule.unit)) return "skip";
  return undefined;
}
export function mastered(state: Progress, rule: Rule) {
  return chapterPass(state, rule) !== undefined;
}
export function setSkipped(state: Progress, rule: Rule, skip: boolean) {
  if (!skip) {
    state.skips = state.skips.filter((s) => s.unit !== rule.unit);
    return;
  }
  if (!mastered(state, rule)) state.skips.push({ unit: rule.unit, at: new Date().toISOString() });
}
export function parseResult(input: string, catalog: Catalog, session: Session): Attempt {
  const raw = readJson(input, 32000);
  shape(
    raw,
    "schemaVersion curriculumVersion assessmentVersion assessmentId attemptId mode method items",
  );
  const { items, method, ...header } = raw;
  same(header, {
    schemaVersion: 1,
    curriculumVersion: catalog.version,
    assessmentVersion: 1,
    ...session,
  });
  const rule = catalog.rules.find((r) => r.exam === session.assessmentId);
  check(rule && Array.isArray(items) && (method === "audio-ai" || method === "text-ai"));
  const expected = slots(rule, session.mode);
  check(items.length === expected.length);
  const scores = expected.map((slot, i) => {
    const row: unknown = items[i];
    shape(row, "id skill objectiveRef possible earned");
    const { earned, ...required } = row;
    same(required, slot);
    check(earned === null || typeof earned === "number");
    return earned;
  });
  const attempt: Attempt = { ...session, scores, method, at: new Date().toISOString() };
  summarize(attempt, rule);
  return attempt;
}
const intervals = [1, 3, 7, 14, 30];
export function localDay(now: Date) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function addDays(day: string, days: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + days * 86400000).toISOString().slice(0, 10);
}
function isDay(v: unknown) {
  return typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && addDays(v, 0) === v;
}
function iso(v: unknown) {
  return typeof v === "string" && new Date(v).toISOString() === v;
}
export function review(id: string, old: Card | undefined, success: boolean, day: string): Card {
  if (success && old && old.due > day) return old;
  const step = success ? Math.min((old?.step ?? -1) + 1, 4) : 0;
  return { id, step, day, due: addDays(day, intervals[step]) };
}
function uuid(v: unknown) {
  return (
    typeof v === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v)
  );
}
export function restore(input: string, catalog: Catalog): Progress {
  const obj = readJson(input);
  // Older v1 backups predate chapter skips.
  if (obj && typeof obj === "object" && !Array.isArray(obj) && !Object.hasOwn(obj, "skips"))
    Object.assign(obj, { skips: [] });
  shape(obj, "schemaVersion curriculumVersion scheduler attempts visits cards external skips");
  const { attempts, visits, cards, external, skips, ...header } = obj;
  same(header, { schemaVersion: 1, curriculumVersion: catalog.version, scheduler: 1 });
  check(
    Array.isArray(attempts) &&
      Array.isArray(skips) &&
      Array.isArray(visits) &&
      Array.isArray(cards) &&
      Array.isArray(external),
  );
  const seen = new Set<unknown>();
  function unique(id: unknown) {
    check(!seen.has(id));
    seen.add(id);
  }
  for (const s of skips) {
    shape(s, "unit at");
    check(iso(s.at) && catalog.rules.some((r) => r.unit === s.unit));
    unique("skip:" + s.unit);
  }
  for (const a of attempts) {
    shape(a, "assessmentId attemptId mode method at scores");
    const rule = catalog.rules.find((r) => r.exam === a.assessmentId);
    check(
      rule &&
        uuid(a.attemptId) &&
        iso(a.at) &&
        modes.some((mode) => mode === a.mode) &&
        Array.isArray(a.scores),
    );
    unique(a.attemptId);
    summarize(a as Attempt, rule);
  }
  for (const v of visits) {
    shape(v, "unit first last read block");
    unique(v.unit);
    check(
      catalog.rules.some((r) => r.unit === v.unit && r.blocks.some((b) => b === v.block)) &&
        iso(v.first) &&
        iso(v.last) &&
        typeof v.read === "boolean",
    );
  }
  for (const c of cards) {
    shape(c, "id day due step");
    unique(c.id);
    check(
      catalog.rules.some((r) => r.cards.some((id) => id === c.id)) &&
        typeof c.day === "string" &&
        isDay(c.day) &&
        typeof c.step === "number" &&
        Number.isInteger(c.step) &&
        c.step >= 0 &&
        c.step < intervals.length &&
        c.due === addDays(c.day, intervals[c.step]),
    );
  }
  for (const e of external) {
    shape(e, "id day name skill score");
    unique(e.id);
    check(
      uuid(e.id) &&
        isDay(e.day) &&
        [e.name, e.skill, e.score].every(
          (v) => typeof v === "string" && v.trim().length && v.length <= 60,
        ),
    );
  }
  return obj as Progress;
}
export function addAttempt(state: Progress, attempt: Attempt) {
  const prev = state.attempts.find((a) => a.attemptId === attempt.attemptId);
  if (prev) {
    check(
      prev.assessmentId === attempt.assessmentId &&
        prev.mode === attempt.mode &&
        prev.method === attempt.method &&
        JSON.stringify(prev.scores) === JSON.stringify(attempt.scores),
    );
    return;
  }
  state.attempts.push(attempt);
}

export function retention(state: Progress, rule: Rule, now = Date.now()) {
  const history = state.attempts
    .filter((a) => a.assessmentId === rule.exam)
    .sort((a, b) => a.at.localeCompare(b.at));
  const first = history.find((a) => a.mode === "qualification" && summarize(a, rule).passed);
  if (!first) return [];
  const start = Date.parse(first.at),
    day = 86_400_000;
  return [7, 30].map((days) => {
    const from = start + days * day;
    const until = days === 7 ? start + 30 * day : Infinity;
    const attempt = history.find(
      (a) =>
        a.mode === "retention" &&
        Date.parse(a.at) >= from &&
        Date.parse(a.at) < until &&
        Date.parse(a.at) <= now &&
        summarize(a, rule).total !== null,
    );
    const status = attempt
      ? summarize(attempt, rule).passed
        ? "基準到達"
        : "要再練習"
      : now < from
        ? "予定"
        : now >= until
          ? "未測定"
          : "受験時期";
    return { days, from: new Date(from).toISOString(), status };
  });
}
