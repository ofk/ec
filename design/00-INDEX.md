# 設計文書目次

設計版: 0.6（初期実装用）。対象リポジトリ: `english-curriculum`。

本文書群は実装要求であり、既に完成した教材・実証済みのプログラムではない。

## 規範

- **MUST**: 必須。満たさなければ当該機能・課程を完了扱いしない。
- **SHOULD**: 原則採用。変更時は理由・代替・影響を記録。
- **初期値**: 試作・計測後に変更できる教育設計値。数値に科学的な最適性を仮定しない。
- **候補**: 出典・版・許諾・使い方を検証してから採用する。未取得なら必須基準を満たしたとはみなさない。

優先順位はユーザーの明示指示 > AGENTS.md と本設計の MUST > SHOULD > 初期値。矛盾を見つけたら一方を黙って削除せず、設計決定と理由を `design/decisions/`（実装時作成）に記録する。

| 文書 | 責務 |
| --- | --- |
| [01-PRODUCT.md](01-PRODUCT.md) | 要求・対象・制約・完了範囲 |
| [02-PEDAGOGY.md](02-PEDAGOGY.md) | 学習方法・記憶・言語技能・報酬・実験 |
| [03-CURRICULUM.md](03-CURRICULUM.md) | 10段階の能力要件、全120単元の初期計画 |
| [04-CONTENT-DATA.md](04-CONTENT-DATA.md) | 教材DSL・エンティティ・ID・コンパイラ契約 |
| [05-VALIDATION.md](05-VALIDATION.md) | 基準データ・validator・lint・レビュー・異常系 |
| [06-COLUMNS.md](06-COLUMNS.md) | 高密度コラムの品質、前提、合格後解放、UI |
| [07-ASSESSMENT.md](07-ASSESSMENT.md) | AI試験・固定評価・再試験・音声・JSON契約 |
| [08-SITE.md](08-SITE.md) | 静的生成、モバイル、LocalStorage、復習、E2E |
| [09-TOOLCHAIN.md](09-TOOLCHAIN.md) | mise、pnpm、lint/format、hook、ディレクトリ |
| [10-IMPLEMENTATION.md](10-IMPLEMENTATION.md) | Codexの作業順、ゲート、完成条件 |
| [11-SOURCES-RIGHTS.md](11-SOURCES-RIGHTS.md) | 調査の出発点・根拠管理・権利・ビルドプロファイル |
| [12-MILESTONES.md](12-MILESTONES.md) | CEFR主軸・現行義務教育と英検の目安・表示と検証 |
| [13-ADR-GIT.md](13-ADR-GIT.md) | 自動ADR・ローカルコミット・再開規約 |
| [START-CODEX.md](START-CODEX.md) | 初回依頼文（貼り付け用） |

設計ファイルはすべて `design/` 内に置き、`docs/` は出力先候補として使わずに空けておく。初期ZIPに設定や教材データを同梱しない。
