# 実装状態（2026-12-14）

## B1 読解の想起と再訪（2026-12-14）

ADR-0035。上位の読解について、本課題があっても想起と再訪のカバレッジに不足があった。L05・06に別々の短文48問を加えた。章試験の時刻・語義に重なるもの、主語や比較の基準が定まらないものを差し替えた。変更前の指紋と元の担当を照合し、差分の独立審査を受けて本文・コラムの現行指紋に紐付く審査記録72件を追加。

`mise run verify:b1` 成功（`generated/readingB1.log`）。累積84章、活動3,953件、単体等78件、ブラウザー122件、3,038ページ、41,928リンク、5,221音声。技能目標336件中、説明・想起・再訪・転移・評価仕様それぞれ336件。`mise run gate` も78件成功（`generated/readingGate.log`）。次はL07・08に同じ補強を行い、技能別の割当漏れをエラーにする。

## L08-U07〜U09（2026-12-14）

障害の発生時刻と確認、否定疑問の応答、仕様の義務と推奨を追加。車輪が取り外せる仕様と取り外す指示の区別、利用停止の原因を断定しない説明に修正。読解の追加短問は別途審査中。 本文105章・2990語義・1069構文/用法・210コラム・復習1169問。今回のコラム独立AI審査は掲載順で94・98・97・100・97・97点。`mise run gate` 77件、抽出ブラウザー試験16件成功（`generated/mobile809.log`）。 プレビューは3325ページ・46126リンク・5714音声（`generated/buildu809.log`、`generated/u809.log`）。残り15章、別紙試験残2件。

## L08-U04〜U06（2026-12-14）

機器を外した場合の経路変更、費用と制約、配慮した異論を追加。練習が章試験と同じ分岐を問わないよう直列経路に変更。予約票の行と印刷物の対応も修正し再点検。技能別集計でL05以降の読解に想起・再訪の短問が不足しているため、次に補強・再審査する。 本文102章・2964語義・1058構文/用法・204コラム・復習1158問。今回のコラム独立AI審査は掲載順で95・96・100・98・97・96点。`mise run gate` 77件、抽出ブラウザー試験15件成功（`generated/mobile806.log`）。 プレビューは3290ページ・45607リンク・5654音声（`generated/buildu806.log`、`generated/u806.log`）。残り18章、別紙試験残2件。

## L08-U01〜U03（2026-12-14）

面接の役割と期間、追質問、前提の確認を追加。独立指摘でL08-U02章試験の読解例を solved the problem of delays に訂正。該当語句だけ元に戻した場合に旧指紋と一致することを追試し新指紋を固定。評価範囲、配点、達成基準は不変。ADR-0034により全単語・例文・復習・別紙の波形とハッシュを再合成照合。連続合成中の辞書破損を処理の分離で解消。`mise run verify:audio` 5,599件一致（`generated/allAudio99.log`、うち別紙8件）。 本文99章・2937語義・1046構文/用法・198コラム・復習1146問。今回のコラム独立AI審査は掲載順で95・96・99・98・97・95点。`mise run gate` 77件、抽出ブラウザー試験15件成功（`generated/mobile803.log`）。 プレビューは3254ページ・45074リンク・5591音声（`generated/buildu803.log`、`generated/u803.log`）。残り21章、別紙試験残2件。

## L07-U10〜U12（2026-12-14）

発言者の意見と合意の範囲、比較基準、初見記事の反証、別紙試験を追加。L07-U10の見本も会話と確認し、聴解4本と合わせて個別IDで音声再合成を検査。別紙では96章との比較と独立審査で、発言からは確定できない回答と発話の追質問に先立つ提案を修正。 本文96章・2907語義・1032構文/用法・192コラム・復習1132問。今回のコラム独立AI審査は掲載順で96・98・98・100・97・97点。`mise run gate` 76件、抽出ブラウザー試験14件成功（`generated/mobile712.log`）。 プレビューは3215ページ・44498リンク・5521音声（`generated/buildu712.log`、`generated/u712.log`）。残り24章、別紙試験残2件。

## L07-U07〜U09（2026-12-14）

比較対象を揃える条件、根拠と主張の違い、数量表現の範囲を扱った。ADR-0033で英文を複数の段落に分ける検証器と段落を保持する表示、反例・320px操作の検査を追加。地元向け荷物の比較対象と some cards の訳を修正し再審査。 本文93章・2877語義・1019構文/用法・186コラム・復習1119問。今回のコラム独立AI審査は掲載順で97・97・99・99・97・97点。`mise run gate` 75件、抽出ブラウザー試験14件成功（`generated/mobile709.log`）。 プレビューは3176ページ・43924リンク・5453音声（`generated/buildu709.log`、`generated/u709.log`）。残り27章、別紙試験残3件。

## L07-U04〜U06（2026-12-14）

確信度、反実仮想、受動と分裂文を追加。リハーサルの録音をいつ何の証拠とできるかを明確化し、負担に同意した費用と未決定の費用を分けて再審査。 本文90章・2840語義・1004構文/用法・180コラム・復習1104問。今回のコラム独立AI審査は掲載順で96・98・99・98・96・97点。`mise run gate` 74件、抽出ブラウザー試験12件成功（`generated/mobile706.log`）。 プレビューは3130ページ・43256リンク・5374音声（`generated/buildu706.log`、`generated/u706.log`）。残り30章、別紙試験残3件。

## L07-U01〜U03（2026-12-14）

複雑な名詞句、修飾と補部の曖昧さ、分詞節の主語を扱う。可能性の訳、同時進行と受動の区別、一枚の写真に対する二つの説明を修正し再審査。 本文87章・2810語義・990構文/用法・174コラム・復習1090問。今回のコラム独立AI審査は掲載順で96・97・100・98・96・97点。`mise run gate` 74件、抽出ブラウザー試験12件成功（`generated/mobile703.log`）。 プレビューは3091ページ・42683リンク・5304音声（`generated/buildu703.log`、`generated/u703.log`）。残り33章、別紙試験残3件。

## L06-U10〜U12（2026-12-14）

説明の根拠、自己診断、初見の不具合報告と別紙試験を追加。既習の容量仮説と重なった試験問題を差し替え、全84章との初見性を再審査。B1まで全語義2,771件に復習を配置し、2,599件を後の章、172件を各課程の総復習に収めた。 本文84章・2771語義・974構文/用法・168コラム・復習1074問。今回のコラム独立AI審査は掲載順で96・95・99・99・95・97点。`mise run gate` 74件と `mise run verify:b1`（単体等74件、ブラウザー122件、3,038ページ、41,928リンク、5,221音声）が成功。総復習からの復帰と記録の復元による修了を検証（`generated/fullB1.log`）。人による試聴・実測は未実施。 プレビューは3041ページ・41964リンク・5221音声（`generated/buildu612.log`、`generated/u612.log`）。残り36章、別紙試験残3件。

## L06-U07〜U09（2026-12-14）

複数段落の引継ぎ、数値を含む比較、聞き返しと訂正。二人が交替する対話4本に別の音声設定を使用。指摘を受けて音響確認の残る会場、時制、語注を訂正。ADR-0032で設定と発話単位の再現を検査。 本文81章・2733語義・959構文/用法・162コラム・復習1059問。今回のコラム独立AI審査は掲載順で94・96・98・99・94・98点。`mise run gate` 74件、抽出ブラウザー試験11件成功（`generated/mobile609.log`）。 プレビューは2996ページ・41302リンク・5141音声（`generated/buildu609.log`、`generated/u609.log`）。残り39章、別紙試験残4件。

## L06-U04〜U06（2026-12-14）

辞書の語義選択、議題の交替、再現手順と期待・観測を追加。話題転換のコラムを適合率と再現率で考える別の問いに差し替えた。L06-U06の聴解例で時刻と経過時間を区別し、該当文のみ基準の指紋を更新。分母や課題水準は不変。 本文78章・2695語義・943構文/用法・156コラム・復習1043問。今回のコラム独立AI審査は掲載順で95・96・98・99・96・97点。`mise run gate` 72件と抽出ブラウザー10件が成功。作文解答の段落が320pxでも保たれることを確認（`generated/mobile606.log`）。 プレビューは2949ページ・40624リンク・5059音声（`generated/buildu606.log`、`generated/u606.log`）。残り42章、別紙試験残4件。

## L06-U01〜U03（2026-12-14）

学校版の改稿後の `mise run verify:school` は単体等72件・ブラウザー107件成功（`generated/upperSchool31.log`）。L06では条件の探索、数の聞き返し、つながって聞こえる操作指示を追加。実験での検索対象と比較用の語、直接の依頼と過去の質問を区別して再審査。 本文75章・2659語義・928構文/用法・150コラム・復習1028問。今回のコラム独立AI審査は掲載順で95・96・99・97・95・97点。`mise run gate` 72件、ブラウザーの復習と音声の抽出9件に成功（`generated/mobile603.log`）。 プレビューは2904ページ・39972リンク・4981音声（`generated/buildu603.log`、`generated/u603.log`）。残り45章、別紙試験残4件。

## L05 全12章と別紙試験、学校版の重複是正（2026-12-14）

[ADR-0031](decisions/0031-exam-and-column-audit.md)。残りのU10〜12に伝聞と事実、意図を確かめる対話、初見READMEと口頭の補足を踏まえた実演を収録。別紙は保存の境界、語注、発話の初見性を修正後に独立AI審査。L05の全24コラムは単一の問いの原稿に付いた誤った種別を修正後、執筆者以外が内容・原資料・種別を再照合。U11の第1稿はU04と問いが重なったため差し替えた。今回の6本は96・95・97・97・98・96点。学校版はL00-U07の曜日例と音声、L01-U07の通勤3活動を改稿し、旧別紙の指紋を保ちつつ新しい比較検査での重複3件を解消。2章の本文・コラムも再審査し旧記録を保持した。

- 累計本文72章・別紙6件、2,474見出し・2,619語義・913構文/用法・72音声規則・1,267例文・3,602活動・144コラム、復習1,013問。L05の期限分NGSL 2,401/2,401。全120章の章仕様は固定済み。
- `mise run gate` 72件、`mise run build:preview` 2,855ページ・39,264リンク、`mise run test:e2e:preview` の抽出36件（4,899音声の全件デコードと非無音、試験結果、復習）に成功。ログは `generated/u512.log`、`generated/buildu512.log`、`generated/mobile512.log`。独立AIの書誌・内容照合と人による専門査読・試聴は別。後者は未実施。
- 再開はL06-U01。残48章、別紙4件。上位の義務教育版にない語義の再訪は各区切りまでに完結させる。学校版は `mise run verify:school` で回帰確認中。

## L05-U07〜U09（2026-12-14）

語義候補の吟味、ソフトの導入と操作制限、再現手順の報告を追加。曖昧な否定、音節の長さと重さの混同、試験アンカーに近い見本を改稿し再審査。 本文69章・2569語義・895構文/用法・138コラム・復習995問。今回のコラム独立AI審査は掲載順で96・95・99・96・97・96点。`mise run gate` 71件と `mise run test:e2e:preview` の抽出6件に成功（`generated/mobile509.log`）。 プレビューは2796ページ・38424リンク・4801音声（`generated/buildu509.log`、`generated/u509.log`）。残り51章、別紙試験残5件。

## L05-U04〜U06（2026-12-14）

