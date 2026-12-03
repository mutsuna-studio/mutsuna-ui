# dnd kit upstream review

From: bootstrap
To: @dnd-kit/dom@0.5.1 (01bc678e93477e56a78aa2244c69b08a96cb0da6)

## 原本・依存文脈の変更

- `LICENSE`
- `package.json`
- `packages/abstract/src/core/sensors/activation.ts`
- `packages/dom/package.json`
- `packages/dom/src/core/sensors/pointer/DelayConstraint.ts`
- `packages/dom/src/core/sensors/pointer/PointerActivationConstraints.ts`
- `packages/dom/src/core/sensors/pointer/PointerSensor.ts`
- `packages/dom/src/utilities/coordinates/getEventCoordinates.ts`
- `packages/dom/tests/pointer-sensor.test.ts`
- `packages/geometry/src/distance/distance.ts`
- `packages/geometry/src/distance/types.ts`

## 移植対応

### sortable-touch: applied

原本: packages/dom/src/core/sensors/pointer/DelayConstraint.ts, packages/dom/src/core/sensors/pointer/PointerSensor.ts
移植先: src/lib/internal/interaction/dnd-kit/delay.ts, src/lib/internal/interaction/sortable-touch.ts, src/lib/internal/interaction/sortable.ts, src/lib/sortable-list/sortable-list.svelte, src/lib/sortable-list/types.ts
検証: test/dnd-kit-input.test.mjs, test/sortable-list-browser.mjs, test/browser/sortable-list.test.ts

DelayConstraintの遅延・移動許容量による開始と中断、PointerSensorの早期non-passive touchmove登録と開始後のscroll抑制・競合操作の抑制を移植。長押し350ms・許容量8pxで通常スクロールを優先する。TouchEventへ接続し、PCのnative DnDと既存controls・swapThreshold・固定位置を維持する。

ActivationConstraint、PointerActivationConstraints、座標取得、exceedsDistance、上流pointer sensorテストとpackage metadataを監視する。抽象manager・renderer・state・Pointer capture・複数window patchの全体は移植しない。移動先と並べ替え・端スクロール・rollbackはMutsuna側で管理し、上流テストの依存も実行・再配布しない。

判断: DelayConstraintの長押し・距離中断とPointerSensorの早期non-passive touchmove・開始後のscroll抑制をTouchEventへ適合。350ms・8px、PC native DnD・入力除外・固定位置を維持。Node単体2件、component2件、Storybook3件、Storybook build、tarball consumer、Astro check/build/hydrationと実タッチの長押し・通常scroll・入力/click・固定位置・cancel/複数指・端scroll・unmountを検証。live Storybookでもページ端の自動scrollと編集内容保持を確認。iOS/Android実機は別途確認。

原本差分は UPSTREAM.diff。手動移植のため自動merge/applyは行わない。

```sh
pnpm review:dnd-kit -- sortable-touch
pnpm review:dnd-kit -- sortable-touch --decision applied --note "取り込み内容と検証結果"
pnpm review:dnd-kit -- sortable-touch --decision reviewed-no-change --note "見送る理由"
pnpm review:dnd-kit -- --finalize
```
