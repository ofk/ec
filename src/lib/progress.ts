import { availableGroups } from "./groups.ts";
import { type ExamKey, type Sitting, validSheet, grade } from "./level-score.ts";
import type { Plan } from "../../schemas/model.ts";
import { readJson } from "../../tools/json.ts";
export const key = "english-curriculum:state:v1";
export const modes = ["qualification", "written", "practice", "retention"] as const;
type Mode = (typeof modes)[number];
export const domains = ["reading", "listening", "writing", "speaking"] as const;
export type Rule = {
  unit: string;
  title?: string;
  exam: string;
  objectives: string[];
  blocks: string[];
  cards: string[];
};
export type Catalog = {
  version: string;
  rules: Rule[];
  finals?: ExamKey[];
  readingLengths?: Record<string, number>;
  levels?: { id: string; exam: string; cefr: string; hints: string; goal: string }[];
  mapped?: { id: string; unit: string; objective: string }[];
};
export function ruleOf(p: Plan, blocks: string[]): Rule {
  return {
    unit: p.id,
    title: p.title,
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
export const familiarity = ["初めて学ぶ", "見覚えがある", "自力で使える"] as const;
export type Study = { unit: string; day: string; minutes: number; prior: string | null };
export type Progress = {
  schemaVersion: 1;
  curriculumVersion: string;
  scheduler: 1;
  attempts: Attempt[];
  finals: Sitting[];
  study: Study[];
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
    finals: [],
    study: [],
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
  if (obj && typeof obj === "object" && !Array.isArray(obj) && !Object.hasOwn(obj, "finals"))
    Object.assign(obj, { finals: [] });
  if (obj && typeof obj === "object" && !Array.isArray(obj) && !Object.hasOwn(obj, "study"))
    Object.assign(obj, { study: [] });
  shape(
    obj,
    "schemaVersion curriculumVersion scheduler attempts visits cards external skips finals study",
  );
  const { attempts, visits, cards, external, skips, finals, study, ...header } = obj;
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
  check(Array.isArray(study));
  checkStudy(study, catalog);
  check(Array.isArray(finals));
  for (const record of finals) {
    const validated = checkSitting(record, catalog);
    unique(sittingId(validated));
  }
  checkFirstReading(finals);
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
  const allowedCards = new Set<unknown>(cards.length ? catalog.rules.flatMap((r) => r.cards) : []);
  for (const c of cards) {
    shape(c, "id day due step");
    unique(c.id);
    check(
      allowedCards.has(c.id) &&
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
export function checkSitting(value: unknown, catalog: Catalog): Sitting {
  const timed =
    value !== null && typeof value === "object" && Object.hasOwn(value, "readingSeconds");
  shape(value, timed ? "day minutes sheet readingSeconds" : "day minutes sheet");
  const { day, minutes, sheet } = value;
  check(typeof day === "string" && isDay(day));
  check(
    minutes === null ||
      (typeof minutes === "number" && Number.isInteger(minutes) && minutes > 0 && minutes <= 1440),
  );
  const result: Sitting = { day, minutes, sheet: validSheet(sheet, catalog.finals ?? []) };
  if (timed) {
    const seconds = value.readingSeconds;
    check(
      typeof seconds === "number" &&
        Number.isInteger(seconds) &&
        seconds > 0 &&
        seconds <= 60 * (minutes ?? 1440),
    );
    result.readingSeconds = seconds;
  }
  return result;
}
export function parseSitting(
  input: string,
  day: string,
  minutes: string,
  catalog: Catalog,
  seconds = "",
) {
  if (day > localDay(new Date())) throw Error("受験日が未来です。");
  return checkSitting(
    {
      day,
      minutes: minutes === "" ? null : Number(minutes),
      sheet: readJson(input, 4096),
      ...(seconds ? { readingSeconds: Number(seconds) } : {}),
    },
    catalog,
  );
}
export function sittingId(s: Sitting) {
  return "final:" + s.day + ":" + s.sheet.id + ":" + domains.flatMap((k) => s.sheet[k]).join(",");
}
export function addSitting(state: Progress, s: Sitting) {
  if (state.finals.some((other) => sittingId(other) === sittingId(s))) return false;
  checkFirstReading([...state.finals, s]);
  state.finals.push(s);
  return true;
}
export function attainment(state: Progress, catalog: Catalog, day = localDay(new Date())) {
  const levels = (catalog.levels ?? []).map((l) => {
    const units = catalog.rules.filter((r) => r.unit.startsWith(l.id + "-"));
    const passed = units.filter((r) => mastered(state, r)).length;
    const attempts = state.finals
      .filter((s) => s.day <= day && s.sheet.id === l.exam)
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((s, i) => {
        const length = catalog.readingLengths?.[s.sheet.id];
        return {
          ...s,
          ...grade(s.sheet, catalog.finals ?? []),
          wordsPerMinute:
            i === 0 && length && s.readingSeconds
              ? Math.round((length * 60) / s.readingSeconds)
              : null,
        };
      });
    const examPass = attempts.some((s) => s.pass);
    return { ...l, passed, attempts, examPass, complete: passed === 12 && examPass };
  });
  const map = catalog.mapped ?? [];
  const incomplete = map.filter((m) => {
    const r = catalog.rules.find((rule) => rule.unit === m.unit);
    if (!r) return true;
    const skill = r.objectives.indexOf(m.objective);
    return (
      skill < 0 ||
      !state.attempts.some((a) => {
        if (a.assessmentId !== r.exam || !(a.mode === "written" || a.mode === "qualification"))
          return false;
        const s = summarize(a, r);
        return s.passed && (s.totals[skill] ?? 0) >= 15;
      })
    );
  });
  const baseline = map.length === 142 && new Set(map.map((m) => m.id)).size === 142;
  const done =
    baseline &&
    !incomplete.length &&
    ["L00", "L01", "L02", "L03", "L04"].every((id) =>
      levels.some((l) => l.id === id && l.complete),
    );
  const groups = availableGroups(catalog).map((group) => {
    const stages = group.levels.map((id) => levels.find((l) => l.id === id)!);
    const rules = catalog.rules.filter((r) => group.levels.includes(r.unit.slice(0, 3)));
    const passes = rules.map((r) => chapterPass(state, r));
    const missing = rules.filter((_, i) => !passes[i]);
    const exams = stages.filter((l) => !l.examPass);
    const complete = group.key === "school" ? done : stages.every((l) => l.complete);
    return {
      ...group,
      complete,
      missing,
      exams,
      chapters: rules.length,
      skipped: passes.filter((p) => p === "skip").length,
      written: passes.filter((p) => p === "written").length,
    };
  });
  return { levels, groups, incomplete, baseline, done, covered: map.length - incomplete.length };
}
function checkFirstReading(sittings: Sitting[]) {
  const seen = new Set<string>();
  for (const s of sittings.toSorted((a, b) => a.day.localeCompare(b.day))) {
    if (seen.has(s.sheet.id) && s.readingSeconds !== undefined)
      throw Error("初見読解の秒数を記入できるのは初回の受験だけです。");
    seen.add(s.sheet.id);
  }
}
export function checkStudy(rows: Study[], catalog: Catalog) {
  const seen = new Set<string>(),
    days = new Map<string, number>(),
    first = new Map<string, string>();
  for (const row of rows) {
    shape(row, "unit day minutes prior");
    const { unit, day, minutes, prior } = row;
    check(
      catalog.rules.some((r) => r.unit === unit) &&
        isDay(day) &&
        Number.isInteger(minutes) &&
        minutes > 0 &&
        (prior === null || familiarity.some((v) => v === prior)),
    );
    const id = unit + "/" + day;
    if (seen.has(id))
      throw Error("同じ日・章は1件です。変更時は元の記録を取り消し、合計を記入してください。");
    seen.add(id);
    const total = (days.get(day) ?? 0) + minutes;
    if (total > 1440) throw Error("1日の合計分数を確認してください。");
    days.set(day, total);
    if (!first.has(unit) || day < first.get(unit)!) first.set(unit, day);
  }
  if (rows.some((r) => r.prior !== null && first.get(r.unit) !== r.day))
    throw Error("学習前の状態は各章の一番早い日だけに記入してください。");
}
