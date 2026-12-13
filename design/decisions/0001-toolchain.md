# ADR-0001: 環境固定と検査の責務

- Status: accepted
- Date: 2026-12-13
- Requirements: P10 P12 / D01 D13 D16
- Supersedes: なし

## Context

原仕様を保存して環境を最初に検証する。mise 2026.12.5 と Node 24 系 LTS を確認。

## Options

[Oxc 対応表](https://oxc.rs/compatibility) で Astro は制限あり。[Astro CLI](https://docs.astro.build/en/reference/cli-reference/) と専用整形を併用する。[dprint](https://dprint.dev/plugins/) の WASM は npm で固定できる。

## Decision

mise.lock と pnpm-lock.yaml を使用。TS は Oxfmt、Astro は Prettier と専用プラグイン。Oxlint と astro check と tsc を併用。新規文書と設定・教材には dprint。Lefthook をローカル登録。

## Consequences

原仕様の設計文書と AGENTS は原本保持。初期登録後の教材は全体を毎回検査し、正式版の全量要件は verify で追加検査する。

## Validation

実行結果を implementation-status.md に記録。
