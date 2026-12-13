import { z } from "zod";
import { target } from "../schemas/model.ts";

const editionName = z.enum(["course", "school", "b1", "b2", "preview"]);
export function buildSettings(profileName = "personal", requestedEdition = "course") {
  const profile = target.parse(profileName);
  const edition = editionName.parse(requestedEdition);
  const preview = edition === "preview";
  if (preview && profile !== "personal") throw Error("制作中のプレビューは本人利用のみ");
  const scope = edition === "preview" ? "course" : edition;
  const outputKey =
    edition === "course" ? profile : profile === "personal" ? edition : profile + "-" + edition;
  return { profile, edition, scope, preview, outputKey } as const;
}
export type BuildSettings = ReturnType<typeof buildSettings>;
export function settingsFromEnv() {
  return buildSettings(process.env.COURSE_PROFILE, process.env.COURSE_EDITION);
}
