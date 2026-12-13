import { z } from "zod";
import { id, text, unitId, levelId, digest, distinct, url } from "./model.ts";
const base = { id, schemaVersion: z.literal(1), rightsRef: id };
const milestone = z.strictObject({
  id,
  type: z.enum(["cefr_target", "school_ability_hint", "school_content", "eiken_readiness_hint"]),
  label: text.refine((v) => !/(認定|換算|合格|取得|達成済|修了済)/.test(v)),
  levelRef: levelId,
  sourceRefs: distinct(id),
  objectiveRefs: distinct(id),
  assessmentRef: id,
  interpretation: z.enum(["internal", "coverage", "policy"]),
});
export const outline = z.strictObject({
  ...base,
  version: z.literal("0.1.0"),
  levels: z
    .array(
      z.strictObject({
        id: levelId,
        assessmentId: id,
        objectives: z
          .array(
            z.strictObject({
              id,
              domain: z.enum(["reading", "listening", "writing", "speaking", "pragmatics"]),
              canDo: text,
            }),
          )
          .length(5),
        units: z
          .array(z.strictObject({ id: unitId, title: text, prerequisites: distinct(unitId, 0) }))
          .length(12),
        milestones: z.array(milestone).min(3),
      }),
    )
    .length(10),
});
export type Outline = z.infer<typeof outline>;
export const school = z.strictObject({
  ...base,
  version: z.literal("2017"),
  sourceRefs: distinct(id),
  items: z
    .array(
      z.strictObject({
        id,
        section: z.enum(["activity", "primary", "junior"]),
        label: text,
        unitRef: unitId,
      }),
    )
    .length(142),
});
export const lexicon = z.strictObject({
  ...base,
  sourceRef: id,
  retrievedFrom: url,
  unit: z.literal("lemma"),
  count: z.literal(2809),
  sha256: digest,
  cumulativeRanks: distinct(z.number().int().positive()),
  priority: z
    .array(z.strictObject({ unitRef: unitId, lemmas: distinct(text), reason: text }))
    .min(1),
});
export const sequence = z.strictObject({
  ...base,
  sourceRefs: distinct(id),
  units: z
    .array(
      z.strictObject({
        id: unitId,
        lemmas: distinct(z.string().regex(/^[a-z]+$/)),
        constructionRef: id,
        construction: text,
        phonologyRef: id,
        phonology: text,
        task: text,
      }),
    )
    .length(120),
});
export type Sequence = z.infer<typeof sequence>;
export type School = z.infer<typeof school>;
export type Lexicon = z.infer<typeof lexicon>;
export const schoolVocabulary = z.strictObject({
  ...base,
  sourceRef: id,
  attribution: text,
  units: z
    .array(z.strictObject({ unitRef: unitId, lemmas: distinct(z.string().regex(/^[A-Za-z]+$/)) }))
    .length(48),
});
export type SchoolVocabulary = z.infer<typeof schoolVocabulary>;
export const upperVocabulary = z.strictObject({
  ...base,
  sourceRef: id,
  attribution: text,
  units: z
    .array(
      z.strictObject({
        unitRef: unitId,
        frames: z.array(distinct(z.string().regex(/^[a-z]+$/)).max(4)).min(1),
        listeningSample: text,
      }),
    )
    .length(60),
});
export type UpperVocabulary = z.infer<typeof upperVocabulary>;
export const essentialVocabulary = z.strictObject({
  ...base,
  units: z.tuple([
    z.strictObject({ unitRef: z.literal("L00-U07"), lemmas: distinct(text).length(7) }),
    z.strictObject({ unitRef: z.literal("L00-U08"), lemmas: distinct(text).length(10) }),
  ]),
});
