# use-gesture upstream review

From: bootstrap
To: @use-gesture/core@10.3.1 (c779631aa05959638dee81b9a25fb1299a7467f6)

## 原本・依存文脈の変更

- `LICENSE`
- `package.json`
- `packages/core/package.json`
- `packages/core/src/engines/PinchEngine.ts`
- `packages/core/src/types.ts`
- `packages/core/src/utils/events.ts`
- `test/pinch.test.tsx`
- `test/wheel.test.tsx`

## 移植対応

### image-gesture-input: applied

原本: packages/core/src/utils/events.ts
移植先: src/lib/internal/interaction/use-gesture/events.ts, src/lib/internal/interaction/pointers.ts, src/lib/internal/interaction/image-preview.ts
検証: test/use-gesture-input.test.mjs, test/image-preview-zoom-browser.mjs, test/browser/image-preview.test.ts

distanceAngleの距離・中心点とwheelValuesの単位変換を移植。Point型へ適合し、回転とReact/Controllerは追加しない。wheelのline=16px、page=viewport高、倍率1..8、ピンチ後のスワイプ抑制を維持する。

events.tsの型入口、PinchEngine.ts、関連上流テスト、root/coreのpackage metadataを文脈として監視する。wheelの上流固定値40/800は移植せず接続側の単位を渡す。型とengineの推移依存、上流テストのReact依存は移植・実行しない。

判断: core 10.3.1 events.tsのdistanceAngleから距離・中心点、wheelValuesから単位変換を移植。Point型へ適合し、回転やReact/Controllerは追加せず、倍率1..8・line16px・page現在viewport高・既存のpointer再選択とpinch後swipe抑制を維持。固定commitの原本8ファイルはgit checkoutとバイト一致。操作・同期単体21件、画像componentブラウザ10件、check/package build、Storybook build、consumer、Astro check/SSR/client build/hydrationと画像のnative pinch/cancel・wheel3モード・keyboard/focusが通過。最終tarballのLICENSE全文と生成moduleの著作権表示、原本・toolingの非同梱を確認。共通化後のinteract.js回帰と同一版syncの無変更も確認。

原本差分は UPSTREAM.diff。手動移植のため自動merge/applyは行わない。

```sh
pnpm review:use-gesture -- image-gesture-input
pnpm review:use-gesture -- image-gesture-input --decision applied --note "取り込み内容と検証結果"
pnpm review:use-gesture -- image-gesture-input --decision reviewed-no-change --note "見送る理由"
pnpm review:use-gesture -- --finalize
```
