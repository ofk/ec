import { createRequire } from "node:module";
import type { Lesson } from "../schemas/model.ts";
const require = createRequire(import.meta.url);
type Engine = {
  loadVoice: (v: unknown) => void;
  loadConfig: (v: unknown) => void;
  speak: (s: string, o: { rawdata: "buffer"; speed: number; voice: string }) => Uint8Array;
};
let engine: Engine | undefined;
const profiles = ["en-us", "en", "en-sc"] as const;
export function spokenTurn(text: string, profile: string, speed: number) {
  if (!profiles.some((p) => p === profile) || !text.trim()) throw Error("話者設定・発話を確認");
  if (!engine) {
    const synth: Engine = require("mespeak");
    synth.loadConfig(require("mespeak/src/mespeak_config.json"));
    for (const v of profiles) synth.loadVoice(require("mespeak/voices/en/" + v + ".json"));
    engine = synth;
  }
  const wave = Buffer.from(
    engine.speak(text.trim(), { rawdata: "buffer", speed, voice: "en/" + profile }),
  );
  if (
    wave.length < 2048 ||
    wave.readUInt32LE(24) !== 22050 ||
    wave.readUInt16LE(34) !== 16 ||
    wave.readUInt16LE(22) !== 1 ||
    wave.toString("ascii", 36, 40) !== "data"
  )
    throw Error("合成音声は22.05kHz、16bit、モノラルのPCMが必要");
  return wave;
}
export function dialogue(text: string, voices: string[], speed: number) {
  const turns = text.split(/\s+\/\/\s+/);
  if (new Set(voices).size !== voices.length || voices.length < 2 || turns.length < voices.length)
    throw Error("複数話者の分担を確認");
  const waves = turns.map((turn, i) => spokenTurn(turn, voices[i % voices.length], speed));
  // A 200 ms pause separates turns. Only the first WAVE header survives.
  const bytes = Buffer.concat([
    waves[0],
    ...waves.slice(1).flatMap((b) => [Buffer.alloc(8820), b.subarray(44)]),
  ]);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}
export function speakers(audio: Lesson["sentences"][number]["audio"]) {
  if (
    audio.method !== "TTS" ||
    audio.rightsRef !== "formant" ||
    !audio.voice.startsWith("meSpeak 2.0.2 ")
  )
    throw Error("話者の出典を確認");
  return audio.voice.slice("meSpeak 2.0.2 ".length).split(" / ");
}
/** Use the same speaking rate for every turn of one recording. */
export function renderRecording(
  text: string,
  audio: Lesson["sentences"][number]["audio"],
  level: string,
  exam: boolean,
) {
  if (!/^L0\d$/.test(level)) throw Error("段階を確認");
  const voices = speakers(audio);
  const speed =
    level < "L05" ? 140 : level < "L07" ? (exam ? 150 : 145) : exam && level === "L09" ? 185 : 165;
  return text.includes(" // ") || voices.length > 1
    ? dialogue(text, voices, speed)
    : spokenTurn(text, voices[0], speed);
}
