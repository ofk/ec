import { z } from "zod";
import { id, digest, text, unitId } from "./model.ts";
export function independentReviewer({ author, reviewer }: { author: string; reviewer: string }) {
  const authors = new Set(author.split("/").map((name) => name.trim().toLowerCase()));
  return reviewer.split("/").every((name) => !authors.has(name.trim().toLowerCase()));
}
const score = (max: number) => z.number().int().min(0).max(max);
const common = {
  id,
  schemaVersion: z.literal(1),
  entityId: id,
  contentHash: digest,
  reviewedAt: z.iso.date(),
  reviewer: text,
  author: text,
  method: z.enum(["independent-ai", "independent-human"]),
  evidence: z.array(z.strictObject({ sourceRef: id, locator: text, check: text })).min(1),
  findings: z.array(z.strictObject({ problem: text, resolution: text, blocking: z.boolean() })),
  status: z.enum(["accepted", "revision"]),
};
export const reviewRecord = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...common,
      kind: z.literal("lesson"),
      english: text,
      translation: text,
      scope: text,
      audio: text,
      assessment: text,
    }),
    z.strictObject({
      ...common,
      kind: z.literal("column"),
      scores: z.strictObject({
        question: score(20),
        mechanism: score(25),
        evidence: score(20),
        alternatives: score(15),
        uncertainty: score(10),
        connection: score(10),
      }),
      rationale: text,
    }),
  ])
  .refine(independentReviewer, "著者と評価者を分離");
export type Review = z.infer<typeof reviewRecord>;
export const schoolReview = z.strictObject({
  id: unitId,
  schemaVersion: z.literal(1),
  baselineHash: digest,
  contentHash: digest,
  reviewRef: id,
  reviewer: text,
  reviewedAt: z.iso.date(),
  method: z.enum(["independent-ai", "independent-human"]),
  status: z.enum(["accepted", "revision"]),
  items: z.array(z.strictObject({ itemRef: id, assessment: text })).min(1),
});
export type SchoolReview = z.infer<typeof schoolReview>;