経緯と現状、譲歩と提案、対象者の絞り込みを追加。電話に出ることと品物の受け取りを区別し、譲歩の対比や関係節の対象人数を修正。 本文66章・2521語義・876構文/用法・132コラム・復習976問。今回のコラム独立AI審査は掲載順で96・95・97・97・96・96点。`mise run gate` 71件、`mise run test:e2e:preview` の復習・操作・音声3件成功（`generated/mobile506.log`）。 プレビューは2739ページ・37608リンク・4703音声（`generated/buildu506.log`、`generated/u506.log`）。残り54章、別紙試験残5件。

## L05-U02〜03（2026-12-14）

句動詞の目的語と音の強調、規則の適用範囲と手順を追加。本文63章、2,473語義・858構文/用法・126コラム・復習958問。U02・03の独立AI審査はコラム順に97・97・96・94点。語注の多義性と手順の曖昧さを修正。復習の my・our が未登録語形だったため注記を追加し、更新後の指紋を再照合した。`mise run gate` 71件、`mise run build:preview` 2,682ページ・36,798リンク・4,607音声、`mise run test:e2e:preview -- --grep 'upper course'` 2件に成功（`generated/u503b.log`、`generated/buildu503b.log`、`generated/mobile503.log`）。U03で前2章の混合復習から当章に戻れる。L05-U04から残57章、別紙試験残5件。

## L05-U01 の試作を検証（2026-12-14）

[ADR-0030](decisions/0030-preview-recaps.md)。unless の指示を解釈し、例外時にも残る判断を確認する。本文61章。10語義・5構文/用法・音声規則1・活動25・復習5問・音声24件を追加。コラム2本は独立AI審査95・94点。原典の照合範囲は書誌と審査記録に記載。既習語の語注と復習例の事前露出を修正して再照合済み。人の査読・試聴は未実施。`mise run build:preview` で2,646ページ・36,286リンク・4,545音声、`mise run gate` 71件、`mise run test:e2e:preview -- --grep 'upper course'` 1件に成功（`generated/buildu501b.log`、`generated/u501b.log`、`generated/mobile501.log`）。後続のU02・U03を取り込み、復習の移動先を再確認する。

## 上位章の必修配当を固定（2026-12-14）

[ADR-0029](decisions/0029-upper-objectives.md)。既存の120章の順序を維持し、後半の章仕様60件・技能目標240件・章試験仕様60件を追加。重点語義60、場面語義581（NGSL期限分533・L09の補充48）、語彙の用法215、重点構文60、音声項目60を本文に先立って固定。学習者に渡す指示と聴解の試験官例を分離した。`mise run gate` は70件成功、`mise run build:preview` は2,631ページ・36,068リンク（`generated/g29.log`、`generated/buildg29.log`）。学校版の本文60件が実装済み。未収録の後半60章の本文・コラム・音声・別文脈復習・別紙試験5件はこの配当だけでは達成扱いにしない。次はL05-U01の審査と生成・操作確認。

## L05〜L09 制作開始（2026-12-14）

[ADR-0027](decisions/0027-upper-course-plan.md) を採用。着手時の学校版の回帰は `mise run verify:school` で全107ブラウザー試験に成功（`generated/upperBaseline.log`）。[ADR-0028](decisions/0028-course-boundaries.md) に従って `mise run verify:b1`、`mise run verify:b2` の累積範囲を84・108章に固定。総復習の出題先、参照語形の期限、対象音声、点検票を分離。既定は120章。変更後の `mise run gate` は68件成功、`mise run build:school` は2,626ページ・36,008リンク・4,521音声を確認（`generated/g28.log`、`generated/s28.log`）。この時点の実績は下記学校版の通り。後半60章と別紙5試験は未収録。次に独立した必修配当と試験仕様を固定する。

## 次工程の提案　L05〜L09（2026-12-13）

[ADR-0027 制作計画](decisions/0027-upper-course-plan.md) は提案段階。L06までに弱点を見つけて補う練習を重ね、L07以降は必要な既習項目に戻りながら実務・専門課題に取り組む。学校版完成時点の語彙正本と導入期限を再照合し、未導入533見出しの内訳をL05から順に174・140・124・95と確認した。全体の配当と検証器の整備後にL05-U01から試作する。計画の参照先・章ID・語数を点検し、`mise run gate` の68件が成功（`generated/plan-gate.log`）。今回の変更は計画と記録のみで、後半の本文・試験は未実装。学校版の実績は次節の通り。

## 義務教育課程の学校版（2026-12-13、main）

学校版 L00-U01〜L04-U12 は、上位の章に進まず語彙の復習・別紙試験・教材内の修了まで進める。学校版を開くには `mise run build:school` の後に `mise run preview:school` を実行する。学習用は `dist/school/`、試験官用は `generated/finals-school/`、点検者専用は `generated/audit-school/index.html`。学習者への配信先は分離している。人の評価と実測、全10段階の完成は別の課題。

### 実績

| 対象           | 現行の学校範囲                                                                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 課程           | 5段階。本文60章、固定章試験仕様60件、別紙の四技能試験5件。現行の小学校63/63、中学校79/79に指導・練習・評価を対応付けた                                                                                                                     |
| 語彙           | 重複を除き2,300見出し（小学校相当696、中学校相当で追加1,604）。NGSL 1.2 のL04までの期限分2,201/2,201。先行分を含むと2,276/2,809、頻度表外24見出し                                                                                          |
| 必修           | 語義2,433、構文・用法841（うち語彙の用法769）、音声規則60、技能目標240。掲載・導入・説明・練習・再訪・転移・評価仕様の各段階で全件。全語義の実出題や習得を意味しない                                                                       |
| 本編           | 例文1,147、活動3,266、音声3,580。再生操作が漏れていた18章19件も接続。発展コラム120本（各章2本）は合格で解放し、読了と開閉は記録しない                                                                                                      |
| 別文脈での想起 | 941問・同数の音声。1〜3章先に2,287語義、L04-U12からの総復習57問に146語義、合計2,433/2,433。後の章の通常例文に出ない見出し1,707語という旧集計と区別。各語義の出題先は `reports/school/coverage.json` の `recap.schedule`                    |
| 出力           | 静的2,626ページ、内部リンク36,008件、学習音声4,521件、別紙試験音声5件。WAVE 4,526件の形式・非無音を確認（`generated/schoolWaveCheck.json`）。試聴・発音品質の保証は別途                                                                    |
| 独立AI審査     | 現行指紋で本文60/60、コラム120/120（90〜100点）、復習60/60、段階試験5/5。指摘欄は順に44・28・57・15件で重大な未解決指摘0。差分審査の継承元と旧指紋は履歴扱い。参照資料86件の使用箇所を照合。点検者画面の動作テストを人の点検に数えていない |

### 検証と未充足

- `mise run verify:school` 終了0。整形・lint・型検査、学校用検証（エラー0・審査待ち0）、単体等68件、ビルド、ブラウザ107件に成功。幅320・390・1,280pxと文字100％・150％で全ページを検査。スキップ、音声なし、振り返り、コラム、成績復元、総復習、試聴票を含む。ログは `generated/verifiedSchool.log`。入力5,668件と出力7,148件の指紋を再照合し不一致0件（`generated/school-manifest-recheck.json`）。
- `mise run verify` は format:check と lint の後、完全版の validate で終了1。67件はL05-U01〜L09-U12 の60章不足、全120章の範囲未確定1件、final-L05〜09 不足5件、NGSLの未導入533語に対するエラー1件。完全版の後続テスト・ビルド・E2Eには未到達。ログは `generated/wholeCourseCheck.log` と `generated/verifyFinal.log`。既定の build・verify の対象と品質基準を維持。
- 次の制作は L05-U01 から。今後の再審査は章の正本、出典、別紙試験・復習の指紋に注意。学校版の確認には `reports/school/` を使う。ルートの `reports/` は部分検査と全課程検査で更新される。
- 人による専門査読、合成音声の人による全件試聴、試験の難度・AI採点の妥当性、実利用者の事前・初見・7日後・30日後の成績や学習時間は未検証。資格認定・学習効率の比較はできない。教材版の修了判定と公的な履修・資格は別。章試験に外部AIとの手動対話、別紙試験に試験官が必要。
- 合成音声はローカル利用のみでAI送信・再配布不可。NGSLと派生配列はCC BY-SA 4.0。第三者の資料は許諾された範囲のみ使用。CI・リモート作成・push・公開・デプロイなし。

### 変更単位

| 設計判断                                                      | ローカルコミット                |
| ------------------------------------------------------------- | ------------------------------- |
| [0020 学校版](decisions/0020-school-build.md)                 | `a7d505e`                       |
| [0021 段階試験と修了](decisions/0021-level-records.md)        | `8ea926a`                       |
| [0022 別文脈での復習](decisions/0022-spiral.md)               | `f6fb31f`、`e20402a`、`5cad1d2` |
| [0023 発展コラム](decisions/0023-insights.md)                 | `4a59b9b`、`26ee0d5`            |
| [0024 端末内の点検](decisions/0024-school-audit.md)           | `1091d9c`                       |
| [0025 学習の実測記録](decisions/0025-observations.md)         | `f849e96`                       |
| [0026 再生操作と移動先](decisions/0026-media-reachability.md) | `706fc4b`                       |

以下は逆時系列の作業記録。途中の不足数は当時の値。

## 再生操作と成績への移動先（2026-12-13）

前回 `5cad1d2`。[ADR-0026](decisions/0026-media-reachability.md) に沿い18章の例文19件を追加表示。学習用の全波形に再生操作があること、教材内部のリンク先・アンカーをビルド時に検査する。段階別成績の5つの移動先を静的生成。個人の成績は保存後に端末で計算する。

`mise run gate` 68件と `build:preview` に成功（`generated/navigationGate.log`、`generated/buildnavigationGate.log`）。先行の学校版E2Eで外部試験記録が25秒でタイムアウト（105件成功・1件失敗）。新設の学習時間フォームを誤選択する箇所を外部試験フォームに限定した。プレビューで外部試験・学習時間・追加音声と成績のリンクの3件を再検査し成功（`generated/linksRegression.log`）。

## 全語義の復習を学校範囲に収録（2026-12-13）

前回 `e20402a`。[ADR-0022](decisions/0022-spiral.md) のL03・L04計24章に614問1,671語義を追加。再点検した11章32例で同綴別義等の語注34件を追加、独立再審査を実施。全941問で別の章2,287語義と末尾の総復習57問146語義を合わせ2,433/2,433語義。音声を再合成して照合（`generated/redoAudio3.log` と `generated/redoAudio4.log`）。開発時に検出した fit の語注重複を除去。復習のAI審査60/60、指摘欄57件、重大な未解決指摘0。

学校版の検証・67テスト・2,626ページの生成成功、試聴票・履歴復元からの修了・総復習など4件をブラウザで検査（`generated/checkRecapEnd.log`、`generated/finalSchoolAll.log`）。併せて調べたところ、従来例文の音声19件に画面上の再生操作がなかった。移動先の静的検査を含め後続で対応。

## L01・L02の別文脈の復習（2026-12-13）

