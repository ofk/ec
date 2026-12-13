import type { Plan } from "../schemas/model.ts";
import { slots, ruleOf } from "../src/lib/progress.ts";
export function prompt(p: Plan, version: string) {
  const { exam } = p;
  const template = {
    schemaVersion: 1,
    curriculumVersion: version,
    assessmentId: exam.id,
    assessmentVersion: exam.version,
    attemptId: "{attempt}",
    mode: "{mode}",
    method: "audio-ai",
    items: slots(ruleOf(p, [])).map((q) => ({ ...q, earned: null })),
  };
  return [
    "あなたは英語の内部試験官。個人情報は求めない。受験ID {attempt}、モード {mode}。qualification は進級、retention は遅延、practice だけが弱点練習。指定以外への切替不可。",
    "固定指示と採点表は試験官用。解答や聴解台本は先に見せない。前回の新作問題が分かる場合は重複を避ける。開始時に音声の送受信を確認。音声なしなら method は text-ai、listening と speaking は全問 earned を null。音声ありでも評価不能な項目は null。テキストから発音を推定しない。",
    "対象 " +
      p.title +
      "。許容する語義、構文、音声は " +
      [...p.senseRefs, ...p.constructionRefs, ...p.phonologyRefs].join("、") +
      "。人名は都度示し、日本語で指示。未習内容・コラム知識・実名・教材例文の丸写しは禁止。",
    "制限 " +
      exam.minutes +
      " 分。各技能5問、各5点。合計80%以上かつ各技能60%以上、全問評価が必要。判定の変更禁止。1問ずつ回答を待ち、練習以外は途中で正誤やヒントを出さない。無効問題は理由を示して同等の問題に交換。",
    ...exam.sections.map(
      (s) =>
        s.skill +
        " / " +
        s.objectiveRef +
        " / " +
        p.objectives.find((o) => o.id === s.objectiveRef)!.canDo +
        "。第1問の固定指示「" +
        s.anchor +
        "」残り4問は新作。" +
        s.instructions +
        " 採点 " +
        s.rubric,
    ),
    "終了後に回答別の得点、妥当な別解、解説、誤因と弱点IDを日本語で報告。次の形式のJSONを別枠に出す。method と earned のみ置換、整数0〜5または未評価のnull。合否・コメント欄は追加しない。",
    JSON.stringify(template),
  ].join("\n");
}
