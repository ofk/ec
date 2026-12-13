import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { sha } from "./validate.ts";
import { readJson } from "./json.ts";
import { lesson } from "../schemas/model.ts";
import { spiral } from "../schemas/spiral.ts";
const require = createRequire(import.meta.url);
const synth = require("mespeak");
synth.loadConfig(require("mespeak/src/mespeak_config.json"));
synth.loadVoice(require("mespeak/voices/en/en-us.json"));
const input = readJson(readFileSync(process.argv[2], "utf8"));
const recap = spiral.safeParse(input);
function original() {
  const unit = lesson.parse(input);
  return [...unit.words, ...unit.sentences];
}
const rows = recap.success ? recap.data.entries : original();
mkdirSync("generated/audio", { recursive: true });
for (const row of rows) {
  if (
    row.audio.method !== "TTS" ||
    row.audio.voice !== "meSpeak 2.0.2 en-us" ||
    row.audio.rightsRef !== "formant"
  )
    throw Error("unsupported voice");
  const bytes = Buffer.from(
    synth.speak("en" in row ? row.en : row.lemma, { rawdata: "buffer", speed: 140 }),
  );
  if (recap.success && sha(bytes) !== row.audio.sha256)
    throw Error("recap audio does not match " + row.audio.id);
  console.log(row.audio.id, sha(bytes));
  writeFileSync("generated/audio/" + row.audio.id + ".wav", bytes);
}
