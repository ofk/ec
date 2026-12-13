import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { sha } from "./validate.ts";
import { readJson } from "./json.ts";
import { lesson } from "../schemas/model.ts";
const require = createRequire(import.meta.url);
const synth = require("mespeak");
synth.loadConfig(require("mespeak/src/mespeak_config.json"));
synth.loadVoice(require("mespeak/voices/en/en-us.json"));
const unit = lesson.parse(readJson(readFileSync(process.argv[2], "utf8")));
mkdirSync("generated/audio", { recursive: true });
for (const row of [...unit.words, ...unit.sentences]) {
  if (
    row.audio.method !== "TTS" ||
    row.audio.voice !== "meSpeak 2.0.2 en-us" ||
    row.audio.rightsRef !== "formant"
  )
    throw Error("unsupported voice");
  const bytes = Buffer.from(
    synth.speak("en" in row ? row.en : row.lemma, { rawdata: "buffer", speed: 140 }),
  );
  console.log(row.audio.id, sha(bytes));
  writeFileSync("generated/audio/" + row.audio.id + ".wav", bytes);
}
