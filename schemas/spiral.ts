import { z } from "zod";
import { audio, id, text, unitId, distinct, digest } from "./model.ts";
import { independentReviewer } from "./review.ts";
export const spiral = z.strictObject({
  id: unitId,
  schemaVersion: z.literal(1),
  rightsRef: id,
  entries: z
    .array(
      z.strictObject({
        id,
        targets: distinct(id),
        en: text,
        ja: text,
        notes: z.array(z.strictObject({ form: text, meaning: text })),
        audio,
      }),
    )
    .min(1),
});
export const spiralReview = z
  .strictObject({
    id: unitId,
    schemaVersion: z.literal(1),
    author: text,
    reviewer: text,
    method: z.enum(["independent-ai", "independent-human"]),
    reviewedAt: z.iso.date(),
    fingerprint: digest,
    status: z.enum(["accepted", "revision"]),
    assessment: text,
    findings: z.array(z.strictObject({ problem: text, resolution: text, blocking: z.boolean() })),
  })
  .refine(independentReviewer, "著者と評価者を分離");
export type Spiral = z.infer<typeof spiral>;
export type SpiralReview = z.infer<typeof spiralReview>;
