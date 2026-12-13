# ADR-0011: AI試験の出題と解答をまとめる

- Status: accepted
- Date: 2026-12-13
- Requirements: ユーザーの明示変更 / P05 / 07-ASSESSMENT
- Supersedes: 07-ASSESSMENT の一問ずつ出題する規定

## Context

一問ずつの進行では、問題数に応じて外部AIへの送信操作が増える。

## Options

全問一括はテキスト問題に適する。音声課題を同じテキストに含めると、聴解台本の非表示や発話の追質問を維持できないため、音声は技能ごとにまとめ、対話に必要な追質問を行う。

## Decision

読解・作文の全10問を最初に提示し、採点用の問題IDで対応づけた一括回答を受け取る。音声を使う場合は聴解と発話をそれぞれまとめる。弱点練習は一括回答後にその組の解説を行う。

## Consequences

受験モード、出題枠、配点・合格条件、結果JSONと保存済み履歴の互換性を維持する。外部AIが指示に従うかは実受験で確認する。

## Validation

`mise run gate` で単体・統合27件、`mise run build:preview` で22ページ生成、`mise run test:e2e:preview` で Chromium 13件成功。ローカルの音声なし試験ページに一括出題の指示が配信されることを確認した。外部AIとの実受験は未検証。
