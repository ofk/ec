import { test, expect } from "vitest";
import {
  symlinkSync,
  mkdtempSync,
  cpSync,
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
test("隔離テスト用の禁止素材を全成果物から排除し、依存が未許可なら生成前に拒否", () => {
  mkdirSync("generated", { recursive: true });
  const cwd = mkdtempSync(resolve("generated/isolation-"));
  const path = (name: string) => join(cwd, name);
  const marker = "RESTRICTED_TEST_" + crypto.randomUUID();
  const run = (profile = "personal", edition = "preview") =>
    spawnSync(process.execPath, ["tools/build.ts", profile, edition], { cwd, encoding: "utf8" });
  try {
    for (const name of [
      "data",
      "reference-data",
      "assets",
      "tools",
      "schemas",
      "src",
      "astro.config.mjs",
      "tsconfig.json",
      "package.json",
    ])
      cpSync(name, path(name), { recursive: true });
    for (const dir of ["local-only", "public"]) {
      mkdirSync(path(dir));
      for (const ext of ["json", "html", "js", "wav", "txt"])
        writeFileSync(path(dir + "/private." + ext), marker);
    }
    symlinkSync(resolve("node_modules"), path("node_modules"), "dir");
    const result = run();
    expect(result.status, result.stdout + result.stderr).toBe(0);
    for (const dir of ["generated", "dist", "reports"]) {
      for (const file of readdirSync(path(dir), {
        recursive: true,
        withFileTypes: true,
        encoding: "utf8",
      })) {
        if (!file.isFile()) continue;
        const bytes = readFileSync(join(file.parentPath, file.name));
        expect(bytes.includes(marker), file.name).toBe(false);
        expect(file.name).not.toContain("private.");
      }
    }
    const secrets = readdirSync(path("data/curriculum/finals")).flatMap((name) => {
      const exam = JSON.parse(readFileSync(path("data/curriculum/finals/" + name), "utf8"));
      const both = path("generated/finals-preview/" + exam.id);
      expect(readFileSync(both + "/examiner.txt", "utf8")).toContain(exam.listening.passage);
      expect(
        readFileSync(both + "/listen.wav").equals(
          readFileSync(path("assets/" + exam.listening.audio.id + ".wav")),
        ),
      ).toBe(true);
      return [exam.listening.passage, exam.speaking.model, exam.writing.model];
    });
    const site = readFileSync(path("generated/course.json"), "utf8");
    for (const secret of secrets) expect(site).not.toContain(JSON.stringify(secret));
    expect(readdirSync(path("dist/preview/audio")).some((n) => n.startsWith("final-"))).toBe(false);
    const index = path("dist/preview/index.html");
    expect(existsSync(index)).toBe(true);
    const bibliography = readFileSync(path("dist/preview/sources/index.html"), "utf8");
    const { sources } = JSON.parse(site);
    expect(sources.length).toBeGreaterThan(0);
    for (const row of sources) {
      expect(Object.keys(row).sort()).toEqual([
        "authors",
        "id",
        "locator",
        "retrievedAt",
        "title",
        "url",
        "version",
      ]);
      expect(bibliography).toContain('id="' + row.id + '"');
    }
    const ngsl = JSON.parse(readFileSync(path("data/sources/ngsl.json"), "utf8"));
    expect(bibliography).toContain(ngsl.licenseEvidenceUrl);
    expect(bibliography).not.toContain(ngsl.url);
    expect(bibliography).toContain("Browne, C.");
    expect(bibliography).toContain("https://creativecommons.org/licenses/by-sa/4.0/");
    expect(bibliography).toContain("章割当");
    const planPath = path("data/curriculum/units/L00-U02.json");
    const original = readFileSync(planPath, "utf8");
    const edited = JSON.parse(original);
    edited.exam.sections[0].anchor = "変更した問題";
    writeFileSync(planPath, JSON.stringify(edited));
    const changed = run();
    expect(changed.status).toBe(1);
    expect(changed.stderr).toContain("CUR-02");
    writeFileSync(planPath, original);
    const audio = path("data/rights/formant.json");
    const rights = JSON.parse(readFileSync(audio, "utf8"));
    writeFileSync(audio, JSON.stringify({ ...rights, allowedTargets: ["personal"] }));
    const restricted = run("restricted", "school");
    expect(restricted.status).toBe(1);
    expect(restricted.stderr).toContain("段階試験を収録できません（RGT-01");
    expect(restricted.stderr).toContain("reports/restricted-school/validation.json");
    expect(existsSync(path("dist/restricted-school"))).toBe(false);
    expect(existsSync(path("generated/finals-restricted-school"))).toBe(false);
    expect(readFileSync(path("generated/course.json"), "utf8")).toBe(site);
    rights.verification = "pending";
    writeFileSync(audio, JSON.stringify(rights));
    const old = readFileSync(index, "utf8");
    const rejected = run();
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain("RGT-01");
    expect(readFileSync(index, "utf8")).toBe(old);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 30000);
