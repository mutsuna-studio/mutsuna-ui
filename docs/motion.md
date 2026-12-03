# アニメーション

[ガイド一覧](./README.md)

時間・加減速・移動量はデザイントークンを正本にする。CSSとJavaScriptで同じ値を使い、端末の`prefers-reduced-motion`への追従と後始末を共通化する。

## 正本と公開入口

`tokens/core/motion.json`に実値、`tokens/semantic/motion.json`に用途別aliasを置く。`pnpm tokens:generate`で`src/lib/tokens.css`と`src/lib/motion/tokens.generated.ts`を生成する。時間はDTCGの`duration`、加減速は`cubicBezier`、移動量は`dimension`を使う。

```ts
import { motionTokens, motionPresets } from "@mutsuna/ui/motion";

motionTokens.duration.control; // 150 (ms)
motionTokens.easing.standard; // [0.2, 0, 0, 1]
motionPresets.content; // { duration: 200, easing: "cubic-bezier(...)" }
```

これらはフレームワークに依存しない既定値で、SSRでもimportできる。root indexからもexportする。定数自体には端末設定の監視やDOM操作は含めない。

| preset | 用途 | 既定の時間 |
| --- | --- | --- |
| `reorder` | 並べ替えの位置補間 | 180ms |
| `content` | 内容変更による高さの補間 | 200ms |
| `layout` | チャット入力欄などの配置変更 | 180ms |
| `navigation` | カレンダーなどの切り替え | 220ms |
| `highlight` | 移動後の強調 | 700ms |

既存の時間・曲線を移行し、見た目を一律の速度へ変更しない。並べ替えの曲線は従来の`cubicOut`と等価なベジェ曲線を使用する。

## CSSでの利用と調整

`@mutsuna/ui/tokens.css`または`@mutsuna/ui/theme.css`を読み込む。

```css
.panel {
  transition: opacity var(--motion-duration-control) var(--motion-easing-standard);
}
.editor {
  --motion-duration-reorder: 220ms;
  --motion-duration-layout: 0.2s;
  --motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
}
```

内蔵JavaScriptアニメーションも対象要素から継承したCSS変数を読む。時間の上書きは`ms`/`s`の実値、イージングは`cubic-bezier(...)`または`linear`・`ease`・`ease-in`・`ease-out`・`ease-in-out`を使う。`--motion-distance-navigation`はpxの実値を使う。CSS演算式はJavaScript側の上書き対象に含めない。

`SortableList.animationDuration`、`RollingText.duration`など既存のpropsは維持する。明示された時間propsは既定値より優先し、端末の動きを減らす設定を最優先する。

## 共通実装と責務

- `internal/motion/controller.ts`: インスタンス単位で端末設定の監視、WAAPI再生、途中停止、破棄を管理する。
- `internal/motion/options.ts`: CSS変数を解決し、CSS／Svelte共通のベジェ曲線を扱う。
- `internal/motion/flip.ts`: SvelteのFLIPへ共通設定を接続する。
- `internal/animate-content-height.ts`: 内容の高さを計測し、終了後に自然なauto/max-heightへ戻す。ResizeObserver内で直接サイズを書き換えず、次フレームへまとめる。

再生の開始条件・計測対象・確定する状態は各部品が管理する。共通処理は再生中の端末設定変更でも停止し、破棄時にリスナーとアニメーションを解除する。並べ替えでは対象行のアニメーションだけを追跡し、子のローディング表示へ干渉しない。

共通トークンのduration・distanceは動きを減らす設定で0になる。繰り返しローディングの周期・固有keyframes・公開CSS変数は各部品で維持し、それぞれの既存の動きを減らす表現を使う。長押し待機、クリック抑制、debounce、通知の表示時間は[操作基盤](./interaction.md)や各部品の状態管理が担当する。

## 検証

Storybookの`Foundations / Motion / Preview`で移動・高さ変更・端末設定を確認できる。表示直後に操作する`play`は付けない。

unit testで型・値・alias・曲線の互換性とSSR importを、ブラウザでCSSの上書き・途中停止・高さの復元・後始末を検証する。Astroは実tarballの公開入口から読み込み、OS設定のエミュレーションで並べ替えとDialogの途中停止、focus、固定位置、即時更新を確認する。

形式の参照: [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/#duration)。
