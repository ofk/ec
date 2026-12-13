import { z } from "zod";
export const id = z.string().regex(/^[A-Za-z][A-Za-z0-9._-]{0,79}$/);
export const unitId = z.string().regex(/^L0\d-U(0[1-9]|1[0-2])$/);
export const levelId = z.string().regex(/^L0\d$/);
export const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const text = z
  .string()
  .max(12000)
  .refine(
    (s) =>
      s.trim().length > 0 &&
      s.normalize("NFC") === s &&
      !/<\/?[A-Za-z!]|javascript:|\b(?:TODO|FIXME|TBD|dummy|placeholder)\b|仮テキスト|ダミー/i.test(
        s,
      ),
    "本文・正規化を確認",
  );
export const url = z
  .url({ protocol: /^https$/ })
  .refine(
    (v) =>
      !new URL(v).username &&
      !new URL(v).password &&
      !/(^|\.)example\.(com|org|net)$|\.invalid$/.test(new URL(v).hostname),
  );
export const distinct = <T extends z.ZodType>(schema: T, min = 1) =>
  z
    .array(schema)
    .min(min)
    .refine((a) => a.length === new Set(a).size, "重複");
const refs = distinct(id);
const version = { schemaVersion: z.literal(1), id };
const header = { ...version, rightsRef: id };
export const target = z.enum(["personal", "restricted", "public"]);
export const rights = z.strictObject({
  ...version,
  origin: z.enum(["original", "external", "mixed"]),
  transformation: z.enum(["original", "adapted", "verbatim", "paraphrased"]),
  license: text,
  attribution: text,
  allowedTargets: distinct(target, 0),
  allowGitCloud: z.boolean(),
  allowAIInput: z.boolean(),
  allowRedistribution: z.boolean(),
  verification: z.enum(["verified", "pending"]),
  basis: text,
  dependencies: distinct(id, 0),
});
export const source = z.strictObject({
  ...header,
  title: text,
  authors: text,
  publicationDate: text,
  version: text,
  url,
  retrievedAt: z.iso.date(),
  accessLevel: z.enum(["full", "abstract", "metadata", "sections"]),
  locator: text,
  license: text,
  licenseEvidenceUrl: url,
  hash: digest,
  hashScope: z.enum(["file", "web-section"]),
  reviewStatus: z.enum(["pending", "checked"]),
});
export const skill = z.enum(["reading", "listening", "writing", "speaking"]);
export const skills = skill.options;
export const objective = z.strictObject({ id, skill, canDo: text, criterion: text });
export const exam = z.strictObject({
  id,
  version: z.literal(1),
  mode: z.literal("qualification"),
  minutes: z.number().int().positive(),
  minimum: z.literal(80),
  skillMinimum: z.literal(60),
  sections: z
    .array(
      z.strictObject({
        skill,
        objectiveRef: id,
        count: z.literal(5),
        points: z.literal(5),
        anchor: text,
        instructions: text,
        rubric: text,
      }),
    )
    .length(4),
});
export const plan = z.strictObject({
  ...header,
  id: unitId,
  title: text,
  prerequisites: distinct(unitId, 0),
  objectives: z.array(objective).min(4),
  schoolMappings: z.array(
    z.strictObject({
      itemRef: id,
      objectiveRef: id,
      teachingRef: id,
      practiceRef: id,
      rationale: text,
    }),
  ),
  senseRefs: refs,
  constructionRefs: refs,
  phonologyRefs: refs,
  coaching: z
    .strictObject({ from: id, previous: unitId, activity: id, repair: text, retry: id })
    .optional(),
  exam,
});
export const audio = z.strictObject({
  id,
  rightsRef: id,
  sha256: digest,
  voice: text,
  variant: text,
  method: z.enum(["TTS", "human"]),
});
const word = z.strictObject({
  id,
  lemma: text,
  pos: text,
  forms: distinct(text),
  ipa: text,
  stress: text,
  syllables: z.number().int().positive(),
  audio,
  meaning: text,
  register: text,
  selection: text,
  pattern: text,
  exampleRef: id,
});
const sentence = z.strictObject({
  id,
  en: text,
  ja: text,
  analysis: text,
  audio,
  constructionRefs: refs,
  tokens: z
    .array(
      z
        .strictObject({ surface: text, senseRef: id.optional(), gloss: text.optional() })
        .refine((t) => Boolean(t.senseRef) !== Boolean(t.gloss)),
    )
    .min(1),
});
const construction = z.strictObject({
  id,
  lexicalRefs: refs.optional(),
  form: text,
  meaning: text,
  conditions: text,
  contrast: text,
  exampleRef: id,
});
export const stages = [
  "diagnosis",
  "explanation",
  "worked",
  "completion",
  "retrieval",
  "processing",
  "listening",
  "writing",
  "speaking",
  "repetition",
  "revisit",
  "transfer",
] as const;
const activity = z.strictObject({
  id,
  stage: z.enum(stages),
  prompt: text,
  answer: text,
  reason: text,
  objectiveRefs: refs,
  targets: refs,
  sentenceRef: id.optional(),
});
const column = z.strictObject({
  id,
  title: text,
  category: text,
  depth: z.enum(["phenomenon", "mechanism", "synthesis"]),
  summaryQuestion: text,
  requiredUnitRefs: distinct(unitId),
  requiredObjectiveRefs: refs,
  questions: z.array(z.strictObject({ question: text, answerRefs: refs })).min(1),
  mechanisms: refs,
  connectionRefs: refs,
  blocks: z
    .array(
      z.strictObject({
        id,
        type: z.enum(["connection", "mechanism", "evidence", "alternative", "limitations"]),
        body: text,
      }),
    )
    .min(5),
  claims: z
    .array(
      z.strictObject({
        id,
        statement: text,
        status: z.enum([
          "attested",
          "reconstructed",
          "established",
          "supported_hypothesis",
          "contested",
          "speculative",
          "counterfactual",
          "pedagogical_analogy",
        ]),
        evidence: z.array(z.strictObject({ sourceRef: id, locator: text, relation: text })).min(1),
        limitations: text,
        blockRef: id,
      }),
    )
    .min(1),
  sourceRefs: refs,
  reviewStatus: z.enum(["pending", "reviewed"]),
});
export const lesson = z.strictObject({
  ...header,
  id: unitId,
  sourceRefs: refs,
  introduction: text,
  summary: text,
  words: z.array(word).min(1),
  constructions: z.array(construction).min(1),
  phonology: z.array(z.strictObject({ id, rule: text, contrast: text, exampleRef: id })).min(1),
  sentences: z.array(sentence).min(2),
  activities: z.array(activity).min(stages.length),
  columns: z.array(column).min(1),
});
export type Lesson = z.infer<typeof lesson>;
export type Plan = z.infer<typeof plan>;
export type Rights = z.infer<typeof rights>;
export type Source = z.infer<typeof source>;
export type Target = z.infer<typeof target>;