前回 `f849e96`。[ADR-0022](decisions/0022-spiral.md) の24章262問・636語義を追加。L00と合わせて36章327問・762語義。独立AI審査で8件の指摘を修正後に確認。新しい音声は `mise exec -- node tools/synthesize.mjs data/spiral/L01-U01.json` のように1章ずつ再合成できる。36章327件で指紋一致（`generated/redoAudio01.log` と `generated/redoAudio2.log`）。連続した長い合成でmeSpeakが停止したため章ごとに別プロセスで再生成した。`mise run gate` 66件成功（`generated/recapPrimaryFinal.log`）。L03とL04は別バッチ。

## 事前知識・時間・初見読解の任意記録（2026-12-13）

前回 `1091d9c`。[ADR-0025](decisions/0025-observations.md) で章別・日別の学習分数、初日の自己評価、段階試験での初見読解秒と分速を追加。測らなかった値は未記録。再受験と初見を分離。v1の旧履歴を読み込み、取消可能。合否とコラムには影響しない。`mise run gate` 65件、`build:preview` と記録・取消のブラウザ検証2件に成功（`generated/observationGate.log` と `generated/observationE.log`）。実際の学習者のデータは未取得。

## 点検者向けのローカル出力（2026-12-13）

前回 `26ee0d5`。[ADR-0024](decisions/0024-school-audit.md) に従い、学校版コンパイル時だけ `generated/audit-school/index.html` を生成する。教材別・音声別に絞り込み、試聴・所見・要修正を区別。個別記録をファイルで再開し、重複・旧指紋を拒否。学習者の履歴と正本の独立審査には取り込まない。`mise run gate` 63件成功（`generated/auditGate.log`）。学校全件でのブラウザ検証は復習の残りを収録後。人の実聴・査読件数は0。

## L03〜L04の追加コラム（2026-12-13）

前回 `4a59b9b`。[ADR-0023](decisions/0023-insights.md) 後半。24本は独立AI審査93〜100点、指摘・修正13件。店長の決定日と就任日などを区別。学校全体で60章120本。各章2本以上、問いの重複、本文と根拠・限界を合わせた分量、個別の出典・有効な審査記録を検査。`mise run gate` 62件成功（`generated/juniorColumns.log`）。人による査読・試聴は別途必要。

## L00〜L02の追加コラム（2026-12-13）

前回 `f6fb31f`。[ADR-0023](decisions/0023-insights.md) で学校版の検査を強化。36章72本。新作34本は独立AI審査92〜99点、指摘・修正15件。各章の既存本文とコラムは変更せず、差分審査記録に旧版の根拠と新作との関係を残した。`mise run gate` 62件、`build:preview` とブラウザで追加コラムの直接リンク・再読込、復習からの復帰2件に成功（`generated/primaryColumns.log`、`generated/primaryColumnE.log`）。残りL03・L04の24本は別バッチ。

## 別文脈の復習とL00（2026-12-13）

前回 `8ea926a`。[ADR-0022](decisions/0022-spiral.md) の新しい必修検査と表示。L00は12章126語義、65問の英文・訳・音声を収録。独立AI審査で5章7か所を修正して再確認。「上手に」の well と「よく知る」の区別など。音声は試聴前。`mise run gate` 61件、`build:preview`、復習の操作1件成功（`generated/sgate.log`、`generated/sprev.log`、`generated/recapE2.log`）。L01〜L04は執筆・審査中のため学校版の厳格な検証は48章の復習が揃うまで未達。

## 四技能試験と端末の学習記録（2026-12-13）

学校版の基盤は `a7d505e`。[ADR-0021](decisions/0021-level-records.md) により、試験官の採点票をCLI・ブラウザ共通の計算で判定。日付・任意の所要時間・初回／再受験を端末に保存。章の初回四技能合格から7日・30日後の有効な定着測定も別に集計する。学校の対応技能は合格した章で得点が付いたものを集計。スキップ等は章合格としつつ未測定の技能に加点しない。修了・資格フラグや試験の解答は配信しない。

`mise run gate` 59件、`mise run build:school` 成功。学校版ブラウザ検査のうち成績・復元・スキップ等9件に成功（`generated/levelGate.log`、`generated/levelBuild.log`、`generated/levelBrowser.log`）。実試験の難度と学習効果のデータは未収集。

## 学校版の生成と検証（2026-12-13）

起点は main の `b70fa8c`、開始時変更なし。[ADR-0020](decisions/0020-school-build.md) に沿い、学校版を独立して生成する。既定の120章と学校版60章で章数・必修・試験・権利・独立審査をそれぞれ検査。共通資料と指紋を保持する。`mise run gate` 57件、`mise run build:school` 2,566ページ成功（`generated/schoolScopeGate.log` と `generated/firstSchoolStandalone.log`）。`reports/school/` に学校用のレポートを分けた。修了連携、総復習、コラムと実測支援は後続。

## 旧記録　学校版独立前の検証結果と再開地点（b70fa8c 時点）

2026-12-13、main。L00-U01〜L04-U12の60章を収録。**学校範囲の教材・別紙試験・書誌照合・独立AIレビューが揃った。完全版は未完成。** 学校項目への対応は教材の範囲を示す。個人の修了、CEFR認定や英検合格の証明には使えない。以下の日誌は当時の状況。最新の件数・残作業は冒頭を参照。

| 範囲       | 実績                                                                                                                                                                                                                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 章と段階   | 本文・章別の固定試験仕様は各60/120。四技能別紙試験は5/10、音声も5件。L00とL02は第2版、他は第1版。最新の試験変更は `d2f78f9`                                                                                                         |
| 学校       | 小学校63/63、中学校79/79に指導・練習・評価への対応。現行課程のみ。旧課程との比較は含めない                                                                                                                                          |
| 見出し     | 202から2,300へ。小学校相当696、中学校で新たに1,604。L00からの各段階初出は118、254、324、772、832                                                                                                                                    |
| 頻度と順序 | NGSL 1.2の期限内の累計は順に82/82、322/322、652/652、1,402/1,402、2,201/2,201。後段階分の先行導入も含め2,276/2,809。順位付きCSV外24見出し。指導語数の参考値と独自の単語配列を区別                                                   |
| 章内       | 語義2,433、文法等72と語彙の用法769、音声規則60、技能目標240。各分母で掲載、導入、説明、練習、再訪、転移、評価仕様の参照が全件揃う。全語の実出題や正答を指さない                                                                     |
| 実例       | 例文1,147、活動3,266、章音声3,580。語彙の769場面では想起・別例での再訪・転移の解答を分けた。通勤時の読書習慣、演奏会、バスの費用比較などで複数の章を結ぶ                                                                            |
| 審査       | 語彙拡充50章・51コラムの独立AI審査で37点を修正。書誌を含めた現行版は60章・62コラムの122件全て承認。指摘欄44件、未解決の重大指摘0。旧版500件は別。段階試験は5件全て承認、指摘欄15件。版をまたいで同じ指摘を合算しない。書誌確認86/86 |
| コラム     | 62本、独立AI採点90〜98点。章合格後のみ解放、読了不要。設計目安の1章2〜3本に未達。人による学術査読・音声の実聴、難度校正・効果測定は未実施                                                                                           |

### 検証と再開手順

- `mise run gate` で整形・lint・型・部分検証と単体等56件が成功。コミットフックも使用。プレビューは `mise run build:preview` → `mise run preview:partial`。出力は `dist/preview/` の2,571ページと `generated/finals-preview/final-L00/` 〜 `final-L04/` の別紙一式。サイトでの92件の検査と別紙改訂後の照合は次節参照。対話相手・採点者が必要な別紙試験はサイトの履歴や修了判定に未接続。
- `mise run verify` は整形とlintを通過し完全版検証で終了1（`generated/schoolVerify.log`）。67件は L05-U01〜L09-U12 の60章（CUR-01）、全章の必修・評価仕様未確定（CUR-02が1件）、final-L05〜09（ASM-01が5件）、頻度表の残り533語（VOC-01が1件）。学校対応・未確認書誌・審査のエラーは0。完全版の後続テスト・ビルド・E2Eには未到達。既定の全量条件は維持。レポートは再実行で上書きされる。
- 教材の補強には `reports/coverage.json` の `lexemes.schoolPlanning.byUnit` と `inputProfile` を使う。終章69語を含む1,707見出しは導入後の別の章の例文に登録語形が出ていない。章内の異なる産出課題、解答、カードはこの指標の対象外。別の章での再使用を優先する。例文の登録語形未一致は延べ991/9,713、活動で使う音声原稿は256/2,198。人名、語注、活用、同綴異義語があるため実測の未知語率とは区別する。
- 未実装の開始は L05-U01。期限17語のうち未導入9語。先行導入分の別用法を吟味し、基準と章仕様を先に固定する。教材変更時は対象の審査指紋を再計算して再審査する。詳細は `reports/validation.json`、`reports/coverage.json`、`reports/reviews/`。
- 書誌は参照箇所の照合まで。許諾のない第三者本文・図表を再配布しない。NGSLと派生配列はCC BY-SA 4.0。合成波形は端末内でのみ使用し、AI送信・再配布不可。CI・push・公開・デプロイなし。

### 今回の判断とローカルコミット

[ADR-0017](decisions/0017-context-practice.md) で追加語の独立基準と3種類の産出、[ADR-0018](decisions/0018-scene-resume.md) で場面ごとの再開、[ADR-0019](decisions/0019-weekdays-numbers.md) で曜日・数の初期導入を採用。起点 `1034561` からの検証済み変更を古い順に示す。最終集計コミットは `git log` で追跡する。

- `89090cf` feat(curriculum): validate vocabulary in three distinct contexts per scene
- `343e8c4` content(L01): teach 224 senses through 83 independently reviewed situations
- `431d9ce` content(L02): cover 679 primary headwords and compare commuters’ reading routines
- `4d49653` feat(progress): resume individual vocabulary scenes and share the course catalog
- `1e0206a` docs(sources): verify and pin four policy and Eiken references
- `0837e46` content(L03): integrate 769 senses and a cumulative speaking task
- `7cc6a57` feat(coverage): measure unregistered forms in examples and assessment passages
- `46895ef` content(L00): teach weekdays and numbers in calls and lending tasks
- `2d4ceb3` content(L04): complete the 2,300-headword school sequence and cumulative proposal
- `9dfba69` docs(sources): verify school standards and frequency data across all 60 units
- `305bde5` docs(sources): confirm greeting evidence and the two introductory columns
- `da8b6d5` docs(sources): check all 12 L03 grammar sources against chapter and column claims
- `6961da6` docs(sources): verify 11 clause and word order references across 14 units
- `d2efe0e` docs(sources): recheck grammar and usage claims across all L04 units
- `47ad410` docs(sources): tie L02 tense, comparison and request claims to checked passages
- `d7cd314` docs(sources): reproduce L00 phonetics, word class and dictionary evidence
- `048ac98` docs(sources): corroborate plural formation and language history with 16 references
- `3c904e6` test(review): enforce coauthor separation and current school approvals
- `d2f78f9` content(exams): remove rehearsed L00 sentences and clarify name scoring in L00 and L02

## 既習の短文と段階試験の再照合（2026-12-13）

共同執筆者の検査は `3c904e6`。ADR-0013・0016に基づき独立AIが5試験の読解・聴解を再点検。L00初版の読解2/6文・聴解3/5文が既習例や練習解答と一致。第2版は既習語で指示、数量、曜日などの組を変えて読解と聴解を再作成。物の特徴を求める問いを採点基準に揃え、必要な参照章を追加。教材の短文と一致しないことと記号・人名を除く全語形を回帰検査。L02第2版は飲み物の対比を扱ったU11を聴解範囲に追加。両版とも聞いた人名を区別できればカナ表記を認める。L02末尾の短い定型句は既習だが設問の答えを含まない。配点・閾値は変更なし。旧採点票は使用できない。

