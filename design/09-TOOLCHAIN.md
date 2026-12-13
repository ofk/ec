# ローカル開発環境とリポジトリ構成

## 必須方針

初回実装は環境構築・format・lint・hook・テスト・教材validatorを最優先とする。miseでツールとタスクを管理し、グローバルにインストールされたNode/Pythonやユーザー環境に依存しない。品質検証はローカルで完結させる。初期設計ZIPは文書のみであり、この文書に記載した設定はCodexが実際のツール版を確認して作成する。

## ツール

| 領域 | 方針 |
| --- | --- |
| 実行環境 | mise。Node.jsの保守中LTS、pnpm、dprint等の版を固定。miseのlock機能が使えるなら採用。 |
| JS/TS | pnpmとlockfile、strict TypeScript、Oxlint、Oxfmt。 |
| Astro | Astroの保守中安定版、静的出力、astro check。Oxlint/OxfmtのAstro対応範囲を確認し、不足はAstro ESLint plugin/Prettier Astro plugin/dprintのmarkup plugin等で補う。 |
| 非プログラム | dprintでMarkdown、JSON、YAML、TOML等を整形。CSSも対応プラグインを確認。各プラグインを版固定。 |
| 教材validator | JSON Schema + Ajv等、独立CLI、単体テスト。 |
| テスト | Vitest、Playwright等。必要なブラウザも明示的なsetupで導入。 |
| Python | NLP等の必要性が確認された場合のみ追加。miseでPythonとuvを固定、uv lock/sync/run、プロジェクト仮想環境。Ruffでlint/format、必要ならpytest。モデルも版固定。 |
| Hook | Lefthook等を第一候補にローカル導入。実際にinstallし作動確認。 |

同一ファイルを複数formatterが競合して処理しない。OxfmtがJSON等を扱えても非プログラムはdprintに割り当てる。Astroのfrontmatter/scriptとテンプレート全体の双方を検査し、部分対応を完全対応と誤認しない。`.astro`に明白な型エラー/構文エラーを入れたfixtureを作って検出できることを確認する。パッケージ/プラグインのバージョンは推測で書かず実際に解決して固定。formatterがIPA、複数行の教材本文、歴史語形、引用を破損しないことをテスト。外部取得の原資料と生成物はformat対象外とする。

### 開発コマンドの公開インターフェース

以下を `mise run <task>` で動作させる。pnpm scriptsとの実装重複は避ける。適切なタスク依存関係を設定する。

| task | 内容 |
| --- | --- |
| setup | 固定ツール確認、依存インストール、hook登録、必要なローカルテスト環境の準備 |
| dev | ローカル開発サーバー。既定で許可済み完全版、外部公開しない |
| format | Oxfmt、dprint、必要なAstro/Python専用formatter |
| format:check | 書き換えず整形を検査 |
| lint | Oxlint、必要な追加lint、型検査、astro check |
| validate | 教材schema、参照、順序、カバレッジ、教育、権利の検証 |
| test | 単体・異常系・統合テスト |
| build | **完全版**（全L00–L09、許可済み必修/任意教材、章・語彙・コラム・音声・試験）の検証と静的生成 |
| build:personal | 本人利用の全課程。既定の build と同じ |
| build:restricted | 閲覧者を限定した利用が許可される素材で全課程を生成 |
| build:public | 公開許可済み素材による全課程。許可のない素材は代替、必修が欠けるなら失敗 |
| build:preview | 開発用の明示的な部分ビルド。正式版と区別し表示にも明記 |
| preview | ビルド済み成果物をローカル確認 |
| test:e2e | ビルド結果に対するブラウザテスト |
| verify | format:check → lint → validate → test → 完全版build → E2E。非ゼロ終了を伝播 |
| report | coverage、欠落ID、review/rightsの状態のレポート |

`pnpm build` を使う場合も通常は完全版とする。部分ビルドは明示したときだけ。完全版未達の作業中は部分ビルドを使い、通常buildが欠落を正しく拒否することを維持する。`verify`をネットワークやホスティング、AI APIに依存させない。

## コミットフック

pre-commitで少なくともformat:check、lint、対象データのschema/参照検査と関連テストを実行する。軽量チェックと全体チェックを分けてもよいが、基準データ変更・カリキュラム変更時は全体検証を行う。段階的な開発コミットを阻害しないよう、未完成全課程のcoverageは正式版のverifyで厳格に判定。pre-commitで全課程がないことを理由にschema検査を無効化しない。hookはユーザーのファイルを勝手に全ステージしたり、未ステージの変更を書き換えたりしない。自動整形よりチェックを優先。意図的な破損fixtureで失敗することを実際に確認。hookを無効にして合格報告しない。

## 実装後のディレクトリ案

```text
english-curriculum/
  README.md
  AGENTS.md
  design/                 # 初期設計、設計判断、実装記録
    decisions/            # 実装時に作る連番ADR（Git管理）
  data/                   # 教材・課程の正本
    curriculum/
    objectives/
    lexicon/
    phonology/
    morphology/
    grammar/
    constructions/
    sentences/
    lessons/
    readings/
    listening/
    exercises/
    assessments/
    columns/
    sources/
  schemas/                # 独立validatorの正本
  reference-data/         # 許可済み基準データとmanifest
  tools/                  # importer、validator、compiler、reports
  src/                    # Astroページ・renderer・CSS・クライアントTS
  assets/                 # 権利確認済み素材（選択的に出力）
  tests/                  # 単体、fixture、統合、E2E
  config/                 # 移動可能な設定類
  reports/                # 生成されたレポート、必要な証拠のみ追跡
  generated/              # 生成JSON、Git管理外
  dist/                   # 既定の静的生成物、Git管理外
  local-only/             # Git/クラウド/AI送信対象外素材（必要時）
  # mise.toml、package.json、pnpm-lock.yaml、.gitignore等
  # ツールが必要とするルート設定・dotfileのみ例外
```

初期ZIPのrootにはREADME.mdとAGENTS.md以外の文書を置かない。実装後もrootに設計文書、調査報告、個別設定説明を散らかさない。設定の実行上の必然性を優先し、不自然なワークアラウンドでツールを壊さない。`docs/` は将来の静的成果物出力先候補として予約し、勝手に作らない。`public/`に無条件コピーされる素材は最小限とし、権利付き教材はcompiler経由でのみ配置。

## ローカルGit運用

[13-ADR-GIT.md](13-ADR-GIT.md) は必須。重要な判断ごとにADRを作り、検証済みバッチごとに自動でローカルコミットする。hookを迂回しない。初期の環境設定はhookを構築・確認してからコミット。push には利用者の指示を要する。Gitの既存変更、ユーザー設定、認証情報、権利制限素材を保護する。
