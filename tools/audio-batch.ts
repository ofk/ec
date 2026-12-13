import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Lesson } from "../schemas/model.ts";

export type Recording = {
  level: string;
  exam: boolean;
  text: string;
  audio: Lesson["sentences"][number]["audio"];
};

// A long-lived meSpeak instance can corrupt its dictionary. Never split one dialogue.
export function renderBatch(rows: Recording[], audit: boolean) {
  let batch: Recording[] = [],
    turns = 0;
  function flush() {
    if (!batch.length) return;
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./render-audio.mjs", import.meta.url))],
      {
        input: JSON.stringify({ audit, batch }),
        stdio: ["pipe", audit ? "pipe" : "inherit", "pipe"],
      },
    );
    batch = [];
    turns = 0;
  }
  for (const row of rows) {
    const n = row.text.split(" // ").length;
    if (turns + n > 24) flush();
    batch.push(row);
    turns += n;
  }
  flush();
}
