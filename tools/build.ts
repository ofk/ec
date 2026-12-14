import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync, readFileSync, mkdirSync, readdirSync } from "node:fs";
import { progressCatalog, readCourse, routes } from "./site.ts";
import { sha } from "./validate.ts";
import { checkLinks } from "./links.ts";
import { buildSettings } from "./build-settings.ts";
const { profile, edition, outputKey } = buildSettings(process.argv[2], process.argv[3]);
process.env.COURSE_EDITION = edition;
process.env.COURSE_PROFILE = profile;
execFileSync(process.execPath, ["tools/cli.ts", "compile", profile, edition], { stdio: "inherit" });
const course = readCourse();
const out = "dist/" + outputKey;
if (existsSync("generated/empty-public")) throw Error("自動コピー対象のディレクトリは使用禁止");
writeFileSync("generated/progress-catalog.json", JSON.stringify(progressCatalog(course)));
execFileSync("pnpm", ["exec", "astro", "build"], { stdio: "inherit" });
const files: Record<string, string> = {};
mkdirSync(out + "/audio", { recursive: true });
const recordings = [
  ...course.lessons.flatMap((l) => [...l.words, ...l.sentences]),
  ...course.workshops.flatMap((w) => w.cases),
  ...course.recaps.flatMap((b) => b.entries),
];
for (const { audio } of recordings) {
  const bytes = readFileSync("assets/" + audio.id + ".wav");
  if (sha(bytes) !== audio.sha256) throw Error("audio changed");
  writeFileSync(out + "/audio/" + audio.id + ".wav", bytes);
}
const paths = new Set(
  routes(course).map((r) => (r.params.path ? r.params.path + "/" : "") + "index.html"),
);
const recordingsByPath = new Set(recordings.map((r) => "audio/" + r.audio.id + ".wav"));
const wav = new Set(recordingsByPath);
const html = new Map<string, string>();
for (const name of readdirSync(out, { recursive: true, encoding: "utf8", withFileTypes: true })) {
  if (name.isDirectory()) continue;
  const relative = name.parentPath.slice(out.length + 1);
  const path = (relative ? relative + "/" : "") + name.name;
  if (
    !name.isFile() ||
    (!paths.delete(path) && !wav.delete(path) && !/^_astro\/[\w.-]+\.(js|css)$/.test(path))
  )
    throw Error("unexpected file " + path);
  const bytes = readFileSync(out + "/" + path);
  if (
    !path.endsWith(".wav") &&
    /local-only\/|<script[^>]+src=["']https?:|<audio[^>]+src=["']https?:/.test(bytes.toString())
  )
    throw Error("unapproved dependency");
  if (path.endsWith(".html")) html.set(path, bytes.toString("utf8"));
  files[path] = sha(bytes);
}
if (paths.size || wav.size) throw Error("missing routes or audio");
const navigation = checkLinks(html, recordingsByPath, process.env.COURSE_BASE);
console.log("Navigation", navigation);
writeFileSync(
  "generated/output-" + outputKey + ".json",
  JSON.stringify({ profile, edition, files, navigation }, null, 2) + "\n",
);
