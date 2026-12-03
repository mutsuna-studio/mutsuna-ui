# interact.js upstream review

From: bootstrap
To: v1.10.28 (4188a91c2cad621bb04da23eed1e7a7f2537342a)

## 原本・依存文脈の変更

- `LICENSE`
- `package.json`
- `packages/@interactjs/auto-start/base.ts`
- `packages/@interactjs/auto-start/hold.spec.ts`
- `packages/@interactjs/auto-start/hold.ts`
- `packages/@interactjs/auto-start/package.json`
- `packages/@interactjs/core/Interaction.spec.ts`
- `packages/@interactjs/core/Interaction.ts`
- `packages/@interactjs/core/package.json`
- `packages/@interactjs/utils/hypot.ts`
- `packages/@interactjs/utils/package.json`

## 移植対応

### drag-activation: applied

原本: packages/@interactjs/auto-start/hold.ts, packages/@interactjs/core/Interaction.ts
移植先: src/lib/internal/interaction/interact/hold.ts, src/lib/internal/interaction/drag-activation.ts, src/lib/internal/interaction/calendar.svelte.ts
検証: test/interaction.test.mjs, test/event-calendar-browser.mjs, stories/event-calendar.stories.svelte

holdの予約・移動時解除・通常開始との排他を移植。Scope・Interactable・plugin bus・DOMは接続しない。移動距離はInteraction.pointerMoveを参照し、Mutsunaの>=境界、4px/8px/450ms、終了時解除、インスタンス分離を維持する。

base.tsとInteraction.ts全体、および各package.jsonを文脈として追跡。推移依存の全体移植はしない。新しいimportや依存変更は原本差分で確認し、必要な監視ファイルを追加する。

判断: v1.10.28 hold.tsの予約・実移動時解除を移植。Interaction.pointerMoveの距離とduplicateを参照し、Mutsunaの4px/8px/450msと>=境界、終了・再開始時解除、インスタンス分離を維持。上流11原本は固定git checkoutとバイト一致、配布tarballのLICENSE全文と移植moduleを確認。操作・同期単体15件、Storybookカレンダー10件、Storybook build、consumer、Astro check/SSR/client build/hydrationとカレンダー5表示のpointer/touch・resize・keyboard・cancelが通過。plugin frameworkと推移依存の全体移植は不要。

原本差分は UPSTREAM.diff。手動移植のため自動merge/applyは行わない。

```sh
pnpm review:interact -- drag-activation
pnpm review:interact -- drag-activation --decision applied --note "取り込み内容と検証結果"
pnpm review:interact -- drag-activation --decision reviewed-no-change --note "見送る理由"
pnpm review:interact -- --finalize
```
