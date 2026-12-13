import { z } from "zod";
import { audio, id, text, skill, unitId } from "./model.ts";
import { spiralReview } from "./spiral.ts";
const group = z.enum(["b1", "b2", "c1"]);
const exercise = z.strictObject({ prompt: text, model: text, reason: text });
const scenario = z.strictObject({
  title: text,
  passage: text,
  transcript: text,
  audio,
  notes: z.array(z.strictObject({ form: text, meaning: text })).min(4),
  reading: exercise,
  listening: exercise,
  writing: exercise,
  speaking: exercise.extend({ followUp: text, reply: text }),
});
export const workshop = z.strictObject({
  schemaVersion: z.literal(1),
  id: group,
  author: text,
  rightsRef: z.literal("author"),
  goal: text,
  compare: text,
  repairs: z
    .array(z.strictObject({ skill, when: text, activityRef: id, action: text, check: text }))
    .length(4),
  cases: z.array(scenario).length(2),
  retries: z.array(z.strictObject({ unit: unitId, activityRef: id, instruction: text })),
  vocabulary: z.array(z.strictObject({ form: text, meaning: text, example: text })).min(5),
});
export const workshopReview = spiralReview.safeExtend({ id: group });
export type Workshop = z.infer<typeof workshop>;
export type WorkshopReview = z.infer<typeof workshopReview>;
