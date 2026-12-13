# ADR-0003: 独立基準と配置の管理

- Status: accepted
- Date: 2026-12-13
- Requirements: P04 P11 / D03 D04 D15
- Supersedes: なし

## Context

[NGSL 1.2](https://www.newgeneralservicelist.com/new-general-service-list) 配布物は Lemma と SFI Rank の2809行。語義順位は含まない。[現行指導要領](https://www.mext.go.jp/a_menu/shotou/new-cs/1384661.htm) は指導語数の目安を示す。

## Options

NGSL のリスト単位を保持。Spoken、TSL、BSL、NAWL は用途が異なるため追加の必修母集団に採用せず、専門語彙は後続の別判定とする。English Profile の複製はしない。

## Decision

CC BY-SA 4.0 の CSV を無変更で分離。L08 までの累積順位は仮配列。挨拶を先行し他は各段階の章へ分配する。学校の領域・言語材料を独自の粒度で管理する。英検の受験目安は内部配列で、L02の政策指標とL04の履修範囲は独立。

## Consequences

割当案から習得は導出しない。CEFR 原本は直接取得403のためウェブで閲覧した行の指紋と原本ハッシュを区別する。教材生成の全量凍結は全語義・構文・評価の独立照合後。

## Validation

各 source の locator・取得日・hashScope と reports/coverage.json で追跡。
