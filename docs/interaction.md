# 操作基盤の内部構造

[ガイド一覧](./README.md)

カレンダー・画像プレビュー・リストの並べ替えの操作処理は、`src/lib/internal/interaction/`で管理する。公開componentのprops・events・snippetsは従来の入口を維持し、この内部ディレクトリはpackageの公開subpathへ追加しない。

## 責務

| ファイル | 責務 |
| --- | --- |
| `geometry.ts` | viewport座標、移動距離、水平スワイプの方向判定 |
| `drag-activation.ts` | ドラッグ開始距離、長押し待機、待機中の移動によるキャンセル |
| `interact/hold.ts` | interact.jsから移植した長押しタイマーの予約・移動時解除 |
| `use-gesture/events.ts` | use-gestureから移植したピンチの距離・中心点、wheel単位の正規化 |
| `pointers.ts` | インスタンス単位のポインター追跡、ピンチの距離と中心 |
| `auto-scroll.ts` | 入力更新時の端スクロール |
| `reorder.ts` | 固定項目の位置を保持する並べ替え計算 |
| `sortable.ts` | ブラウザ標準Drag & Dropの除外領域と交換境界判定 |
| `../drag/session.ts` | SortableList・TaskBoard共通のドラッグプレビューと破棄 |
| `dnd-kit/delay.ts` | dnd kitから移植した長押し待機・移動許容量によるキャンセル |
| `sortable-touch.ts` | タッチ入力、通常スクロールとの切り替え、端スクロール、後始末 |
| `calendar.svelte.ts` | カレンダーへの接続、座標から日時・行への変換、操作通知、キーボード操作 |
| `image-preview.ts` | 画像プレビューへの接続、画像の拡縮・移動、ページ切り替え、キーボード操作 |

入力認識の部品はDOMやSvelteの状態を持たず、接続部分がイベント・capture・描画を扱う。端スクロールやネイティブDnDのようにDOMを扱う処理も、作成やmodule評価だけではブラウザAPIを実行しない。タイマー・ポインター・プレビューはインスタンスごとに保持し、共有の可変状態を作らない。

日時・行への変換や画像の拡大中心は各接続部分で管理する。リストの公開controls・items更新・focus復元・読み上げは`SortableList`に残す。カレンダーの表示範囲・スクロール同期は引き続き`internal/event-calendar/viewport.svelte.ts`が担当する。

## 維持する操作

- カレンダーはマウスの移動距離4pxでドラッグを開始する。タッチは450msの長押しで開始し、それまでに8px以上動けばスクロールを優先してキャンセルする。
- カレンダーのタップによる作成、操作中のEscape・blur・複数指・pointercancelによるキャンセル、変更確定とクリック抑制を維持する。capture喪失を単独でキャンセルへ置き換えない。
- 画像はfit時の水平スワイプ、拡大中の移動、ピンチ、wheel、キーボード操作を維持する。pinchやキャンセル後にページ送りを発生させない。
- リストのPC操作は標準Drag & Dropを維持する。タッチは350ms長押しで開始し、それまでに8pxを超えて動いた場合は通常スクロールを優先する。`swapThreshold`、固定項目、上下移動controls、キーボード移動後のfocusを維持する。

これらの値・ルールは接続部分から渡す。すべての操作へ一律の閾値やキーボード割り当てを強制しない。

## SortableListのドラッグ領域

`dragArea`は`"handle"`（既定）または`"item"`。既存の`controls.dragHandleProps`は両方で利用できる。`"item"`ではカードの余白・ラベルからもブラウザ標準のマウスドラッグを開始できる。

カード全体をドラッグする例では、つかみアイコンは`aria-hidden="true"`付きの装飾にする。アイコン専用のbutton・draggable・イベント判定は不要で、カードと同じ判定でドラッグを開始する。キーボード操作には上下移動ボタンを使う。

```svelte
<SortableList bind:items dragArea="item" getKey={item => item.id}>
  {#snippet children(item, _index, controls)}
    <span>{item.label}</span>
    <input aria-label="名前" bind:value={item.label} />
    <button type="button" onclick={controls.moveUp} disabled={!controls.canMoveUp}>上へ</button>
    <p data-sortable-no-drag>マウスで選択・コピーする説明文</p>
  {/snippet}
</SortableList>
```

input・textarea・select・button・link・label・summary・contenteditable・操作用role・tabindex付きの要素は、内側のアイコンなどを含めてカードドラッグから除外する。独自の操作・選択領域は`data-sortable-no-drag`を付ける。固定項目はカード全体からもハンドルからも移動しない。上下移動controlsとキーボードfocusの扱いは両方式で共通。

