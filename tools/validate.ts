import { accepted, reviewTargets } from "./reviews.ts";
import type { Review } from "../schemas/review.ts";
import { createHash } from "node:crypto";
import {
  skills,
  stages,
  type Lesson,
  type Plan,
  type Rights,
  type Source,
  type Target,
} from "../schemas/model.ts";
export const sha = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");
export const expectedUnits = Array.from(
  { length: 120 },
  (_, i) => "L0" + Math.floor(i / 12) + "-U" + String((i % 12) + 1).padStart(2, "0"),
);
export type Scope = "school" | "b1" | "b2" | "course";
export function requiredUnits(scope: Scope) {
  return expectedUnits.slice(0, { school: 60, b1: 84, b2: 108, course: 120 }[scope]);
}
export function issue(
  code: string,
  entityId: string,
  field: string,
  message: string,
  path = "data",
  severity: "error" | "review" | "warning" = "error",
) {
  return {
    code,
    severity,
    path,
    entityId,
    field,
    message,
    remediation: "正本・根拠と照合し、該当項目を修正後に再検査",
  };
}
export type Issue = ReturnType<typeof issue>;
export function permitted(
  rows: Rights[],
  target: Target,
  ref: string,
  ai = false,
  stack: string[] = [],
): boolean {
  const row = rows.find((r) => r.id === ref);
  return (
    !!row &&
    !stack.includes(ref) &&
    row.verification === "verified" &&
    row.allowGitCloud &&
    row.allowedTargets.includes(target) &&
    (target !== "public" || row.allowRedistribution) &&
    (!ai || row.allowAIInput) &&
    row.dependencies.every((d) => permitted(rows, target, d, ai, [...stack, ref]))
  );
}
export function validate(
  plans: Plan[],
  lessons: Lesson[],
  licenses: Rights[],
  sources: Source[],
  target: Target,
  full: boolean,
  asset: (id: string) => Buffer | undefined,
  reviews: Review[] = [],
  scope: Scope = "course",
) {
  const issues: Issue[] = [];
  const error = (code: string, key: string, field: string, msg: string) =>
    issues.push(issue(code, key, field, msg));
  const unique = new Set<string>();
  function register(key: string) {
    if (unique.has(key)) error("REF-01", key, "id", "重複ID");
    unique.add(key);
  }
  function right(key: string, ref: string, ai = false) {
    if (!permitted(licenses, target, ref, ai))
      error("RGT-01", key, "rightsRef", "許諾・依存・用途を確認");
  }
  function checkRefs(
    key: string,
    field: string,
    refs: string[],
    allowed: string[],
    code = "REF-01",
  ) {
    for (const ref of refs)
      if (!allowed.includes(ref)) error(code, key, field, "未定義・範囲外 " + ref);
  }
  for (const r of licenses) {
    register(r.id);
    right(r.id, r.id);
  }
  for (const s of sources) {
    register(s.id);
    right(s.id, s.rightsRef);
    if (full && s.reviewStatus !== "checked") error("QA-01", s.id, "source", "出典未確認");
  }
  for (const r of reviews) {
    register(r.id);
    if (
      !lessons.some((l) =>
        r.kind === "lesson" ? l.id === r.entityId : l.columns.some((c) => c.id === r.entityId),
      )
    )
      error("REF-01", r.id, "entityId", "レビュー対象が存在しない");
  }
  const prior = new Set<string>(),
    seenLessons = new Set<string>(),
    prompts = new Set<string>(),
    anchors = new Set<string>();
  for (const p of plans) {
    register(p.id);
    right(p.id, p.rightsRef, true);
    const i = expectedUnits.indexOf(p.id);
    if (
      (i > 0 && !p.prerequisites.includes(expectedUnits[i - 1])) ||
      p.prerequisites.some((r) => !prior.has(r) || r >= p.id)
    )
      error("CUR-01", p.id, "prerequisites", "前章・導入順・循環を確認");
    if (i >= 60 || p.coaching) {
      const c = p.coaching,
        l = lessons.find((row) => row.id === p.id);
      if (
        !c ||
        !prior.has(c.previous) ||
        c.previous >= p.id ||
        c.from === c.retry ||
        (l &&
          (!lessons
            .find((t) => t.id === c.previous)
            ?.activities.some((a) => a.id === c.activity && a.stage === "explanation") ||
            !l.activities.some((a) => a.id === c.from && a.stage === "diagnosis") ||
            !l.activities.some((a) => a.id === c.retry && a.stage === "transfer")))
      )
        error("CUR-01", p.id, "coaching", "診断・前の章の解説・別の転移課題を確認");
    }
    prior.add(p.id);
    for (const obj of p.objectives) register(obj.id);
    register(p.exam.id);
    for (const mapping of p.schoolMappings) {
      if (p.objectives.some((o) => o.id === mapping.teachingRef || o.id === mapping.practiceRef))
        error("REF-01", p.id, mapping.itemRef, "指導・練習IDと技能目標IDの衝突");
    }
    for (const skill of skills) {
      const sections = p.exam.sections.filter((s) => s.skill === skill);
      if (sections.length !== 1) error("ASM-01", p.id, skill, "技能配分");
      for (const section of sections) {
        if (anchors.has(section.anchor)) error("ASM-02", p.id, skill, "アンカー重複");
        anchors.add(section.anchor);
        checkRefs(
          p.id,
          "exam",
          [section.objectiveRef],
          p.objectives.filter((o) => o.skill === skill).map((o) => o.id),
          "ASM-01",
        );
      }
    }
    checkRefs(
      p.id,
      "exam",
      p.objectives.map((o) => o.id),
      p.exam.sections.map((s) => s.objectiveRef),
      "ASM-01",
    );
  }
  for (const l of lessons) {
    if (seenLessons.has(l.id)) error("REF-01", l.id, "lesson", "章重複");
    seenLessons.add(l.id);
    const p = plans.find((p) => p.id === l.id);
    if (!p) {
      error("REF-01", l.id, "plan", "指導計画なし");
      continue;
    }
    right(l.id, l.rightsRef);
    checkRefs(
      l.id,
      "sourceRefs",
      l.sourceRefs,
      sources.map((s) => s.id),
    );
    const objectives = p.objectives.map((o) => o.id),
      sentences = l.sentences.map((s) => s.id);
    const targets = [...p.senseRefs, ...p.constructionRefs, ...p.phonologyRefs];
    for (const [required, items, code] of [
      [p.senseRefs, l.words, "VOC-01"],
      [p.constructionRefs, l.constructions, "GRM-01"],
      [p.phonologyRefs, l.phonology, "PHO-01"],
    ] as const) {
      const ids = items.map((s) => s.id);
      checkRefs(l.id, "targets", required, ids, code);
      checkRefs(l.id, "targets", ids, required, code);
      for (const item of items) {
        register(item.id);
        checkRefs(item.id, "exampleRef", [item.exampleRef], sentences);
        const example = l.sentences.find((s) => s.id === item.exampleRef);
        if (
          example &&
          ((code === "VOC-01" && !example.tokens.some((t) => t.senseRef === item.id)) ||
            (code === "GRM-01" && !example.constructionRefs.includes(item.id)))
        )
          error(code, item.id, "exampleRef", "対象を例示していない");
      }
    }
    for (const { audio } of [...l.words, ...l.sentences]) {
      register(audio.id);
      right(audio.id, audio.rightsRef);
      const bytes = asset(audio.id);
      if (
        !bytes ||
        bytes.length <= 44 ||
        bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WAVE" ||
        sha(bytes) !== audio.sha256
      )
        error("PHO-01", audio.id, "audio", "WAV またはハッシュ不一致");
    }
    for (const s of l.sentences) {
      register(s.id);
      checkRefs(s.id, "constructionRefs", s.constructionRefs, p.constructionRefs, "GRM-02");
      const units = s.en.match(/[\p{L}’'-]+/gu) ?? [];
      if (JSON.stringify(units) !== JSON.stringify(s.tokens.map((t) => t.surface)))
        error("GRM-02", s.id, "tokens", "英文と語境界の不一致");
      for (const token of s.tokens)
        if (
          token.senseRef &&
          !l.words.some(
            (w) =>
              w.id === token.senseRef &&
              w.forms.some((f) => f.toLowerCase() === token.surface.toLowerCase()),
          )
        )
          error("VOC-03", s.id, "tokens", "未習語・語形違い");
    }
    let index = -1;
    for (const a of l.activities) {
      register(a.id);
      checkRefs(a.id, "objectiveRefs", a.objectiveRefs, objectives);
      checkRefs(a.id, "targets", a.targets, targets);
      if (a.sentenceRef) checkRefs(a.id, "sentenceRef", [a.sentenceRef], sentences);
      if (a.stage === "listening" && !a.sentenceRef)
        error("PHO-01", a.id, "sentenceRef", "聴解音声なし");
      if (stages.indexOf(a.stage) < index || prompts.has(a.prompt))
        error("PED-01", a.id, "stage", "順序違いまたは設問重複");
      prompts.add(a.prompt);
      index = stages.indexOf(a.stage);
      // Check the English text even when an anchor adds instructions in Japanese.
      const example = a.answer.match(/^[A-Za-z, ?.!'’]+/)?.[0].trim();
      if (
        anchors.has(a.prompt) ||
        anchors.has(a.answer) ||
        (example &&
          example.split(/\s+/).length >= 4 &&
          /[.?!]$/.test(example) &&
          p.exam.sections.some((section) => section.anchor.includes(example)))
      )
        error("ASM-02", a.id, "prompt", "評価と教材の重複");
    }
    checkRefs(
      l.id,
      "stages",
      [...stages],
      l.activities.map((a) => a.stage),
      "PED-01",
    );
    for (const stage of ["explanation", "retrieval", "revisit", "transfer"]) {
      const part = l.activities.filter((a) => a.stage === stage);
      for (const goal of p.objectives) {
        if (
          !part.some(
            (a) =>
              a.objectiveRefs.includes(goal.id) &&
              (goal.skill !== "listening" ||
                stage === "explanation" ||
                (a.sentenceRef && sentences.includes(a.sentenceRef))),
          )
        ) {
          error("PED-01", goal.id, stage, "技能別の説明・想起・再訪・転移が不足");
        }
      }
      checkRefs(
        l.id,
        stage,
        targets,
        part.flatMap((a) => a.targets),
        "VOC-02",
      );
    }
    checkRefs(
      l.id,
      "practice",
      objectives,
      l.activities
        .filter((a) => ["listening", "processing", "writing", "speaking"].includes(a.stage))
        .flatMap((a) => a.objectiveRefs),
      "PED-01",
    );
    if (l.id >= "L05-") {
      const readingGoal = p.objectives.find((o) => o.skill === "reading");
      const shortTexts = ["retrieval", "revisit"].map(
        (stage) =>
          new Set(
            l.activities
              .filter(
                (a) =>
                  a.stage === stage &&
                  !a.sentenceRef &&
                  readingGoal &&
                  a.objectiveRefs.includes(readingGoal.id),
              )
              .map(
                (a) =>
                  a.prompt
                    .split(/[ぁ-んァ-ヶ一-龯]/u)[0]
                    .toLowerCase()
                    .match(/[a-z]+/g) ?? [],
              )
              .filter((words) => words.length > 1)
              .map((words) => words.join(" ")),
          ),
      );
      if (![...shortTexts[0]].some((text) => [...shortTexts[1]].some((other) => text !== other))) {
        error("PED-01", l.id, "reading", "読解の想起・再訪に異なる英文が必要");
      }
    }
    for (const goal of p.objectives.filter((o) => o.skill === "listening")) {
      const samples = (stage: string) =>
        l.activities
          .filter((a) => a.stage === stage && a.objectiveRefs.includes(goal.id))
          .flatMap((a) => {
            const s = l.sentences.find((row) => row.id === a.sentenceRef);
            return s && !a.prompt.toLowerCase().includes(s.en.toLowerCase()) ? [s] : [];
          });
      const first = samples("retrieval");
      const later = samples("revisit");
      const earlier = new Set([
        ...first,
        ...later,
        ...samples("listening"),
        ...samples("repetition"),
      ]);
      const independent = samples("transfer").some(
        (s) =>
          !l.words.some((w) => w.exampleRef === s.id) &&
          [...earlier].every((row) => row.en !== s.en && row.audio.sha256 !== s.audio.sha256) &&
          l.activities.every((a) => a.stage === "transfer" || a.sentenceRef !== s.id),
      );
      if (
        !first.some((a) => later.some((b) => a.en !== b.en && a.audio.sha256 !== b.audio.sha256)) ||
        !independent
      )
        error("PHO-01", l.id, goal.id, "想起・再訪の異なる音声と新しい転移用音声を確認");
    }
    const evidence = reviewTargets(l, p, sources);
    if (full && l.columns.length < 2)
      error("COL-02", l.id, "columns", "各章に異なる問いのコラムを2本以上");
    const questions = new Set<string>();
    for (const c of l.columns) {
      const body =
        c.blocks.map((b) => b.body).join("") +
        c.claims.map((r) => r.statement + r.limitations).join("");
      const minimum = { phenomenon: 800, mechanism: 2000, synthesis: 3000 }[c.depth];
      if (body.length < minimum)
        error("COL-02", c.id, "depth", "扱う範囲と分量を確認。分類の変更には再審査が必要");
      const key = c.summaryQuestion.normalize("NFKC").replace(/[\s。！？!?]/gu, "");
      if (questions.has(key)) error("COL-01", c.id, "summaryQuestion", "同じ中心問を重複掲載");
      questions.add(key);
      register(c.id);
      if (
        !c.requiredUnitRefs.includes(l.id) ||
        !c.summaryQuestion ||
        !c.questions.some((q) => q.question === c.summaryQuestion)
      )
        error("COL-01", c.id, "questions", "掲載章・中心問が必要");
      const required = plans.filter((u) => u.id <= p.id && c.requiredUnitRefs.includes(u.id));
      checkRefs(
        c.id,
        "requiredUnitRefs",
        c.requiredUnitRefs,
        required.map((u) => u.id),
        "COL-01",
      );
      checkRefs(
        c.id,
        "requiredObjectiveRefs",
        c.requiredObjectiveRefs,
        required.flatMap((u) => u.objectives.map((o) => o.id)),
        "COL-01",
      );
      if (!objectives.some((o) => c.requiredObjectiveRefs.includes(o)))
        error("COL-01", c.id, "requiredObjectiveRefs", "当章との接続不足");
      checkRefs(c.id, "sourceRefs", c.sourceRefs, l.sourceRefs);
      for (const b of c.blocks) register(b.id);
      const blocks = c.blocks.map((b) => b.id);
      checkRefs(
        c.id,
        "blocks",
        ["connection", "mechanism", "evidence", "alternative", "limitations"],
        c.blocks.map((b) => b.type),
        "COL-01",
      );
      for (const q of c.questions) checkRefs(c.id, "answerRefs", q.answerRefs, blocks, "COL-01");
      checkRefs(
        c.id,
        "mechanisms",
        c.mechanisms,
        c.blocks.filter((b) => b.type === "mechanism").map((b) => b.id),
        "COL-01",
      );
      checkRefs(
        c.id,
        "connectionRefs",
        c.connectionRefs,
        c.blocks.filter((b) => b.type === "connection").map((b) => b.id),
        "COL-01",
      );
      for (const claim of c.claims) {
        register(claim.id);
        checkRefs(c.id, "claims", [claim.blockRef], blocks);
        checkRefs(
          c.id,
          "evidence",
          claim.evidence.map((e) => e.sourceRef),
          c.sourceRefs,
          "COL-01",
        );
      }
      const signed = accepted(
        reviews,
        evidence.find((row) => row.entityId === c.id)!,
      );
      if (!signed && c.reviewStatus === "reviewed")
        error("COL-01", c.id, "reviewStatus", "有効な独立レビューなし");
      if (!signed || c.reviewStatus !== "reviewed")
        issues.push(
          issue(
            "COL-02",
            c.id,
            "review",
            "資料と独立レビューの照合が必要",
            "data/lessons",
            full ? "error" : "review",
          ),
        );
    }
    if (!accepted(reviews, evidence[0]))
      issues.push(
        issue(
          "QA-01",
          l.id,
          "review",
          "教材の独立レビュー未照合",
          "data/lessons",
          full ? "error" : "review",
        ),
      );
  }
  const required = requiredUnits(scope);
  for (const key of required)
    if (full && !seenLessons.has(key)) error("CUR-01", key, "lesson", "必修章不足");
  if (full && (plans.length !== required.length || required.some((u) => !prior.has(u))))
    error("CUR-02", "curriculum", "baseline", "全章の必修範囲と評価仕様の確定が必要");
  return issues;
}
