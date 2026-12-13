# 教材データとコンパイラ契約

## 正本と形式

YAMLを人間/AIによる編集の正本とする候補、JSONを正規化後の内部形式とする。大きい配列はJSON/JSONLでもよいが、型と参照は共通。YAMLは安全なパーサー、重複キー拒否、未知タグ禁止、循環/過剰alias拒否。JSONも重複キー・不正数値・未知フィールドを検出する。文字コードUTF-8、Unicode正規化の方針を文書化。IDや発音・原文を無断で変換しない。任意HTML、埋め込みJS、実行可能コードを入力に許可しない。本文は段落、強調、用語リンク、表、図、数式などの型付きブロックにする。コード例は表示のみ。

JSON Schema（Draft 2020-12等、採用版固定）とAjv strictを第一候補とし、schemaを正本に型生成または整合チェック。Astro側と独自validatorで定義を二重管理しない。参照/意味的制約は別の検証器。`additionalProperties: false`相当、discriminated union、厳密なenumを採用する。

## エンティティと必須概念

| Entity | 内容・主な属性 |
| --- | --- |
| Curriculum/Level/Unit | 永続ID、順序、タイトル、到達目標、前提、章内ブロック、評価、コラム参照 |
| Objective | ID、can-do、領域、受容/産出、必修/任意、前提、導入章、評価条件 |
| Lexeme | ID、見出し、品詞、同綴異義、屈折、発音参照、語義参照 |
| Sense | ID、lexeme、訳/説明、語義別の頻度/レベル根拠、語域、導入章、構文、コロケーション、例文 |
| Multiword | ID、表現、語義、変形可否、語域、構文、例文、導入章 |
| Morpheme/WordFamily | ID、形、意味、品詞変換、生産性、異形態、現代的分析/歴史的分析の区別、例外 |
| Pronunciation | 変種、IPA、音素、強勢、音節、異形、音声参照、資料由来の記号体系 |
| PhonicsRule | 文字列→音素の対応、条件、規則性、例外、対照例、練習 |
| Grammar/Construction | ID、説明、形式、機能、適用条件、制約、前提、導入章、正例・反例・演習 |
| VerbFrame | 動詞語義、補部の形式、統語役割、意味役割、必須/任意、交替、例文 |
| Sentence | 英文、日本語訳、語義/文法アノテーション、対象レベル、音声、出典、権利 |
| Reading/Listening/Audio | テキスト、段階、話者/変種、音声/台本、理解課題、素材の権利、代替 |
| Exercise | ID、課題型、目標ID、問題、採点/別解、解説、難易度、学習/評価用途 |
| Assessment | 試験ID、目的、範囲、出題分布、採点基準、合格閾値、版、固定問題参照 |
| Column/Claim | 深掘り解説、前提、主張と出典、確実性、検証状態、章参照 |
| Source/Rights | 出典、版、取得日、資料位置、権利、許可範囲、変換、確認根拠 |
| Baseline/Mapping | 外部基準の版、単位、checksum、項目IDと内部目標の対応、除外理由 |
| Milestone | 永続ID、種別、表示文、対象レベル、根拠・版、達成判定に必要な目標/試験ID、目安の区分（12-MILESTONES.md参照） |

データを過度に細分化しない。参照して再利用・検証する単位をエンティティにし、単一用途の段落はブロック内に置く。全データに共通の `id`, `schemaVersion`, provenance/rights参照または安全な継承を要求する。権利は最も制限的な親・依存素材を継承する。IDは不変、題名や章移動とは独立。語義を分割する場合は移行マップを用意する。データの同じ事実は一箇所を正本とし逆参照を生成する。

## 例: 章データ（実装用の説明例、正式なデータではない）