押し始めた場所が除外領域なら、pointerdownのcapture段階でカードの`draggable`を一時的に外す。dragstartで拒否するだけでは、[親のdraggableによって通常の文字選択が妨げられる](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API#draggable_items)ため。操作終了・cancel・blur時に属性を戻す。除外領域の`user-select: text`で、ドラッグ可否の復元後も選択を保持する。カードの通常ラベルはドラッグが優先されるので、選択したい文章は除外領域へ置く。リスト内で並べ替え中でないdragover/dropはキャンセルせず、入力欄のネイティブな操作を妨げない。

タッチではカード全体／ハンドルのどちらも長押しで開始する。開始前は`preventDefault`や`touch-action: none`でスクロールを抑えない。Safariでも開始後にスクロールを抑えられるよう、mount時からnon-passiveなtouchmoveリスナーを登録する。移動中はプレビューを表示し、指が端にある間は最寄りのスクロール領域、続いて外側へスクロールする。dropで確定し、touchcancel・Escape・blur・非表示・複数指・破棄で中断する。中断時は現在の編集内容を保持しながら開始前の順序へ戻す。移動に伴うclickは抑え、次の意図的なタップは通常どおり処理する。

Storybookの`Default`はカード全体、`Editing`は入力・クリック・選択との併用、test専用storyは従来のハンドル方式を検証する。Astro fixtureは実マウスとブラウザ所有のタッチ入力で、長押し・通常スクロール・入力とclick・固定位置・キャンセル・複数指・端スクロール・破棄を検証する。Chromiumのタッチ入力検証と、iOS Safari／Android実機での確認は区別する。

## 由来と上流同期への拡張


操作基盤はMutsuna UIの既存処理を切り出したものを基準とし、カレンダーの長押しにinteract.js、画像のピンチ計算・wheel単位変換にuse-gesture、リストのタッチ開始にdnd kitの移植処理を接続している。定期workflowはまだ追加していない。既存処理の切り出し元は`1edd712847d6bf96e99c45b87731dece4a1d1813`。

| 元の実装 | 現在の配置 |
| --- | --- |
| `internal/event-calendar/interaction.svelte.ts` | `interaction/calendar.svelte.ts`、`drag-activation.ts`、`auto-scroll.ts`、`geometry.ts` |
| `image-preview/image-preview-gestures.ts` | `interaction/image-preview.ts`、`pointers.ts`、`geometry.ts` |
| `sortable-list/sortable-list.svelte`のDnD処理 | `interaction/sortable.ts` |
| `internal/sortable-list/reorder.ts` | `interaction/reorder.ts` |

上記の`interaction/`は`src/lib/internal/interaction/`。画像の既存helperファイルは同じexportを持つ転送ファイルとして残す。

取り込む機能ごとに上流repository・固定commit・関連ファイルと依存・license・移植先・変更理由・関連テストを記録する。原本はMutsuna向けの変更と分けて保持する。複数の上流の実装をひとつの関数へ混ぜず、対応関係を追える単位で接続する。

同期は[shadcn-svelteのreview方式](./maintenance.md#shadcn-svelte-upstream-review)を基に、前回確認済みの原本と固定commitのcandidateから差分を作り、対応する移植先・関連依存への影響を提示する。手動移植は3-way mergeで反映可能と仮定しない。採用・不採用と理由を記録してから基準を進め、未確認candidateを上書きしない。将来の定期workflowもreview用PRに限定する。

## interact.jsの取り込みと更新

初回は[interact.js v1.10.28](https://github.com/taye/interact.js/tree/4188a91c2cad621bb04da23eed1e7a7f2537342a)の`auto-start/hold.ts`から、タイマー予約・`pointerWasMoved && !duplicate`時の解除を`interact/hold.ts`へ手動移植した。距離計算と移動状態の扱いは`core/Interaction.ts`を参照する。公開APIやruntime dependencyは追加しない。

意図的な差分:

- `Scope`・`Interactable`・plugin bus・DOMイベントは移植せず、`prepare`・`move`・`cancel`で接続する。
- 上流の`hold`/`delay`別名・既定値0は持ち込まない。接続部分が450msを明示し、待機中は通常の距離開始を行わない。
- 上流の移動判定は`> 1px`、Mutsunaの既存contractはマウス`>= 4px`、タッチ`>= 8px`。上流の既定値へ置き換えない。
- 完了・再開始・破棄時にタイマーを解除し、発火後の参照も消す。タイマーidはtruthy判定せず`undefined`と比較する。

[scripts/interact-upstream.json](../scripts/interact-upstream.json)が監視対象と移植対応表の正本。`hold.ts`のほか、開始処理`base.ts`・`Interaction.ts`と上流テスト・距離helper・関連package metadata・LICENSEを原本のまま保存する。これは関連文脈の監視であり、上流全体の推移依存を移植・実行するものではない。新規importや関連依存の修正があれば、差分を読んで監視範囲を見直す。

```sh
# 最新安定版を固定tag→commitに解決。固定版も指定可能。
pnpm sync:interact
pnpm sync:interact -- --version 1.10.28

# candidate/SUMMARY.mdとUPSTREAM.diff、関連移植先・テストを確認。
pnpm review:interact -- drag-activation

# src/libは手動で修正し、必要な検証後に理由と結果を記録。
pnpm review:interact -- drag-activation --decision applied --note "取り込み内容と検証結果"
# 採用不要でも理由を残す。
pnpm review:interact -- drag-activation --decision reviewed-no-change --note "採用を見送る理由"

# 全判断を完了してからBASEを進める。
pnpm review:interact -- --finalize
```

2つのsyncコマンドは選択肢で、続けて実行しない。未確認candidateが存在すると同期は停止する。取得失敗ではBASEと移植先を変更せず、取得完了後にcandidateを配置する。固定commitと各ファイルのSHA-256を検証し、BASE/candidateの組み合わせ、対応表、判断時の移植先・テストのhashも確認する。判断後に対象を変更した場合は判断を記録し直す。hashはレビュー対象を固定するためのもので、テストの実行結果を自動証明しない。

`upstream/interactjs/base/`は最後にレビューした原本、`candidate/`は未確認原本とレビュー資料、`reviews/`は確定した判断・対応表・manifest・差分の履歴。原本と履歴はnpmへ含めず、再配布に必要な著作権表示とライセンス全文はpackageの`LICENSE`へ含める。上流原本の改行や末尾空白は保持するため、原本のみ`.gitattributes`で改行変換と末尾空白検査を除外する。

## use-gestureの取り込みと更新

初回は[@use-gesture/core 10.3.1](https://github.com/pmndrs/use-gesture/tree/c779631aa05959638dee81b9a25fb1299a7467f6)の`packages/core/src/utils/events.ts`から、`distanceAngle`の距離・中心点計算と`wheelValues`の単位変換を`use-gesture/events.ts`へ移植した。`pointers.ts`と`image-preview.ts`から接続し、公開型・props・exportsやruntime dependencyは追加しない。

意図的な差分:

- 上流の`clientX/clientY`・tupleを内部の`Point`・既存のpinch結果型へ適合する。画像の回転は導入しない。
- 上流は不完全なpointer pairを`try/catch`で`null`へ変換する。内部では型付きの欠損判定を行い、従来どおり`undefined`を返す。
- 上流wheelの固定値line=40px・page=800pxは取り込まず、Mutsunaのline=16px・page=現在の画像viewport高を接続側から渡す。倍率1..8、中心固定、感度、横wheelのみではズームしないルールを維持する。
- `PinchEngine`全体やReact・Controller・event bindingは移植しない。pointerの登録・capture・cancel、最初の2本の利用と削除時の再選択、ピンチ後のスワイプ抑制はMutsuna側で保持する。

監視対象と対応表は[scripts/use-gesture-upstream.json](../scripts/use-gesture-upstream.json)。原本は`upstream/use-gesture/`に独立保存する。`events.ts`のほか、型入口・`PinchEngine.ts`・関連上流テスト・root/core metadata・LICENSEを依存文脈として監視する。上流のReact用テストや推移依存は実行・再配布しない。

```sh
# 最新安定版、または固定版のどちらかを選択する。
pnpm sync:use-gesture
pnpm sync:use-gesture -- --version 10.3.1

pnpm review:use-gesture -- image-gesture-input
pnpm review:use-gesture -- image-gesture-input --decision applied --note "取り込み内容と検証結果"
# 採用不要の場合は --decision reviewed-no-change と理由を指定する。
pnpm review:use-gesture -- --finalize
```

release tagは`@use-gesture/core@<version>`という名前付きtagをcommitへ解決する。rootのversionは`0.0.0`なので、取得版とMITライセンスの照合には`packages/core/package.json`を使う。

取得・hash検証・candidate保護・判断記録・BASE更新は`scripts/interaction-upstream-lib.mjs`と`interaction-upstream-cli.mjs`でinteract.jsと共有する。既存の`sync:interact`・`review:interact`コマンドと記録形式は維持し、取得元・保存先・レビュー判断は混在させない。同期は移植先を変更せず、依存文脈だけの変更も確認対象にする。未確認candidateと判断後の変更を検出する仕組み、licenseのpackage同梱はinteract.jsと同じ。定期PR workflowは別段階とする。

## 検証

開始判定・タイマー破棄・ポインターの分離は`test/interaction.test.mjs`、ピンチの欠損・同座標・pointer再選択とwheel単位は`test/use-gesture-input.test.mjs`、固定項目の並べ替えは`test/sortable-reorder.test.mjs`で検証する。同期・レビューの保護は`test/interact-upstream.test.mjs`と`test/use-gesture-upstream.test.mjs`で検証する。部品への接続は既存のStorybook操作テストと、tarballを使うAstro fixtureで検証する。

```sh
pnpm test
pnpm build-storybook
pnpm exec vitest --project=storybook --run stories/event-calendar.stories.svelte stories/sortable-list.stories.svelte
pnpm exec vitest --project=components --run test/browser/image-preview.test.ts
pnpm test:consumer
pnpm test:consumer:astro
git diff --check
```

Astroでの操作検証は`test/event-calendar-browser.mjs`、`test/image-preview-zoom-browser.mjs`、`test/image-gallery-browser.mjs`、`test/sortable-list-browser.mjs`にある。並べ替えはキーボード・focusに加え、実際のマウス入力によるブラウザ標準ドラッグの開始・drop・順序更新・プレビュー破棄を検証する。開始元を`visibility: hidden`にすると標準ドラッグが中断されるため、元の行は透明度で表示を調整する。キャンセル直後の予約済み描画破棄は`DragEvent`・`DataTransfer`の直接送信でも確認する。タッチによるドラッグはこの検証に含まない。公開入口のimport確認だけで操作の確認済みとは扱わない。

## dnd kitの取り込みと更新

初回は[@dnd-kit/dom 0.5.1](https://github.com/clauderic/dnd-kit/tree/01bc678e93477e56a78aa2244c69b08a96cb0da6)の`DelayConstraint.ts`と`PointerSensor.ts`を参照し、遅延・移動許容量のキャンセルを`dnd-kit/delay.ts`へ、早期non-passive touchmove登録と開始後のscroll抑制を`sortable-touch.ts`へ移植した。ReactやSvelteアダプターをruntime dependencyへ追加しない。

意図的な差分:

- 上流のmanager・state・renderer・ActivationController・Pointer captureの全体を持ち込まず、TouchEventの識別子を追跡して既存のSortableListへ接続する。PCはnative DnD、キーボードは既存controlsを使う。
- 長押しは上流の250ms・5pxから350ms・8pxへ調整する。許容量を超えた場合だけキャンセルする厳密な距離比較は維持し、発火・終了・破棄時にtimerを消す。
- windowへのnon-passive touchmoveはcomponentのmount期間だけ登録し、他の入力や待機中のスクロールを抑えない。複数windowに永続的なnoopリスナーを残す上流の方式にはしない。
- 既存の交換境界・固定位置とプレビューを共用する。衝突判定、ソートエンジン、上流のキーボードsensorは今回の移植対象に含めない。
- 端スクロール、順序の復元、読み上げ、互換clickの抑制はMutsuna側で接続する。キャンセル時に外側で項目の追加・削除があれば、その変更を開始時の配列で上書きしない。

監視対象と対応表は[scripts/dnd-kit-upstream.json](../scripts/dnd-kit-upstream.json)。原本は`upstream/dnd-kit/`に保存する。ActivationConstraint、座標取得、距離計算、上流pointer sensorテストとpackage metadataを依存文脈として監視する。上流テストのbun依存やmanager等の推移依存は移植・実行しない。

```sh
pnpm sync:dnd-kit
# 固定版を指定する場合は上記の代わりに実行
pnpm sync:dnd-kit -- --version 0.5.1
pnpm review:dnd-kit -- sortable-touch
# 移植先と回帰テストを確認後に記録
pnpm review:dnd-kit -- sortable-touch --decision applied --note "取り込み内容と検証結果"
pnpm review:dnd-kit -- --finalize
```

候補の上書き防止、原本hash・固定commit・関連ファイル・判断時の移植先／テストhashの検証は他の操作基盤と共通。同期は移植先を自動変更しない。著作権表示とMIT全文は配布packageの`LICENSE`へ含める。

### interact.js 1.10.28 の参照用 package.json

Dependabot #76 に合わせ、保存した package.json の開発用 Rollup を 4.59.0 に更新した。このディレクトリは npm 配布対象外で、UI のビルドには使わない。原本の比較時は更新後のファイル全体が既知の SHA-256 に一致した場合だけ、メモリ上で 4.7.0 に戻して元の manifest のハッシュを検証する。次の原本へ移行したら、この変換と該当テストを削除する。