L00・L02は独立AIの再審査後の指紋を登録。新版5試験の未登録表記は読解33/221語、聴解17/179語。初版から未登録の内容は同じで、50件の内訳は語注24件、記号2件、他の人名10件、既習例や活用で支援される14件。読解の記号Aは冠詞と同綴りで一致扱い。実際の未知語率とは異なる。L01の否定・禁止、L02の飲み物、L03の所有と完了、L04の関係節内の動詞などは別の場面で応用できるかを確認する必要がある。

`mise run gate` は56件成功（`generated/retakeGate.log`）。`mise run test:e2e:preview` は92件成功（`generated/schoolsBrowser.log`）。別紙改訂後の `mise run build:preview` は2,571ページを生成（`generated/finalSchoolsBuild.log`）。ブラウザ検査時と全サイト出力の指紋が一致。別紙の5音声は出力のSHA-256・PCM形式・非無音を端末内で照合。波形のAI入力なし。

## 共同執筆の審査と学校範囲の回帰検査（2026-12-13）

最後の16点の書誌は `048ac98`。ADR-0007の著者分離を、複数の著者がスラッシュで列挙されている記録にも適用。大文字小文字や余分な空白にかかわらず、一人でも著者側と重なる章・コラム・段階試験の審査記録を拒否する。学校範囲60章と各コラムの依存書誌の確認状態と現行指紋の独立承認を毎回検査。旧記録の削除なし。機械検査は担当者の同一性を実証するものではない。

`mise run gate` は55件成功（`generated/allReviewsGate.log`）。`mise run build:preview` で2,571ページを再生成（`generated/schoolsBuild.log`）。書誌照合前の成果物との指紋差分は出典ページのみ。次に、語彙拡充後の段階試験と既習例の重複点検を反映する。

## 複数形の発音と歴史の原資料（2026-12-13）

音声学等の更新は `d7cd314`。L00-U08の16資料について、古英語の語形変化表・史料の用例・比較研究・現代の規則・子どもの産出研究等の該当箇所と指紋を2回独立に照合。PDFは取得方法により行番号や文字化けが異なるため、検索結果の対象頁から再現した。歴史コラムの19主張では年代順と資料数、観察と推定、接触・頻度の寄与の不確実性を照合。章と2コラムを再審査し、コラムは95・98点。書誌は86/86（ファイル13、Web抽出箇所73）。利用した部分の検証であり、全文精読・第三者素材の利用許諾を意味しない。 `mise run gate` は53件合格（`generated/ref08Gate.log`）。

## 発音・品詞・送受信を扱う8章の照合（2026-12-13）

