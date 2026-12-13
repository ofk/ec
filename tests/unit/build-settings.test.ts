import { expect, test } from "vitest";
import { buildSettings } from "../../tools/build-settings.ts";
import { requiredUnits } from "../../tools/validate.ts";

test("既定と明示指定はともに本人利用の完全版", () => {
  expect(buildSettings()).toEqual(buildSettings("personal", "course"));
  expect(buildSettings()).toEqual({
    profile: "personal",
    edition: "course",
    scope: "course",
    preview: false,
    outputKey: "personal",
  });
});

test("利用区分ごとに同じ章を必修とし、異なる区分・課程の成果物を混ぜない", () => {
  const keys = new Set<string>();
  for (const profile of ["personal", "restricted", "public"]) {
    for (const [edition, count] of Object.entries({ course: 120, school: 60, b1: 84, b2: 108 })) {
      const build = buildSettings(profile, edition);
      expect(build).toMatchObject({ profile, edition, preview: false });
      expect(requiredUnits(build.scope)).toHaveLength(count);
      expect(keys.has(build.outputKey)).toBe(false);
      keys.add(build.outputKey);
    }
  }
  expect(buildSettings("restricted").outputKey).toBe("restricted");
  expect(keys.has(buildSettings("personal", "preview").outputKey)).toBe(false);
});

test("旧名称や収録範囲を利用区分にできず、限定利用と公開では完全性を省略できない", () => {
  for (const invalid of [
    "local",
    "all",
    "private",
    "hosted",
    "preview",
    "school",
    "b1",
    "b2",
    "",
  ]) {
    expect(() => buildSettings(invalid)).toThrow();
  }
  expect(() => buildSettings("personal", "restricted")).toThrow();
  for (const profile of ["restricted", "public"]) {
    expect(() => buildSettings(profile, "preview")).toThrow();
  }
});
