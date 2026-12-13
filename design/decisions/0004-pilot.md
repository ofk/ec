# ADR-0004: 初章に限った評価範囲の固定と合成音声

- Status: accepted
- Date: 2026-12-13
- Requirements: P03 P05 P08 / D05 D06 D07 D10
- Supersedes: なし

## Context

初章は CEFR Companion volume の Conversation・Pre-A1 を参考に、二つの挨拶と呼びかけを統合する。

## Options

録音の転載を避け、[meSpeak](https://www.masswerk.at/mespeak/) の合成機能を採用。端末の読み上げ依存を避ける。

## Decision

章仕様に4技能各5問各5点と共通アンカーを固定。総合80点・各15点以上。学習音声は手動の生成タスクで作る。WAV は版固定した独自原稿のローカル用合成結果だけを保存し、AI プロンプトには含めない。

## Consequences

単一合成音声は聞き取りの補助で、発音や対話の正答基準にはしない。音声の人手検聴、難度等化は未了。全文と配点を凍結するのはこの章のみ。

## Validation

mise run validate:preview、アンカーと配点の変更を検出するテスト。
