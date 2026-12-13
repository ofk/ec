import { execFileSync } from "node:child_process";
import { test, expect } from "vitest";
test("教材の符号・空白・引用を保持する", () => {
  const original = { ipa: "/ɪz/ /ə/ e\u0301", history: "bōc → bēc", quote: '‘hi’\n  "hello"' };
  const formatted = execFileSync("dprint", ["fmt", "--stdin", "lesson.json"], {
    input: JSON.stringify(original),
    encoding: "utf8",
  });
  expect(JSON.parse(formatted)).toEqual(original);
});
