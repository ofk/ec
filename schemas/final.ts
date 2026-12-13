import { z } from "zod";
import { independentReviewer } from "./review.ts";
import { audio, distinct, id, levelId, text, unitId, digest } from "./model.ts";
const units = distinct(unitId, 2);
const comprehension = {
  units,
  passage: text,
  items: z.array(z.tuple([text, text])).length(5),
};
const production = {
  units,
  task: text,
  model: text,
  checks: distinct(text, 5).refine((rows) => rows.length === 5),
};
export const finalExam = z.strictObject({
  schemaVersion: z.literal(1),
  id,
  levelRef: levelId,
  version: z.number().int().positive(),
  rightsRef: id,
  objectiveRefs: distinct(id, 5).refine((x) => x.length === 5),
  minutes: z.number().int().positive(),
  minimum: z.literal(80),
  skillMinimum: z.literal(60),
  title: text,
  guide: text,
  reading: z.strictObject(comprehension),
  listening: z.strictObject({ ...comprehension, audio }),
  writing: z.strictObject(production),
  speaking: z.strictObject({ ...production, followUp: text }),
});
export type FinalExam = z.infer<typeof finalExam>;
const answers = z.array(z.union([z.literal(0), z.literal(5)])).length(5);
const scores = z.array(z.number().int().min(0).max(5)).length(5);
export const marks = z.strictObject({
  id,
  version: z.number().int().positive(),
  fingerprint: digest,
  reading: answers,
  listening: answers,
  writing: scores,
  speaking: scores,
});

export const finalReview = z
  .strictObject({
    id,
    author: text,
    reviewer: text,
    reviewedAt: z.iso.date(),
    method: z.enum(["independent-ai", "independent-human"]),
    fingerprint: digest,
    status: z.enum(["accepted", "revision"]),
    assessment: text,
    findings: z.array(z.strictObject({ problem: text, resolution: text })),
  })
  .refine(independentReviewer, "試験の著者と審査者を分離");
export type FinalReview = z.infer<typeof finalReview>;
