// Keep the legacy engine's heap local to one bounded group of turns.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { renderRecording } from "./dialogue.ts";
const { audit, batch } = JSON.parse(readFileSync(0, "utf8"));
for (const { audio, text, level, exam } of batch) {
  if (!/^[A-Za-z0-9._-]+$/.test(audio.id)) throw Error("音声IDを確認");
  const bytes = renderRecording(text, audio, level, exam);
  if (createHash("sha256").update(bytes).digest("hex") !== audio.sha256)
    throw Error("合成結果と記録が不一致 " + audio.id);
  if (audit) {
    if (!bytes.equals(readFileSync("assets/" + audio.id + ".wav")))
      throw Error("保存音声の不一致 " + audio.id);
  } else {
    console.log(audio.id, audio.sha256);
    writeFileSync("generated/audio/" + audio.id + ".wav", bytes);
  }
}
