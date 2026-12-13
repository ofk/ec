import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const root = "generated/check-astro";
mkdirSync(root + "/src/pages", { recursive: true });
writeFileSync(
  root + "/tsconfig.json",
  JSON.stringify({ extends: "astro/tsconfigs/strict", include: ["src/**/*"] }),
);
writeFileSync(
  root + "/src/pages/broken.astro",
  "---\nconst n: number = 'bad';\n---\n<p>{n.toUpperCase()}</p>\n",
);
writeFileSync(root + "/src/pages/syntax.astro", "---\nconst value = ;\n---\n<p>{value}</p>");
const result = spawnSync("pnpm", ["exec", "astro", "check", "--root", root], { encoding: "utf8" });
const log = result.stdout + result.stderr;
console.log(log);
assert(result.status === 1 && ["2322", "2339", "1109"].every((code) => log.includes(code)));