```yaml
id: L01-U04
schemaVersion: 1
title: 動詞が要求する要素
levelRef: L01
order: 4
objectives: [OBJ-VERB-TRANSFER]
prerequisites: [L01-U03]
blocks:
  - id: BLK-L01-U04-01
    type: explanation
    paragraphs:
      - 動詞によって、文に必要な要素の種類が異なる。
  - id: BLK-L01-U04-02
    type: vocabulary
    refs: [give.v.transfer, send.v.transfer]
  - id: BLK-L01-U04-03
    type: verb-frame
    ref: FRAME-GIVE-01
  - id: BLK-L01-U04-04
    type: sentence-analysis
    ref: SENT-000142
  - id: BLK-L01-U04-05
    type: retrieval-practice
    ref: EX-L01-U04-001
  - id: BLK-L01-U04-06
    type: transfer
    ref: EX-L01-U04-002
assessmentRef: TEST-L01-U04
columnRefs: [COL-VALENCY-001]
```

## 例: 語義・フレーム

```yaml
id: give.v.transfer
lexemeRef: give.v
meaningJa: 渡す・与える
introducedAt: L01-U04
frameRefs: [FRAME-GIVE-01, FRAME-GIVE-02]
exampleRefs: [SENT-000142]
objectives: [OBJ-VERB-TRANSFER]
sourceRefs: [SRC-VERB-001]
rightsRef: RIGHTS-ORIGINAL
```

`give.v` に give/gives/gave/given/giving、IPA、品詞。`FRAME-GIVE-01` には S+V+NP+NP と二つのNPの役割、例、制約。構文自体の意味を扱い、動詞から全構文を一意に決定できるとしない。

## 例文アノテーション

英文は文字列に加え、可能なら token/span に `senseRef`, `surface`, `lemma`, `pos`, `grammarRefs` を持たせる。句・節は境界と親子関係、統語機能、意味役割を保持。spanの基準（コードポイントまたはUTF-16等）は一つに統一しテストする。機械解析の結果は候補であり、ゴールドアノテーションと区別する。全語義の手動アノテーションが負担の場合も、必修例文の対象語・対象構文・未知語例外は明示し、残りは自動解析＋レビューで補う。

## ブロック型

`introduction`, `explanation`, `vocabulary`, `phonics`, `word-family`, `grammar`, `verb-frame`, `sentence-analysis`, `comparison`, `example`, `diagram`, `table`, `reading`, `listening`, `retrieval-practice`, `processing-practice`, `repeated-reading`, `production`, `transfer`, `summary`, `assessment`, `column-ref`, `references`。コラム専用に `historical-paradigm`, `sound-change-chain`, `chronology`, `competing-hypotheses`, `evidence`, `limitations` 等を追加する。新型の追加はスキーマ・レンダラー・lint・テストを同時に更新する。章によって不要な学習型は明示的な適用外理由を持つ（全章に無意味な演習を強制しない）。

## コンパイル

1. 入力ファイルと権利情報を安全にロードし、正規化・schema検証。
2. 全体の参照・重複・依存・必修カバレッジ・出題整合を検証する。
3. 選択した権利/ビルドターゲットに応じて素材を選択・代替。許可のないデータを含めない。
4. 代替後にも必修範囲、参照、音声、出題を検証。欠落を黙って許さない。
5. 章・語彙・文法・復習・試験・コラムの表示用データと逆参照を生成。
6. 静的パス・SEO不要の個人用ページ・最小JSを生成。出力に不要な元資料/全データ/未出題の評価キーを含めない。
7. 生成manifest（入力ハッシュ、版、件数、ターゲット、除外・代替、検証結果）と機械可読レポートを出力。

`generated/`, `dist/` は編集禁止・Git管理外を原則とする。ビルドはネット接続なしに再現可能であることを目指す。ダウンロード、資料の取り込み、音声の生成は明示的な別タスクで行い、版とハッシュを固定する。既定の完全版は全課程と全必修教材を含む。[11-SOURCES-RIGHTS.md](11-SOURCES-RIGHTS.md) を参照。
