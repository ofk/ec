# 実装状態（2026-12-13）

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
