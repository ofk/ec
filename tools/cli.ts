import {
  existsSync,
  readFileSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  lstatSync,
} from "node:fs";
import { buildSettings } from "./build-settings.ts";
import { z } from "zod";
import { lesson, plan, rights, source, type Source } from "../schemas/model.ts";
import { readJson } from "./json.ts";
import { expectedUnits, validate, issue, sha, type Issue } from "./validate.ts";
function citationOf(source: Source) {
  const { id, title, authors, version, locator, retrievedAt } = source;
  // Link learners to the list's overview rather than starting a CSV download.
  const url = id === "ngsl" ? source.licenseEvidenceUrl : source.url;
  return { id, title, authors, version, locator, retrievedAt, url };
}
const [action = "validate", requestedProfile, requestedEdition] = process.argv.slice(2);
const build = buildSettings(requestedProfile, requestedEdition);
const { profile, edition, preview, outputKey } = build;
const reportDir = outputKey === "personal" ? "reports/" : "reports/" + outputKey + "/";
const issues: Issue[] = [];
const inputs: Record<string, string> = {};
function load<T extends z.ZodType>(path: string, schema: T): z.output<T>[] {
  try {
    if (!lstatSync(path).isFile()) throw Error("通常ファイルが必要");
    const bytes = readFileSync(path);
    inputs[path] = sha(bytes);
    const parsed = schema.safeParse(
      readJson(new TextDecoder("utf8", { fatal: true }).decode(bytes)),
    );
    if (parsed.success) return [parsed.data];
    for (const i of parsed.error.issues)
      issues.push(issue("SCH-01", path, i.path.join("."), i.message, path));
  } catch (e) {
    issues.push(issue("SCH-01", path, "file", String(e), path));
  }
  return [];
}
function files<T extends z.ZodType>(dir: string, schema: T) {
  if (!existsSync(dir)) return [];
  if (!lstatSync(dir).isDirectory()) throw Error(dir);
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = dir + "/" + name;
      if (!name.endsWith(".json")) {
        issues.push(issue("SCH-01", path, "file", "JSON のみ", path));
        return [];
      }
      const rows = load(path, schema);
      if (rows.some((row) => (row as { id: string }).id + ".json" !== name))
        issues.push(issue("REF-01", path, "id", "ID とファイル名が不一致", path));
      return rows;
    });
}
const plans = files("data/curriculum/units", plan);
const lessons = files("data/lessons", lesson);
const licenses = files("data/rights", rights);
const sources = files("data/sources", source);
const asset = (id: string) => {
  const path = "assets/" + id + ".wav";
  return existsSync(path) && lstatSync(path).isFile() ? readFileSync(path) : undefined;
};
issues.push(...validate(plans, lessons, licenses, sources, profile, !preview, asset));
if (action === "compile" && !lessons.length)
  issues.push(issue("CUR-01", "curriculum", "lesson", "教材なし"));
const counts = {
  plans: plans.length,
  lessons: lessons.length,
  senses: lessons.flatMap((l) => l.words).length,
  constructions: lessons.flatMap((l) => l.constructions).length,
  columns: lessons.flatMap((l) => l.columns).length,
  audio: lessons.flatMap((l) => [...l.words, ...l.sentences]).length,
  exams: plans.length,
};
const missing = expectedUnits.filter((id) => !lessons.some((l) => l.id === id));
issues.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), "en"));
const errors = issues.filter((i) => i.severity === "error");
const manifest = {
  schemaVersion: 1,
  profile,
  edition,
  inputs,
  counts,
  errors: errors.length,
  excluded: [],
  substitutions: [],
};
function output(path: string, value: unknown) {
  mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}
output(reportDir + "validation.json", { ...manifest, issues });
output(reportDir + "coverage.json", { profile, edition, counts, expectedUnits, missing });
console.log(
  profile,
  edition,
  counts,
  "missing units",
  missing.length,
  "errors",
  errors.length,
  "reviews",
  issues.filter((i) => i.severity === "review").length,
);
for (const e of errors.slice(0, 8)) console.error(e.code, e.entityId, e.field, e.message);
if (errors.length) {
  console.error("検証結果", reportDir + "validation.json");
  process.exitCode = 1;
} else if (action === "compile") {
  const used = plans.filter((p) => lessons.some((l) => l.id === p.id));
  output("generated/course.json", {
    plans: used,
    lessons,
    sources: sources
      .filter((s) => lessons.some((l) => l.sourceRefs.includes(s.id)))
      .map(citationOf),
    profile,
    edition,
  });
  output("generated/manifest.json", manifest);
}
