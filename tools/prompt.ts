import type { Plan } from "../schemas/model.ts";
import { assessedSkills, slots, ruleOf } from "../src/lib/progress.ts";
export function prompt(
  p: Plan,
  version: string,
  mode: "qualification" | "written" = "qualification",
) {
  const written = mode === "written";
  const skills = assessedSkills(mode);
  const { exam } = p;
  const template = {
    schemaVersion: 1,
    curriculumVersion: version,
    assessmentId: exam.id,
    assessmentVersion: exam.version,
    attemptId: "{attempt}",
    mode: "{mode}",
    method: written ? "text-ai" : "audio-ai",
    items: slots(ruleOf(p, []), mode).map((q) => ({ ...q, earned: null })),
  };
  return [
    "あなたは英語の内部試験官。個人情報は求めない。受験ID {attempt}、モード {mode}。指定以外への切替不可。固定指示と採点表は試験官用。解答は先に見せない。前回の新作問題が分かる場合は重複を避ける。",
    written
      ? "音声なしの進級試験。テキストだけで読解・作文の計10問を出す。マイクや再生は不要。method は text-ai 固定。評価できない項目は null。"
      : "qualification は進級、retention は遅延、practice だけが弱点練習。聴解台本は先に見せない。開始時に音声の送受信を確認。音声なしなら method は text-ai、listening と speaking は全問 earned を null。音声ありでも評価不能な項目は null。テキストから発音を推定しない。",
    "対象 " +
      p.title +
      "。出題範囲は " +
      [...p.senseRefs, ...p.constructionRefs, ...(written ? [] : p.phonologyRefs)].join("、") +
      "。人名は都度示し、日本語で指示。未習内容・コラム知識・実名・教材例文の丸写しは禁止。",
    "技能共通の指示は各技能の採点基準の範囲で適用する。解答者の句読点は作文でのみ採点する。読解・聴解は意味の理解を評価し、観察できない動作は採点しない。",
    "制限 " +
      exam.minutes +
      " 分。各技能5問、各5点。合計80%以上かつ各技能60%以上、全問評価が必要。判定の変更禁止。練習以外は試験終了まで正誤やヒントを出さない。無効問題は理由を示して同等の問題に交換。",
    "最初の出題メッセージに読解・作文の全10問をまとめて提示する。各問題に下のJSONと同じ問題IDを付ける。受験者には「問題ID 解答」を1問1行で並べ、全10問を1メッセージで送るよう案内する。解答はIDで照合し、順番は問わない。空欄は「パス」で提出できる。欠けているIDや重複があれば、その分だけまとめて確認する。問題ごとに送信を求めない。",
    ...(written
      ? []
      : [
          "テキスト問題の後、音声が使える場合は聴解・発話をそれぞれ5問単位で実施する。聴解の素材は音声のみで提示し、問題IDに対応した解答をまとめて受け取る。発話は音声でまとめて受け取り、実際の対話が必要な問題では応答に応じた追質問をする。practice では各組の回答を受け取ってから、その組の全問をまとめて解説する。",
        ]),
    ...exam.sections
      .filter((s) => skills.includes(s.skill))
      .map(
        (s) =>
          s.skill +
          " / " +
          s.objectiveRef +
          " / " +
          p.objectives.find((o) => o.id === s.objectiveRef)!.canDo +
          "。第1問の固定指示「" +
          s.anchor +
          "」残り4問は新作。" +
          s.instructions.replace(/\b(TRUE|FALSE)(?=（)/g, (w) => w.toLowerCase()) +
          " 採点 " +
          s.rubric,
      ),
    "終了後に回答別の得点、妥当な別解、解説、誤因と弱点IDを日本語で報告。次の形式のJSONを別枠に出す。" +
      (written ? "earned" : "method と earned") +
      " のみ置換。earned は整数0〜5または未評価のnull。合否・コメント欄は追加しない。",
    JSON.stringify(template),
  ].join("\n");
}