L02の書誌は `47ad410`。これまで再現に課題のあった[音声学の資料](https://ecampusontario.pressbooks.pub/essentialsoflinguistics2/)はPDFのWeb抽出行1653・1667・1870・3163・3260、母音の音響研究は67〜69・124〜126で一致。行番号を除きtrim、NFC、LF結合。品詞の資料は[同一記事の確認できたURL](https://dictionary.cambridge.org/uk/grammar/british-grammar/phrase)を採用。[send](https://dictionary.cambridge.org/dictionary/english/send) と [get](https://dictionary.cambridge.org/dictionary/english/get) は旧抜粋の指紋が復元できず、同一語義を示す定義1行の範囲を明記して再計算。連結の資料も含め、新たに確定した6資料の指紋を別担当が独立に再現。L00-U02〜U06・U09〜U11と8コラムの承認を更新。確認済み70/86。 `mise run gate` は53件合格（`generated/ref0Gate.log`）。

## L02の会話・予定調整と証拠の範囲（2026-12-13）

L04の書誌は `d2efe0e`。過去形の研究と比較・副詞・依頼などの原資料12点を確認。L02-U07・U08と他10章を分けて独立AIが対象箇所の指紋を再現し、本文・コラム24件を再審査。公開本文と検索で参照した抜粋の範囲を各書誌に維持。64/86点の確認が済み、残る22点はL00。 `mise run gate` は53件合格（`generated/ref2Gate.log`）。

## L04 説明・報告・提案に使う文法の根拠（2026-12-13）

節と語順の基本は `6961da6`。L04全12章・12コラムが参照する未確認資料15点を独立AI二者が分担して照合。報告疑問文の資料は該当節26行と典型的な誤用7行、空白保持・非空行のLF連結で再現。時を表す副詞節の資料は公式記事と同記事のコメント表示の本文を使用。旧指紋を再現し、24件を差分再審査。確認済み52/86。 `mise run gate` は53件合格（`generated/ref4Gate.log`）。

## 節と語順の基本を扱う14章の照合（2026-12-13）

L03の書誌は `da8b6d5`。British Council の11資料を照合。該当行の演習リンクを外し、他のリンクは表示文字に戻し、各行の両端と空行を除きNFCとLFで11点とも旧指紋を再現。basicThere と basicLink は同じ公式記事のコメントページ上部も使った。L00-U07・U12とL01全12章、各コラムの計28件を、担当した語彙の著者とは別のAIが再確認。書誌確認は37/86。 `mise run gate` は53件合格（`generated/ref1Gate.log`）。

## L03 比較・数量・時制等の根拠（2026-12-13）

最初の挨拶の更新は `305bde5`。Cambridge の文法解説12点を該当節で照合し、本文抜粋の指紋を再現。副詞の比較は[確認できた同記事のURL](https://dictionary.cambridge.org/grammar/british-grammar/comparison-adverbs-worse-more-easily)を記録。L03-U01〜U08とU09〜U12を異なる独立AIが担当し、著者との重複なしに12章と12コラムの主張と限界を再確認。過去版の審査は保持し、旧指紋を新承認には使っていない。確認済み26/86。 `mise run gate` は53件合格（`generated/ref3Gate.log`）。

## 最初の挨拶と2コラムの原典（2026-12-13）

学校基準の更新は `9dfba69`。追加の5点を照合し、L00-U01の全7点を確認。[CEFR](https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4) p.74 の Pre-A1 と4総合尺度を区別。旧指紋の範囲を復元できなかったため、該当する5行の正規化手順を明記し、独立AIが再現。想起練習の研究は表と図を検査できた[著者の研究室版](https://learninglab.psych.purdue.edu/downloads/2008/2008_Karpicke_Roediger_Science.pdf)へ同一論文の参照先を変更。呼格研究と2つの辞書項目も原文とファイル指紋を照合。辞書は動的なため、取得時点で本文が同じでもファイルの指紋が変わる場合がある。

独立AIが変更前後の指紋と根拠を照合して3件を再承認。未確認資料を検知する異常系は明示的にCEFRを未確認にして検査。`mise run gate` は53件合格（`generated/pilotSourcesGate.log`）。これで14/86点。残り72点は各章の原典照合と独立再審査を続ける。

## 学校基準と頻度表の照合（2026-12-13）

L04は `2d4ceb3`。ADR-0003・0007・0017に基づき、小中の現行学習指導要領と外国語の解説4点、NGSL 1.2の統計CSVを再取得。該当節と原ファイルのSHA-256を照合し、書誌を固定。NGSLの分母は順位のある2,809見出し。補充語や語義別頻度は含めない。確認済み9/86点、残り77点。本文の転載や利用権の拡大はない。

独立AIが60章と62コラムについて原典・旧審査・変更範囲を再照合。提案版で項目順が異なると指紋が一致しないことを検出し、スキーマを通した正規化後の値で確認し直した。現在122件、過去378件の審査を保存。書誌の確認状態だけの変更でも旧承認を使えないことを回帰検査。`mise run gate` は53件合格（`generated/officialSchoolGate.log`）。書誌変更前の `mise run test:e2e:preview` は2,571ページ、教材音声3,580件の復号など92件合格（`generated/scenes4browser.log`）。音声内容は未試聴。次にL00-U01の追加5資料を確認する。

## L04 全12章の場面（2026-12-13）

曜日と数の導入は `46895ef`。ADR-0017・0019に従い、L04に830語義・284場面・853活動・1,114音声を追加。L04-U12では利用調査とバスの定員から不足を計算し、増車と大型化について追加費用を比べ、効果を確かめる方法を書く。学校対応は小学校63/63、中学校79/79。中学追加の下限を下回る場合に junior-023 を満たさないことも検査した。固定した中学24章の指紋は `9b96848f` → `e4375a5e`。学校項目の除外をなくし、142件すべてを回帰テストする。

L02末696見出しと中学追加1,604見出し、計2,300。L04までに扱う頻度表2,201語を全て期限内に導入。正本の語義2,433、用例に結び付く語彙の場面769、その他の構文・表現72、例文1,147、活動3,266、音声3,580と段階試験5。章別試験の出題範囲の照合で全語の実出題や習得が分かるわけではない。

独立AIが各章とコラムを確認。楽器・親族の訳、指示対象、形容詞の説明、費用の比較など11件を修正後に確認、コラム92〜98点。音声は原稿まで。`mise run gate` は52テストに合格、`mise run build:preview` は2,571ページ生成（`generated/scenes4gate.log`、`generated/scenes4build.log`）。次は書誌更新に伴う指紋の独立再検査、全ページ検査、完全版との区別を含む最終集計。

## 連絡・貸出で使う曜日と数（2026-12-13）

読解・聴解素材の照合は `7cc6a57`。[ADR-0019](decisions/0019-weekdays-numbers.md)に従い、L00-U07・U08で扱う17語を独立に固定し、7場面・21活動・24音声を加えた。[NGSL公式](https://www.newgeneralservicelist.com/new-general-service-list)には頻度順位を付けない補充語の別枠がある。原CSVの2,809語と独自に選んだ曜日・数の母数を区別する。L02末は696見出し。L03-U11の eight は再出なので、中学の初出には重複計上しない。固定した36章の指紋は `0cc32d31` → `eac2eac2`。

独立AIが2章と3コラムを確認。語の出所の表記と袋を数える訳に関する3点を修正、コラム95・96・98点。L02の別紙試験で未一致の表記は、読解が13/44から7/44、聴解が10/36から8/36に減った。受験者の成績ではない。`mise run gate` は51テストを含め成功（`generated/scenes0gate.log`）。

## 読解・聴解素材の語形照合（2026-12-13）

L03は `0837e46`。設計05とADR-0016に沿い `reports/coverage.json` の `inputProfile` に、全例文、活動に紐づく音声原稿、別紙試験の読解・聴解それぞれについて、登録された語形に一致しない延べ語数と比率を追加。後の章で追加した活用形を遡って既習とせず、当章初出とそれ以前を区別する。音声は各例を一度だけ集計。別紙試験の本文はレポート・サイトに含めない。

L03反映直後では全例文6,837語中851語、活動の音声2,198語中306語が未一致。人名、語注がある曜日や数詞、短縮形も含む。学習者の未知語率とは区別する。L04反映後も語注だけの生活語や別の章で再使用する語を点検する。`mise run gate` は50テストを含め成功（`generated/exposureGate.log`）。

## L03 全12章の場面（2026-12-13）

書誌4件の確定は `1e0206a`。ADR-0017に沿って769語義・271場面・814活動・1,040音声を追加した。L03末までの1,402語は全て期限内。L03で新たに扱う見出しは773語。L03-U12で夏祭りの日程に同意し、雨なら屋内での開催を提案し、開演時刻を確認する。固定した中学24章の指紋は `106ccaec` → `9b96848f`。

独立AIの別担当が全章の差分とコラムを審査し、一世帯当たりの人数を求める資料、過半数の条件、親族の年齢、配点と得点の区別など13件を修正後に確認。コラム91〜98点。`data/reviews/contexts-L03-*.json` を参照。object、estimate、wind、conduct など品詞や語義によって発音が変わる語の実聴は保留。

`mise run gate` 49テスト、`mise run build:preview` 1,724ページ成功（`generated/scenes3gate.log`、`generated/scenes3build.log`）。全60章で見出し1,455語、中学追加776語。L04期限の未導入793語、遅れ1語、前倒し36語を次の対象とする。

## 政策指標と受験目安の書誌照合（2026-12-13）

再開位置の改修は `4d49653`。設計12・ADR-0003の既存の出典から、章本文が依存しない4件の資料を再取得。ファイル全体のSHA-256が4件とも保存済みの値に一致した。以下の該当部分を読み、書誌を更新して固定した。書誌の確認は作業担当によるもので、別担当の独立した査読は含まない。外部本文の再利用・再配布は許可していない。

- [各級の目安](https://www.eiken.or.jp/eiken/exam/about/)と[各級の審査基準](https://www.eiken.or.jp/eiken/exam/criteria/index.html)を照合。後者の取得HTMLには準2級プラスの個別欄がなく、同級の範囲の根拠は前者。[英検CSE](https://www.eiken.or.jp/cse/)の算出範囲を確認した。受験目安と資格、CEFR表示を区別する。
- [外国語に関する現状・課題と検討事項](https://www.mext.go.jp/content/20250924-mxt_kyoiku01-000044934_002.pdf#page=10)の標題、日付、10ページの注記を確認。中高の運用目標を参照する位置づけに限定する。

`mise run gate` は48テストを含め成功（`generated/officialGate.log`）。残る書誌は82件。指紋だけで読了扱いにしない。

## 場面ごとの中断と再開（2026-12-13）

L02の正本は `431d9ce`。[ADR-0018](decisions/0018-scene-resume.md)に従い、長い語彙説明の途中から再開できるようにした。L02-U06の4場面目を開き、ホームに戻って「続きから読む」で同じ位置に戻ることと、コラムは未解放のままであることを確認。既存の活動IDと過去の記録形式を保持。進捗用の共通データを一度だけ組み込み、817語義のページ群は同環境の `du -sh` で134 MiBから6.5 MiBに減少。学習時間の目安は未実測。

`mise run gate` 47テスト、`mise run build:preview` 955ページ、`mise run test:e2e:preview` 45テスト成功。ログは `generated/sceneResumeGate.log`、`generated/sceneResumeBuild.log`、`generated/sceneResumeBrowser.log`。教材件数はL02反映時から不変。

## L02 全12章の場面（2026-12-13）

L01 の反映は `343e8c4`。ADR-0017に従い、315語義・124場面・373活動・439音声を追加した。固定した36章の指紋は `f7a52547` → `0cc32d31`。L02末で重複を除き679見出し、期限までの652語は全件間に合った。L02-U12で曜日、通勤、読書を組み合わせて互いの習慣を比べる。小学校の学校項目はL02まで62/63、設計12の対象であるL04まででは「基本動名詞」をL04-U06で扱い63/63。L02修了だけで全項目に到達するという意味はない。中学追加は前倒しにより9見出し、学校対応78/79。次はL03・04の追加対象1,599語義。

独立AIの確認で although の再出、報告相手に伝える両者の曜日、私生活の語義など7点を修正。コラム90〜97点。本文、対訳、音声原稿、章試験、コラムの証跡は `data/reviews/contexts-L02-*.json`。隔離検査で単語 private の音声名が禁止素材用ファイル名と衝突し、音声IDに品詞を加え再審査した。制約は不変。read、project、live などは合成の同綴異音の確認が必要。

`mise run gate` 47テスト、`mise run build:preview` 955ページ、`mise run test:e2e:preview` 44件成功。3画面幅、100%・150%文字、全ページ、1,402音声の復号・信号、端末記録、章試験、振り返りとコラムを確認。ログは `generated/scenes2gate.log`、`generated/scenes2build.log`、`generated/scenes2browser.log`。

## L01 全12章の場面（2026-12-13）

基盤は `89090cf`。ADR-0017の対象から224語義・83場面・249活動・307音声を追加。累積でL01期限の322語を全て期限内に導入し、締切と実データの回帰テストを追加。L00〜04の重複を除く見出しは385。固定した36章の指紋は `449f9e95` → `f7a52547`。NGSLの TRUE・FALSE は識別子と集計に原綴りを残し、学習用の見出しと試験の語義一覧は小文字にする。ページ検査は全経路を幅ごとに150ページずつ分割した。

別のAIが各章の英文・訳・発音表記・試験・コラムを審査し、such、feel、another の修正を確認。コラムは92〜97点。以前の出典照合を継承した部分を区別（`data/reviews/contexts-L01-*.json`）。同綴異音の read、close、increase、lead、present などの実聴は未実施。`mise run gate` 成功、46テスト（`generated/scenes1gate.log`）。次はL02の315語義と小学校の累積課題。

## 場面による語彙拡充の基盤（2026-12-13）

起点は `1034561`。[ADR-0017](decisions/0017-context-practice.md)に従い、未導入2,010語・遅延56語・中学に前倒しする72語、計2,138件を48章の追加対象として固定した。新しい語義の参照、英語の解答3種類、導入例、4技能の試験範囲を検証し、`reports/coverage.json` に `contexts` を追加。教材に入るまで実績には含めない。部分版の検査は追加を始めた章に対して全件、完全版は全48章に対して行う。画面は既存の学習手順を維持し、例と語義を隣接して提示する。

`mise run gate` は整形、lint、型、部分版、テスト45件に成功（`generated/contextGate.log`）。正本は試行時点と同じ202見出し。次はL01・L02の場面を別担当で審査し、小学校分を正本に反映する。書誌と実聴は引き続き未確認。

## 語彙の配分の再検討

起点は `99e6027`。実数と必要量の算出を分ける[ADR-0016](decisions/0016-vocabulary-planning.md)を追加した。`mise run validate:preview` と完全版の検証時に `reports/coverage.json` の `lexemes.schoolPlanning` を更新する。学習者への出題や合格基準はこの集計では変えない。

- 改訂前の語彙193語のうち、導入より後の章で登録語形が例文に出てこないものが65語。L04までの未導入2,019語のうち、見出しと同じ綴りが例文にあったのは111語、2章以上に出たのは40語。語注・同綴語を教示や定着として加算しない。終章の3語には今回の範囲内に後続章がない。
- 既出と期限を合わせるとL02末で最低679語、L04末で最低2,279語が必要。中学追加のうち現行の予定と既出で確保できるのは1,533語。さらに67語を日常・仕事の課題に沿って選ぶ。別担当のAIが生の頻度表・優先割当・正本から独立に再計算し、同じ下限を確認した。公的な語数の公式認定、書誌の正式確認、学習者の実測は含まない。
- `mise run gate` は部分検証、整形、lint、型検査、テスト41件に成功（`generated/word-gate.log`）。集計のコミットは `fd04c6b`。段階別の不足と語注からの候補は `byLevel`、`byUnit`、`unlistedInExamples`、`projection` で追跡する。

### 3章での試行

- L01-U01では where、here、back、every、day、after、hour を、点検・停止位置・帰着時刻に結び付けた。L01-U07では train、car、walk、drive を導入して車の利用者と運転者を区別する。where と day は後章から前倒しし、後の用法も残した。11語義、14例、20活動、25音声、1構文の追加で、純増は9見出し。L02-U08では11語を散歩の日課、集合時刻の訂正、地図を使う会話に再使用した。スキップ済みや以前の合格は維持し、改訂分の習得を推定しない。
- 先にL01-U01・U07の章仕様と新作問題の範囲を固定。各技能の固定指示、問題数・合格点、独立した語彙基準は維持した。章仕様のファイルSHA-256は順に `e90bab22d77854aa87f7435d20e33310eb3acfbfb9861f776ac76e71b8fc803c` と `a2a8981fd1e62468af9077cda63b2346c1307d6441ddbf00c0e4046dcc017bdd`。36章分の固定指紋を `4279e2d4` から `449f9e95` で始まる値に更新。L02-U08の章仕様は既存のまま。
- 別担当のAIが本文とコラム計6件を点検し、転移聴解と再訪の答えの重複、三人称単数の説明（本文とコラム）、時刻の訂正を示す例の参照を修正後に再確認した。コラムは順に94・93・90点。審査記録は `data/reviews/lexical-*.json`。合成音声の聞きやすさや試験の実測は含まない。
- 見出しはL00から順に101、37、20、23、21語の純増。後続例文に登録語形が出ないものは65語。L04までの未導入語と例文の綴りの一致は105語、うち2章以上が36語。現在の条件でL04まで少なくともあと2,077見出しを要する。今回の試行では、各章の頻度割当をまだすべて扱えていない。

## 旧記録・語彙拡充前の試行時点（現在の状況は冒頭）

2026-12-13。L00〜L04の60章すべてに本文・章試験・聴解音声・コラムがあり、5段階分の別紙試験を生成できる。**未完了**。必要な語彙量と書誌の正式確認が残るので、義務教育範囲の修了を保証しない。学習UIと既定ビルドの全量条件は変更していない。コミット前の起点は `e9038bb`、作業先は main。GitHub CI・push・公開・デプロイなし。

| 検証対象           | 結果                                                                                                                                                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 章の正本           | 本文60、章別の固定試験仕様60、段階試験5、語義項目278、構文・表現72、音声規則60、例文378、活動956、コラム62、書誌86                                                                                                                                             |
| 音声               | 章教材656（単語278、例文378）と別紙試験5。原稿、参照、WAV、 SHA-256 を検査。教材656件はChromiumで復号と信号を確認。発音の実聴は未実施                                                                                                                          |
| 章仕様内の機械照合 | 語義278/278、構文72/72、音声60/60、技能目標240/240。全ての導入・説明・練習・再訪・転移・評価仕様を参照。外部の網羅性や学習者の得点を表す数ではない                                                                                                             |
| 学校項目           | 小学校（外国語活動含む）62/63、中学78/79。現行の基準142件のうち未対応は primary-022 と junior-023。指導・練習・評価への参照で、個別学習者の習得判定は含まない                                                                                                  |
| 学校の語数         | 小学校158/600で442不足、中学追加44/1,600で1,556不足。重複を除く見出し総数202。公式指定の単語一覧とはみなさない                                                                                                                                                 |
| NGSL 1.2           | 全体194/2,809。L00の82/82は予定内。L04までの割当2,201のうち135は予定内、56は導入遅れ、2,010は未導入。L04より後の割当を先に教えた3語とリスト外8語は別扱い                                                                                                       |
| 独立AI審査         | 現行の60章と62コラムの122件および段階試験5件が現版の指紋と一致。コラム90〜98点。現行記録の指摘欄は53件と段階試験10件、改訂前と同じ指摘を重複集計しない。現行122件の blocking は0。人による専門審査・音声実聴・実際の学習効果や難度校正は未実施                 |
| 再確認             | 本文とコラムは過去版を含む277記録。155件は旧版の証跡で現行承認に算入しない。差分再確認では現行版への変更内容と前版の審査根拠を区別した。独立審査を通った章でも所引の外部資料自体は pending のまま。Anderson の一部の節や send/get など抜粋指紋の再現未確認あり |
| コラム             | 単数と複数の歴史稿を含む。設計目安の1章2〜3本に対し60章で62本。追加候補は設計06を参照。読み終えることは進級条件にしない                                                                                                                                        |
| 権利               | 独自教材、書誌、合成音声の利用条件は `data/rights/` を参照                                                                                                                                                                                                     |

### コマンドと証跡

- `mise run gate` は部分検証0エラー、整形・lint・型検査、単体と統合43件に成功（`generated/vocabularyGate.log`）。各コミットのフックでも実施した。
- `mise run build:preview` は416ページを `dist/preview/` に生成。受験者と試験官用紙、音声、白紙の採点票は `generated/finals-preview/final-L00/` 〜 `final-L04/`。採点と閲覧は [README](../README.md) に記載。段階試験は対話相手を要し、結果はブラウザの履歴や段階修了判定に未接続。
- `mise run test:e2e:preview` は19件成功。320、390、1280pxと150%文字拡大、既習スキップ、音声なし、振り返りの位置、コラムの解放と非保存・再読込、音声復号を確認。実行ログは `generated/vocabularyBuild.log`、`generated/vocabularyBrowser.log`。
- `mise run verify` は整形・lint後の完全版検証で終了1。155件の内訳は未確定書誌 QA-01 が86、L05〜L09の欠章 CUR-01 が60、段階試験 ASM-01 が5、学校対応 CUR-03 が2、全章仕様 CUR-02 と語彙 VOC-01 が各1。後続の完全版テスト・ビルド・ブラウザ検査は未実行。完全版検証ログは `generated/vocabularyVerify.log`。詳細は `reports/validation.json` と `reports/coverage.json`、審査は `reports/reviews/index.json` と `history.json`。レポートは検証のたびに再生成され、Git管理外。

### 試行時点の予定（後続作業で更新）

1. `reports/coverage.json` の `lexemes.byUnit` で L01-U01 から再開する。改訂後は未導入9語（over、any、thing、most、right、mean、even、many、such）と遅れ6語（find、should、need、much、how、may）。章の目的に合わない語は別の短い場面へ分ける。繰り返し語注で登場する box、today、office も導入時期を確認する。L02末の既習とL03以後の追加語を再集計しながら、L04-U12まで優先する。学校の語数にはNGSL以外の語も含み、分母は別管理。
2. 章ごとに原資料、導入する用法、試験対象と語義を固定し、指紋と改訂理由を残す。語注を掲載しただけでは数えない。用例・注釈・音声・想起・再訪・転移・評価仕様を揃え、対象章と前後を再検証。音声のAI入力は禁止。現版の審査を引き継ぐ場合も、本文とコラムへの影響を別担当が確認したうえで再署名する。
3. 書誌の原資料・取得範囲・ライセンス・指紋を個別に再確認。証拠抜きに checked へ変更しない。資料の変更でも審査対象の指紋は変わる。語数の2項目は実数と対応する教示・練習・評価の証拠が揃ってから確定する。試聴・試験の実施検証とコラム拡充を並行する。
4. 義務教育の不足を解決した後に、残りの L05-U01〜L09-U12 と final-L05〜09 を同じ基準で進める。既定のビルドは完全版のまま。

### 今回の実装と教材のローカル履歴

[ADR-0012](decisions/0012-school-sequence.md) は独立した章別目標、[ADR-0013](decisions/0013-level-assessment.md) は段階試験の分離、[ADR-0014](decisions/0014-frequency-phrases.md) は高頻度語を含む表現の前倒し、[ADR-0015](decisions/0015-listening-evidence.md) は聴解の実質的な練習機会の検査を扱う。審査記録の扱いは [ADR-0007](decisions/0007-review.md) に従う。

| コミット  | 判断記録 | 件名                                                                                     |
| --------- | -------- | ---------------------------------------------------------------------------------------- |
| `0924b42` | ADR-0012 | feat(curriculum): pin chapter targets and count distinct school vocabulary               |
| `216e861` | ADR-0012 | content(curriculum): freeze objectives and exam tasks through A1                         |
| `3440243` | ADR-0012 | content(curriculum): pin A2 chapter assessments and school references                    |
| `eb17a21` | ADR-0012 | fix(curriculum): separate learning objectives from activity identifiers                  |
| `5a16200` | ADR-0012 | content(school): add nine lessons on sounds, sentence structure and tense                |
| `e12d6b0` | ADR-0012 | content(school): add thirteen lessons from vowel spelling to quantifiers                 |
| `543ddc2` | ADR-0012 | content(school): teach word order, negation, time and verb patterns                      |
| `4294df1` | ADR-0012 | content(L00): practise addressing a specific partner in a group                          |
| `abd5972` | ADR-0012 | content(school): extend plural formation, practical interaction and aspect               |
| `bddc9ad` | ADR-0012 | content(school): teach phrase structure, modality and the passive                        |
| `0f699e5` | ADR-0012 | fix(lessons): align pencil count and contextual glosses with examples                    |
| `8968304` | ADR-0012 | content(school): connect transfer, reported speech and perfect constructions             |
| `f230797` | ADR-0012 | fix(school): separate practice tasks from assessment and clarify meanings                |
| `c3fab73` | ADR-0012 | content(school): complete first pass of sixty chapter lessons and exam materials         |
| `f4d2985` | ADR-0012 | fix(school): address peer review of exam prompts and listening explanations              |
| `988e4d8` | ADR-0012 | fix(L04): disambiguate time, complements and delivery capacity                           |
| `d632e4d` | ADR-0007 | test(review): bind independent findings to introductory and daily lessons                |
| `ac948e0` | ADR-0007 | content(review): record evidence and revisions for three school levels                   |
| `986f346` | ADR-0013 | feat(assessment): compile five separate four-skill level exams and validate marks        |
| `50b5a50` | ADR-0007 | content(L00): trace competing plural endings and the history of feet                     |
| `e6e1507` | ADR-0014 | content(L00): teach and assess the first eighty frequency lemmas in context              |
| `de6b900` | ADR-0007 | content(L03): add spoken recall, review and unfamiliar listening tasks                   |
| `237c1bb` | ADR-0007 | content(school): extend listening practice in L01 and the first half of L04              |
| `c96d2cf` | ADR-0007 | content(L02): practise identifying requests, ownership and schedule changes by ear       |
| `ae2cd59` | ADR-0015 | feat(validation): require audible retrieval, revisit and new transfer across sixty units |

この実装履歴に続く進捗集計自体のコミットは `git log --oneline -- design/implementation-status.md` で確認する。

## 以前の経過記録

Phase 0 で仕様 0.6 全文を確認。main は履歴・ステージ済み変更なしで設計一式のみ。13 §2 の初期スナップショット規定を適用。Git 履歴と各 ADR の Validation を実行記録として辿る。

## 要求トレース

| 製品    | 完了条件    | 必須の証拠・検査                                      |
| ------- | ----------- | ----------------------------------------------------- |
| P10 P12 | D01 D13 D16 | 環境固定、hook 正常・異常、配置、ADR、ローカル履歴    |
| P01 P02 | D02 D11     | 厳格な型、独立 CLI、共通静的生成、完全版 verify       |
| P04 P11 | D03 D04 D15 | 10段階120章の前提、外部差集合、CEFR・学校・英検の分離 |
| P03     | D05 D12     | 音声・語義・構文・処理・産出・転移、別レビュー        |
| P05     | D06         | 固定章・遅延・レベル試験、貼付検証と配点              |
| P08     | D07         | 根拠と反証、習得ゲート、開閉非保存、独立査読          |
| P06 P07 | D08 D09 D14 | モバイル、復習、進捗、復元、手順、E2E                 |
| P09     | D10         | 依存権利と出力検査、未許諾素材の隔離                  |

初期状態は全項目未達。学習効率・採点妥当性は別に実測する。

## Phase 1

mise run setup 成功（macOS arm64、Astro 7.5.1、Playwright Chromium 1259）。mise run gate で整形・lint・型・1テスト成功。mise run test:astro は TS2322/2339/1109 を検出。git hook run pre-commit はステージした不正 TS を終了 2 で拒否し、修正済み。既存 12-MILESTONES の行末空白3か所は Markdown 改行のため原本どおり。次は Phase 2。教材と基準は投入前のため hook も投入を拒否する。

## Phase 2 基盤

51b8227 に続いて ADR-0002。mise run gate で9テスト成功。mise run validate は不足120章と基準未凍結の121件で終了1。CLI の個別 JSON はファイル名と ID を揃える。部分コンパイルも空の教材を拒否する。次は Phase 3 の独立基準・章別割当と差集合。追加の DSL、代替、出力走査、独立レビュー照合は未完。

## Phase 3 基準の初回照合

aed8a24 の後に ADR-0003。原 CSV の SHA-256 は 2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44。重複0、2,809 lemma の配置案あり。現行の小学校63・中学校79の基準項目は独自分解、全件 L04 以前に仮配置。語数・語義・領域の同一視は禁止。10段階50目標と120章の前提を検査。mise run gate は11件成功。mise run report は284エラーで終了1。CEFR の直接取得は403、公開閲覧で Conversation の行を照合。原資料の版・位置は data/sources を参照。英検や学校の外部本文は未収録。

全課程の語義・構文・前提の個別確定、各評価、学校項目の実質的照合は未完。章ごとの凍結入力を作り、初章のみで検証する。量産不可。

## Phase 3 初章の入力仕様

739628b に続いて ADR-0004。L00-U01 のみ2語義・1構文・1音声目標と4技能の設問仕様を固定。mise run validate:preview はエラー0。Karpicke・Roediger (2008) の実験条件と Fig. 2 の記述、Wiktionary の英語発音・第一語義を照合し参照のみで記録。音声は生成後に検証する。

## 初章の教材検証

0ace892 の仕様に対する L00-U01 の開発用データ。2語義・1構文・1音声目標、6発話例、12活動、コラム1、合成音声8。mise exec -- node tools/synthesize.mjs data/lessons/L00-U01.json で再生成し全8本を cmp で照合。mise exec -- node tools/cli.ts compile preview は0エラー、要レビュー2件。mise run test は14件成功。独立レビュー・人による検聴・学習効果検証は未実施。全量未確定につき第2章以降の教材生成を開始しない。

## 評価・状態の単体検証

b72dcc1 に続き ADR-0005。mise run gate で18件成功。試験結果の固定20行・範囲・未評価・日時・復元・重複・技能別最低点・暦日を検査。外部AIは未実行。次に静的描画、ブラウザ操作とE2Eを検証。

## 初章の静的プレビュー

5a370c1 に続いて ADR-0006。mise run build:preview で dist/preview に22 HTML・1 JS・8 WAV、2回分の生成物 SHA-256 一覧が cmp 一致。Astro 7 の自動バックグラウンド起動を避けるためローカル preview は --ignore-lock を使用。自動起動した自分のプロセスは astro preview stop で終了。mise run test:e2e:preview は Chromium 8件成功（全22経路、幅320/390/1280、文字100/150%、破損・復元、既読、未評価、履歴復元、開閉と保存の分離、JSなし、日付、外部記録）。実機は未検証。mise run build、mise exec -- pnpm build は各1で拒否。private/public も未許可27件を含み拒否。音声の人手確認・独立レビュー、全量と正式版 E2E は未実施。

## 初章の根拠照合と追補

1fe904d の後に2本目のコラム names-in-dialogue を追加。data/lessons/L00-U01.json の SHA-256 は 2fc39f7c2c4d7ca5e1e5ab016c407623f33f515f4ec51fddb24cf9dc63821bd4。作成者による照合（独立採点なし）。McCarthy・O’Keeffe の PDF §4・§5.9 と原図7で抽出法・再分類・電話資料の件数を確認。頻度から原因の断定を避け、資料の抽出法の差を明記。retrieve-after-success は PDF p.4 の図1と遅延再生の本文を再照合。転移課題で直前の音声と宛先を再使用していたため、聴解課題の別の発話に切り替えて異なる役割を要求。新録音での転移は未確認。mise run build:preview と test:e2e:preview 再実行、2本同時展開・再読込時の初期閉を含む8件成功。

## レビュー失効・権利隔離

d6196f5 に続き ADR-0007。mise run gate は20件成功。隔離したテスト用ルートで禁止マーカーを配置し、実際の HTML（プロンプト含む）・JS・音声・コンパイル JSON・manifest・レポートを走査。音声の許諾を未確認に変えた場合は RGT-01 で出力前に拒否し、既存プレビューが変化しないことを確認。未知ファイルと凍結済み範囲の改変を拒否。レビュー有効性に章・試験・資料の指紋を追加。reports/reviews/index.json の accepted は3対象すべて false。レビューの形式は schemas/review.ts、実記録は0件。

## 遅延試験の判定

05cf705 に続いて ADR-0008。早い再試験を定着表示に使っていた問題を修正。重複・未評価を除き、経過7日と30日の記録を分離。mise run gate で21件、mise run test:e2e:preview で10件成功。保存を拒否したブラウザ、コピーAPIの成功・失敗の模擬、7日後の不合格と解放維持を確認。

## 再開地点・正式版判定（2026-12-13）

**未完成。** 9c3cec4 までのコードで初章の開発用スライスを実行確認。Phase 0・1 と Phase 2 の基盤、Phase 3 の一部、Phase 4 の初章試作を実施。Phase 3 の全量凍結と Phase 4 の品質確定は未了。Phase 5–7 未着手。README に実行、試験、復元と開発手順を追記した。

| 検証                               | 結果                                                                                                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mise run setup / test:astro / gate | 成功。正常入力、故意の破損、独立 CLI、単体・統合21件。初回の権限制限下では依存の保存領域とフック書き込みに失敗し、許可された環境で再実行した                           |
| mise run build:preview             | 成功。22ページ・8音声・1 JS。2回分の出力一覧のバイト一致。generated/output-preview.json の SHA-256 は d52e71d5f33364658dea266ff224f99d497f903807dafcb64996b715195b2a9c |
| mise run test:e2e:preview          | Chromium 10/10。モバイル実機・外部 AI・実ユーザーは未検証                                                                                                              |
| 既定のビルドと別名、pnpm build     | 各終了1、全量不足289件。部分版へのフォールバックなし                                                                                                                   |
| 限定利用・一般公開のビルド         | 各終了1、許諾エラーを加え317件。デプロイ・外部送信なし                                                                                                                 |
| mise run report / mise run verify  | 各終了1。verify は format:check、lint、型検査の後 validate で停止。後続の test・build・test:e2e はその実行内では未到達                                                 |

### 数値と失敗の内訳

- 10段階・120章の章題と前提順、50段階目標、31参考表示は計画データ。実教材は本課程1/108、発展0/12。初章に2語義・1構文・1音声目標・4技能・6発話・12活動・8合成音声・2コラム・章試験1仕様（4アンカーと新規16問を指示）。実施済み試験0。学校の指導・練習・評価の機械対応は小学校1/63（activity-004）、中学校0/79。履修範囲の達成表示不可。
- CUR-01 119件は L00-U02〜U12、L01-U01〜L09-U12 の章不足。CUR-02 1件は全章別必修範囲未確定。CUR-03 141件は学校基準の対応不足。VOC-01 1件は NGSL 2,809 見出し中未導入2,807。語義頻度は未取得。2,809 は全語義数の分母ではない。
- ASM-01 10件は final-L00〜final-L09。QA-01 15件は出典14件の確認待ちと教材1章。COL-02 2件は両コラムの独立評価待ち。独立レビュー記録0件。出典の参照状況は data/sources、未確認は reviewStatus と hashScope を参照。CEFR 原本は直接取得403。辞書候補の取得失敗には Wiktionary の英語項目を併用。外部資料を丸ごと再配布できるとは判断していない。
- 全ID・内訳は mise run report が再生成する reports/{coverage,validation}.json と reports/reviews/index.json。章内の全段階対応は参照 ID による検査で自然さ・十分性・保持・転移の証明には使えない。音声生成の再現性は人による品質確認と別。

### 次の作業

1. data/curriculum/outline.json、reference-data、reports/coverage.json を照合。NGSL の順位分配を仮置きから語義別の導入・再訪設計に進め、学習者資料の利用条件、必修構文・音韻・多語・形態論・読み物の独立カタログ、現行学校基準の解釈と不足を確定する。初章以外の章別仕様は119件不足。追加 DSL は renderer と異常系を同時に実装する。
2. レベル試験はまだモデルと判定がなく全10件を未定義扱い。目標・試験と表示を結び、L02 と L04 の到達判定、版互換、欠落・実技・未評価時の E2E を実装する。合格フラグで代用しない。
3. L00-U01、retrieve-after-success、names-in-dialogue の指紋を使い、独立した課題で英文・訳・根拠・音声・既習との接続・主張の限界を評価する。誤りを修正し再照合する。作成者が採点を代行しない。現状の試験アンカー・合成音声は難度・自然さ未確認。生成物から権利外素材を除く代替機構、検索、複数話者、バックアップのマージ、旧版互換も残る。
4. 全量の基準と初章の品質を確定してから L00-U02 以降を小バッチで生成し、同じ条件で各検証・レビュー・ローカルコミットを行う。必要な許諾が得られなければ独自代替を用意し、完全版を再検証する。GitHub CI・push・公開なし。

## 2026-12-13 章試験のスキップ（ADR-0009）

- 明示された仕様変更に従い、章と試験に確認付きスキップと取消を追加。端末上の章合格、コラム解放、履歴とバックアップに反映。採点、既読、7日・30日定着は個別に判定する。旧 v1 の復元を確認。
- `mise run gate` 成功（部分検証エラー0、単体・統合23/23）、`mise run build:preview` 22ページ、`mise run test:e2e:preview` Chromium 11/11。詳細は tests/unit/progress.test.ts、tests/browser/course.spec.ts。教材・独立レビューの進捗に変更なし。次は音声なしの進級試験。

## 2026-12-13 音声なしの章進級（ADR-0010）

- d7cffe7 のスキップに続き、章末と試験画面から読解・作文各5問で進級できるようにした。聴解・発話は未評価。4技能試験の未評価結果は自動変換しない。章合格の優先順位と定着の扱いは ADR-0010 に記録。
- `mise run gate` 成功（部分検証エラー0、単体・統合27/27）。`mise run build:preview` 22ページ、`mise run test:e2e:preview` Chromium 13/13。発展コラム解放、モード変更時の結果混入防止、バックアップからの復元、合計39点と40点の境界を確認。外部 AI の実採点・モバイル実機は未検証。
- `mise run verify` は整形、lint、型検査成功後に正式版の validate で終了1（reports/validation.json、289件）。収録1/120章、独立レビュー済み0件。教材と権利条件の変更はなく、残り119章と段階試験を含む未完事項・再開順序は上記のまま。

## 2026-12-13 AI試験の一括出題・一括解答（ADR-0011）

- 読解・作文の10問をまとめて出し、問題ID付きの一括回答を受け取るよう外部AI向け指示と画面案内を更新。音声は技能ごとにまとめ、必要な追質問を行う。配点、合格条件、結果JSONの契約は従来通り。
- `mise run gate` 成功（部分検証エラー0、単体・統合27/27）、`mise run build:preview` 22ページ、`mise run test:e2e:preview` Chromium 13/13。起動中のプレビューに反映済み。外部AIとの実受験は未検証。収録1/120章、独立レビュー済み0件。教材と権利条件の変更なし。

## 2026-12-13 採点結果から振り返りへ戻るリンク

- 章合格時の「章に戻る・コラムを読む」だけを章末の振り返りに向けた。試験画面上部と未合格時の復習リンクは章冒頭のまま。コラムは閉じた状態を維持する。合格条件・保存形式に変更のない表示修正（ADR-0005、ADR-0010 関連）。
- `mise run gate` 成功（部分検証エラー0、単体・統合27/27）、`mise run build:preview` 22ページ、`mise run test:e2e:preview` Chromium 13/13。4技能と音声なしの両方で、幅320pxでの見出しの表示位置、フォーカス、コラムへの導線を確認した。起動中のプレビューと生成した章・試験ページおよびスクリプトの一致も確認。教材、権利、独立レビューの状況に変更なし。

## 2026-12-13 義務教育範囲の先行整備（ADR-0012）

- L00〜L04 の60章を先行対象とした。全120章の重点語、構文、音声、運用課題の独立した配列を reference-data/sequence.json で固定。小学校は L02 末までの見出し、中学は L04 末までの追加分を差集合で報告。語数の2項目は単一設問の参照だけで対応済みにしない。NGSL 2,809語の割当、語数・必修条件、既定ビルドに変更なし。
- 文部科学省の現行本文と解説を再照合（小学校第2章第10節・外国語活動の文字名、中学校本文 pp.146–147）。初回検証で構文と音声のID重複28件を検出し、音声IDを分離。修正後の `mise run gate` は部分検証エラー0、単体・統合29/29（generated/seq.log）。重点表は本文や全語義を代替しない。収録は1/60章。章別評価の固定と教材作成を続ける。

## 2026-12-13 L00〜L02 の章別試験範囲

0924b42 の重点表と学校基準に基づき L00-U02〜L02-U12 の35章の前提、語義ID、構文・音声ID、4技能別課題・採点表・学校対応を追加。36章の仕様の順序付きハッシュを固定。試験問題改変で拒否する隔離テストを追加し、`mise run gate` で29/29成功（generated/first36.log）。学校対応80件は計画上の参照であり、本文収録1章。語数・未収録章・未レビューは別途追跡。

## 2026-12-13 L03〜L04 の章別試験範囲

216e861 に続き L03〜L04 の24章を追加。60章の前提、240技能目標と章試験の範囲を固定し、配列照合と実施範囲を分離。学校項目の計画上の参照139/142（activity-015 と primary-022、junior-023 は未対応）。残る3件を分母に含め、実教材なしの参照で指導済みとはしない。単体・統合30/30、`mise run gate` 成功（generated/plans60.log）。段階試験・実教材・独立レビューとは別集計。

## 2026-12-13 教材統合前の識別子衝突修正

3440243 の章仕様を実演習と照合すると、未収録47章の技能目標と活動が同じIDを使い得た。目標のみに goal を挿入し、対応する参照を移行した。配点・試験の文言・語彙・必修範囲、初章と既存履歴は変更なし。旧ハッシュで2バッチの差分検出を確認後に再固定。学校対応の衝突を本文作成前にも検出するテストを追加し `mise run gate` 31/31（generated/id-check.log）。

## 2026-12-13 L00-U02〜03、L01-U01〜03、L02-U01〜03、L03-U01 の先行教材

初章を含め10章、31語義、10構文、46例、120活動、77合成音声、11コラム。短母音と字名、子音の閉鎖、主語と補語、時制、句境界を扱う。pen/pin は話者 J の研究本文 §§2.1–2.3 を照合し、同音化を一般化しない。学校の実参照は小学校15/63、中学校5/79。NGSLは29/2809で割当より後の導入12。語彙の先行導入・独立レビュー・検聴は未完。`mise run gate` 31件成功、`mise run build:preview` 69ページ、`mise run test:e2e:preview` 13件成功（generated/first10.log、browser10.log）。途中の空き章は順次補う。

## 2026-12-13 L00-U04〜05、L01-U04〜07、L02-U04〜07、L03-U02〜04

5a16200 以降の13章を統合。計23章・73語義・23構文・102例・276活動・175音声・24コラム。母音字列、語強勢、動詞の項と補部、依頼、所有、語形成、比較など。小学校21/63、中学校17/79は機械的な対応。NGSL見出し67/2809、導入遅延37。単体・統合31/31、部分検証0エラー、137ページ生成（generated/school23.log）。独立レビュー・音声実聴前。

## 2026-12-13 L00-U06〜07、L01-U08〜09、L02-U08〜09、L03-U05〜08

e12d6b0 に続き10章を追加。計33章、105語義、33構文、144例、396活動、249音声、34コラム。学校機械対応は小学校29/63、中学校26/79。NGSLは93/2809、導入遅延56。語順や照応の分析を例と対比し、日本語で根拠と限界を記載。`mise run gate` 31/31、部分検証0エラー、189ページ生成（generated/school33.log）。レビューと範囲の追加調整は未完。

## 2026-12-13 会話開始の目的と相手交代

初章で複数人から応答者を選ぶ実践課題を追加。主語と呼びかけの説明、交代を伴う口頭試験と結び activity-015 に対応。L02-U11の対応理由の助詞も修正。差分検出を確認しハッシュを更新した。新規対応を外すと初章の元の計画とバイト単位で一致することをテストし、元の評価仕様と履歴を維持した。計画140/142、残りは2件の語数。部分検証、単体・統合31/31成功（generated/dialogue.log）。

## 2026-12-13 L00-U08、L01-U10〜12、L02-U10〜12、L03-U09〜10

計42章、137語義、42構文、184例、505活動、321音声、43コラム。小学校56/63、中学校32/79。NGSL見出し118/2809、導入遅延75。L00-U08は現代の規則複数の予測に焦点を絞り、歴史的競合と feet の詳細コラムは未収録。部分検証0エラー、単体・統合31件成功、239ページ生成（generated/school42.log）。独立レビューを別担当で開始。

## 2026-12-13 義務教育範囲 47章

L00-U09、L03-U11〜12、L04-U01〜02を追加。L03-U10のコラムは既出の否定の説明との重なりを避け、must の義務と推論を対比。gate と build:preview 成功、264ページ。152語義、204例文、565活動、48コラム。学校項目は57/63、47/79の機械照合。語数・内容の独立審査は別途必要。

## 2026-12-13 校閲への対応

独立確認で見つかったL00-U05試験の「三語」を冠詞込みの四語に訂正し、鉛筆の数量を明記。変更はこのアンカー1箇所だけで、対象36章の指紋を再固定。L02とL04の7章で文中の going to、have tea 等の注釈を訂正。gate と build:preview 成功。レビューは改訂版のハッシュで再照合する。

## 2026-12-13 義務教育範囲 55章

L00-U10とL04-U03〜09を追加。L00-U03は音の閉鎖が ch の一部であることを明示。gate、build:preview 成功、304ページ。176語義、240例文、661活動、56コラム。学校項目の参照は58/63、68/79。合成音声416件はファイル検証で、聴取による判定は別。

## 2026-12-13 既習項目と試験の切り分け

L01-U01 の転移と U03 の試験で練習と評価が重なる箇所を解消し、U04 の音の焦点を例文に合わせた。L02-U02 の発信と着信の混同、U05の杯数の前提、U06の指示の基準を修正。L02とL04前半で語句と語釈の区別を明記。章試験2か所の変更後に先頭36章の指紋を更新し、配点・合格条件は維持。gate と build:preview 成功。

## 2026-12-13 L00〜L04 本文一巡

L00-U11〜12、L04-U10〜12を統合。全60章で固定した章仕様、本文、試験、構文・音声項目各60件。189語義・264例文・453合成音声・721活動・61コラム、gate と build:preview 成功、327ページ。学校項目62/63と78/79は参照上の対応。重複を除く見出しは小学校105、中学追加60に留まり、語数2項目、NGSL導入量、段階試験、全件審査等を充足するまで義務教育範囲の完成とはしない。

## 2026-12-13 60章通読と独立確認の指摘

3画面幅で生成327ページを通覧するブラウザ試験を含む13件が成功。L00-U11の強勢、L01の試験と練習の重複、L02の実物提示と異文化交流、L03の語注と検査完了から出荷可否を推定させる問題を修正。変更した試験はL01-U06、08、09、11、L02-U12、L03-U08。固定指紋を更新。修正後にgate と build:preview 成功。審査結果は本文と出典の指紋で後続照合する。

## 2026-12-13 L04の独立確認に対応

電話の発信と通話成立を区別。動名詞の説明、時刻と窓口の語義、乗車・降車、配達上限と実績の区別を修正。L04-U09 の経過時間を求める読解の時刻を午後に限定し、後半24章の試験指紋を更新。gate と build:preview 成功。

## 2026-12-13 独立確認 L00・L02

作成者と別のAI担当による23章と24コラムの所見・根拠を収録。L00-U08 は追稿中のため別途扱う。指摘記録9件、コラム90〜99点。出典・試験・教材の現行ハッシュとの一致を確認し、審査記録を外すと失効する実データ試験も追加。gate（32件）、build:preview 成功。合成音声の実聴、人による専門審査は含めない。

## 2026-12-13 独立確認 L01・L03・L04

36章・36コラムの独立AI審査を反映。コラム91〜98点。語注・既習範囲・試験の修正など25件の指摘記録を含む。既存分と合わせ119件が現版と一致。gate（32件）、build:preview 成功。未処理はL00-U08の追稿を含む再確認。書誌自体のchecked判定、専門家査読、音声実聴を代行するものではない。

## 2026-12-13 ADR-0013 段階試験 final-L00〜04

五つの段階試験の四技能と語用、独立AI再審査5件、試験官用紙・問題用紙・音声・採点票の分離出力、ローカル採点を実装。発話は対話相手が必要で、端末の修了・資格欄は更新しない。初見性の確認でL00-U08・10・12の評価と練習の重なりを修正し、L00-U12に名乗りと別れの音声・2活動を追加。試験指紋を更新。L00-U10・12は再確認済み、失効4記録は reports/reviews/history.json の current=false で区別。L00-U08は別稿の確認待ち。

gate（36件）、build:preview（327ページと別紙5組）成功。生成済み採点票を使うCLI試験ではテスト用80点例が合格、空欄のままは非ゼロ終了。実際の学習者の成績ではない。問題原稿と音声ファイルを対応付けたが、人の試験運用・試験難度と実聴は未確認。

## 2026-12-13 複数形の歴史と競合仮説

L00-U08 に古英語の3分類の屈折表、-as と -en の競合、母音変異と後の音変化、footes・foots の使用記録、過剰規則化と保存の仮説を扱うコラムを追加。参照16資料、19主張。児童研究は抄録のみ、記録の存在と現代の標準語法を区別した。別担当の独立確認で現代稿95点、歴史稿98点。bus / buses を試験範囲に明示し指紋更新。gate（36件）、build:preview 成功。60章・62コラムに現行の独立AI審査が揃った。専門家による審査とは区別する。

## 2026-12-13 ADR-0014 L00での高頻度語

NGSL既存の割当順を維持し、L00-U02〜12の語義・短い表現・試験使用範囲を先に指定してから、78語義・11構文・39例・33活動・117音声を追加した。U05・09の条件を明確化、U11の弱形、U12で受取人に関する曖昧さを訂正。独立AIが11章と12コラムを再審査（6件の修正記録、コラム92〜98点）。一部の抜粋指紋は再現未確認。既存承認は改訂前の履歴として保持。

検証はgate（37件）、build:preview（405ページ）成功。各語の対象3活動に実際の語形もあることを確認。reports/coverage.json の lexemes.byLevel と byUnit に期限と不足を分けて集計。L00の82/82（上位80＋挨拶2）は期限内。L04までの2,201見出し中124件が期限内、58件は遅れて登場、2,019件は未導入。学校語数は小学校149、中学追加44。前倒しした語は中学追加から除外しており数え直しによる減少がある。

## 2026-12-13 L03で音から思い出す活動を拡充

L03全12章で既出音声を使った想起・再訪と、新しい場面を聞く活動を計36件追加。転移用の独自音声12件。設問の先取り、受益者と情報を伝える相手の混同、時刻指定の精度に関する表現を訂正。旧版との差分・音声原稿・コラムへの影響を再照合し24審査を更新した。統合中の全体でgate（38件）、build:preview 成功。他段階は別コミットで確定する。

## 2026-12-13 L01とL04前半での聴解課題

18章で54活動と新作音声18件。依頼と受諾、実際の出来事と目的、語順と手掛かりの違いを解答からも検討できるよう調整。独立した差分審査36件。gate（38件）と build:preview 成功。ブラウザ初回は18/19件で、全教材音声のデコードと無音検査は成功。コラム閲覧中の状態検査では、移動途中の通常の本文再開位置更新が混在したため、移動後に比較する検査で再実行する。

## 2026-12-13 L02の聞き取りと応答

L02全12章、音声12件、活動36件の追加。依頼の聞き取りを、引受け済みという意味にしないよう修正し、which の限定詞用法と代名詞用法、誰のために手助けするかを明確化。追加後の旧版との差分・音声原稿・参照・コラムの前提を確認し24件を再審査。gate（38件）、build:preview 成功。

## 2026-12-13 ADR-0015 音声による想起・再訪・転移の判定

L00全章とL04後半にも54活動、新作音声18件を追加。18章と20コラムで旧版の審査と変更点を別担当が照合。聴解目標の参照だけでは練習機会を数えず、異なる録音を使う想起・再訪、別の場面での転移を60章で検査する。初章にはもともと再訪用の音声が別にあるため、故障テストでは全再訪先を想起と同じ録音に置換して検出を確認。

gate（38件）、build:preview（405ページ）、test:e2e:preview（19件）成功。初回に失敗した開閉テストは、本文中の通常の再開位置更新を待ってからコラムの開閉前後で保存内容全体を比較するよう修正。単独の3回再検証、全体の再検証とも成功した。Chromiumが教材631音声を復号し信号を検知した。聴感・発音の正しさの検査ではない。ログは generated/completeSchoolPreview.log、generated/completeSchoolBrowser.log。
