# ADR-0041: 全課程の GitHub Pages ビルド

- Status: accepted
- Date: 2026-12-14
- Requirements: P02 P09 P10 / 08-SITE 09-TOOLCHAIN 11-SOURCES-RIGHTS
- Supersedes: なし

## Context

全課程の学習サイトを GitHub Pages で利用する。閲覧者を限定した利用に対応し、サイトがドメイン直下でもサブパスでも教材と音声をたどれるようにする。

## Options

サイトごとの配信用データを別途用意する方法もある。共通のコンパイラに利用区分を明示する方法なら、必修条件や依存先の検証を全ビルドで共有できる。

## Decision

[ADR-0002](0002-data-boundary.md) に従い、本人利用の既定ビルドを維持し、閲覧者を限定した利用には `mise run build:restricted` を使う。許可が確認された本文と合成音声について、素材台帳にこの区分を明示する。一般公開・再配布と AI 入力はそれぞれ個別に判定する。

Actions は `main` の更新または手動実行で全課程を生成する。Pages の設定から取得したベースパスはリンクの組み立てと検証に使う。公式 Pages Actions には `dist/restricted/` の学習サイトだけを渡す。

## Consequences

閲覧者の設定は利用者が管理する。ビルドはアクセス制御を行わない。[ADR-0006](0006-static.md) に従い、学習用の出典とクレジットを表示し、段階試験一式と点検資料は `generated/` に分ける。

## Validation

ルートとサブパスで内部リンク、音声、収録章を検査する。許可不足での生成拒否と、既定の完全版との収録内容の一致を確認する。実行結果は [実装状態](../implementation-status.md) に記録する。
